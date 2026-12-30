import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bot, BookOpen, LoaderCircle, Send, Sparkles, Cpu, Plus } from "lucide-react";
import { loadLocalAssistant } from "./localAi";
import { getCurrentMonthExpenses } from "./finance.js";
import { safeExternalUrl } from "./safeExternalUrl.js";
import { buildKnowledgeFallback, localConversationReply } from "./assistantResponses.js";
import { localKnowledgeAnswer } from "./localKnowledge.js";
import { streamAssistantReply, filterCloudHistory, shouldUseCloudServices } from "./assistantStream.js";
import { parseExpenseDraftCommand, parseWorkspaceNavigationCommand, parseOverallBudgetDraftCommand, parseExpenseEditDraftCommand, parseExpenseDeleteCommand, parseCategoryBudgetDraftCommand, getExpenseDeleteOutcomeMessage, normalizeExpenseCategory } from "./assistantActions.js";

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(value);

function remainingDaysInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
}

function personalAnswer(question, expenses, budget) {
  const q = question.toLowerCase();
  const spent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const remaining = Math.max(0, budget - spent);
  const safeToday = Math.max(0, Math.floor(remaining / remainingDaysInMonth()));
  if (/safe to spend|spend today|today's limit|daily limit/.test(q)) {
    return `Your simple daily guide is ${money(safeToday)}. That's calculated from your ${money(remaining)} remaining monthly budget, spread across the ${remainingDaysInMonth()} days left in this month. It's a planning estimate, not a bank balance.`;
  }
  if (/how much.*(spent|spending)|total spent|spent so far|my expenses/.test(q)) {
    return `Your recorded expenses on this dashboard add up to ${money(spent)} across ${expenses.length} entries. Your monthly budget is ${money(budget)}, leaving ${money(remaining)}.`;
  }
  if (/budget.*(left|remaining)|remaining.*budget|left in.*budget/.test(q)) {
    return `You have ${money(remaining)} left from your ${money(budget)} monthly budget, based on ${money(spent)} in recorded expenses.`;
  }
  const category = ["food", "travel", "study", "shopping", "other"].find((name) => q.includes(name));
  if (category && /(spent|expense|how much|total)/.test(q)) {
    const rows = expenses.filter((item) => String(item.category).toLowerCase() === category);
    const total = rows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return `Your recorded ${category} expenses total ${money(total)} across ${rows.length} entries.`;
  }
  return null;
}

function personalContext(expenses, budget) {
  const totals = expenses.reduce((acc, item) => {
    const category = String(item.category || "Other");
    acc[category] = (acc[category] || 0) + Number(item.amount || 0);
    return acc;
  }, {});
  const spent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return [
    "Private dashboard summary computed locally in this browser:",
    "Monthly budget: " + money(budget),
    "Recorded spending: " + money(spent),
    "Remaining budget: " + money(Math.max(0, budget - spent)),
    "Expense count: " + expenses.length,
    "Category totals: " + Object.entries(totals).map(([key, value]) => key + " " + money(value)).join(", ")
  ].join("\n");
}

const welcomeMessage = { role: "assistant", text: "Hi! I'm Opesora's money guide. I can help you understand your spending, plan a budget, or explore trusted Indian financial guidance." };

export default function ChatAssistant({ expenses, budget, supabase, authUser, onPrepareExpense, onNavigate, onPrepareBudget, onPrepareExpenseEdit, onRequestExpenseDelete, onPrepareCategoryBudget }) {
  const [messages, setMessages] = useState([welcomeMessage]);
  const historyKey = "opesora:assistant-history:" + (authUser?.id || "demo");
  const [loadedHistoryKey, setLoadedHistoryKey] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [remoteAiReady, setRemoteAiReady] = useState(false);
  const [error, setError] = useState("");
  const [modelStatus, setModelStatus] = useState("idle");
  const [modelProgress, setModelProgress] = useState(0);
  const [modelDevice, setModelDevice] = useState("");
  const modelRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(historyKey) || "null");
      const valid = Array.isArray(saved)
        ? saved.filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.text === "string").slice(-60)
        : [];
      setMessages(valid.length ? valid : [welcomeMessage]);
    } catch {
      setMessages([welcomeMessage]);
    }
    setLoadedHistoryKey(historyKey);
  }, [historyKey]);

  useEffect(() => {
    if (loadedHistoryKey !== historyKey) return;
    try {
      window.localStorage.setItem(historyKey, JSON.stringify(messages.slice(-60)));
    } catch {
      // Chat remains usable when browser storage is unavailable or full.
    }
  }, [messages, historyKey, loadedHistoryKey]);

  useEffect(() => {
    // Do not return scrollIntoView's value: React treats effect return values as cleanup functions.
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, streamingText]);

  function startNewChat() {
    setMessages([welcomeMessage]);
    setError("");
    setStreamingText("");
  }

  async function enableModel() {
    if (modelStatus === "loading" || modelRef.current) return;
    setModelStatus("loading");
    setModelProgress(0);
    setError("");
    try {
      const runtime = await loadLocalAssistant((event) => {
        if (typeof event?.progress === "number") setModelProgress(Math.max(0, Math.min(100, Math.round(event.progress))));
      });
      modelRef.current = runtime;
      setModelDevice(runtime.device);
      setModelStatus("ready");
    } catch (e) {
      setModelStatus("error");
      setError("The on-device model could not load in this browser. You can still use expense calculations and RAG source search. " + (e.message || ""));
    }
  }

  async function send(text = draft) {
    const question = text.trim();
    if (!question || busy) return;
    setDraft("");
    setError("");
    setMessages((items) => [...items, { role: "user", text: question }]);
    setBusy(true);
    try {
      const expenseEditDraft = parseExpenseEditDraftCommand(question);
      if (expenseEditDraft && typeof onPrepareExpenseEdit === "function") {
        const prepared = onPrepareExpenseEdit(expenseEditDraft);
        setMessages((items) => [...items, {
          role: "assistant",
          text: prepared
            ? `I found “${expenseEditDraft.title}” and opened its edit form. Review the new amount and tap Save changes to confirm.`
              : `I couldn't find exactly one expense titled “${expenseEditDraft.title}”. No transaction was changed.`,
          kind: "action-edit-draft"
        }]);
        return;
      }

      const expenseDeleteDraft = parseExpenseDeleteCommand(question);
      if (expenseDeleteDraft && typeof onRequestExpenseDelete === "function") {
        const result = await onRequestExpenseDelete(expenseDeleteDraft);
        setMessages((items) => [...items, {
          role: "assistant",
          text: getExpenseDeleteOutcomeMessage(expenseDeleteDraft.title, result),
          kind: "action-delete-confirmation"
        }]);
        return;
      }

      const categoryBudgetDraft = parseCategoryBudgetDraftCommand(question);
      if (categoryBudgetDraft && typeof onPrepareCategoryBudget === "function") {
        onPrepareCategoryBudget(categoryBudgetDraft);
        setMessages((items) => [...items, {
          role: "assistant",
          text: `I've filled your ${categoryBudgetDraft.category} monthly limit with ₹${categoryBudgetDraft.amount}. Review it on the Budgets page and tap Save to confirm.`,
          kind: "action-category-budget-draft"
        }]);
        return;
      }

      const overallBudgetDraft = parseOverallBudgetDraftCommand(question);
      if (overallBudgetDraft && typeof onPrepareBudget === "function") {
        onPrepareBudget(overallBudgetDraft);
        setMessages((items) => [...items, {
          role: "assistant",
          text: `I've filled your overall monthly budget with ₹${overallBudgetDraft}. Review it on the Budgets page and tap Save overall limit to confirm.`,
          kind: "action-budget-draft"
        }]);
        return;
      }

      const navigationTarget = parseWorkspaceNavigationCommand(question);
      if (navigationTarget && typeof onNavigate === "function") {
        onNavigate(navigationTarget);
        setMessages((items) => [...items, {
          role: "assistant",
          text: `Opening ${navigationTarget} for you.`,
          kind: "action-navigation"
        }]);
        return;
      }

      const expenseDraft = parseExpenseDraftCommand(question);
      if (expenseDraft && typeof onPrepareExpense === "function") {
        onPrepareExpense(expenseDraft);
        setMessages((items) => [...items, {
          role: "assistant",
          text: `I've prepared this expense for your review: ${expenseDraft.title} · ₹${expenseDraft.amount} · ${expenseDraft.category}. Check the details and tap Save expense to confirm it.`,
          kind: "action-draft"
        }]);
        return;
      }

      const casualReply = localConversationReply(question);
      if (casualReply) {
        setMessages((items) => [...items, { role: "assistant", text: casualReply, kind: "generated" }]);
        return;
      }

      const monthExpenses = getCurrentMonthExpenses(expenses);
      const personal = personalAnswer(question, monthExpenses, budget);
      if (personal) {
        // Keep both sides of a private dashboard calculation out of future cloud chat history.
        setMessages((items) => items.map((item, index) =>
          index === items.length - 1 && item.role === "user" && item.text === question
            ? { ...item, kind: "personal" }
            : item
        ));
      }
      let context = personal ? personalContext(monthExpenses, budget) + "\n\nCalculated answer: " + personal : "";
      let sources = [];
      let offlineAnswer = null;
      let retrievalNotice = "";
      if (!personal) {
        offlineAnswer = localKnowledgeAnswer(question);
        sources = offlineAnswer.sources;
        context = sources.map((item, index) => `[Offline source ${index + 1}: ${item.title} | ${item.source}]\n${item.excerpt}`).join("\n\n");
        if (!context) context = "No verified local reference matches this question. Do not invent facts, policies, or sources.";

        if (shouldUseCloudServices({ supabase, localModelReady: Boolean(modelRef.current) })) {
          try {
            const { data, error: invokeError } = await supabase.functions.invoke("opesora-knowledge-search", {
              body: { query: question, match_count: 4 }
            });
            if (invokeError) throw invokeError;
            if (data?.error) throw new Error(data.error);
            const results = (data?.results || []).slice(0, 3);
            if (results.length) {
              sources = results.map((item) => ({
                title: item.title,
                excerpt: item.content,
                source: item.source_name,
                url: safeExternalUrl(item.source_url)
              }));
              context = results.map((item, index) => `[Source ${index + 1}: ${item.title} | ${item.source_name}]\n${item.content}`).join("\n\n");
            } else {
              retrievalNotice = "The online knowledge search returned no matches; I used the offline reference library where possible.";
            }
          } catch (retrievalError) {
            retrievalNotice = "Online knowledge search is unavailable. I used the offline reference library where possible.";
          }
        } else {
          retrievalNotice = "You're in demo mode. Answers use the offline reference library; sign in for cloud knowledge search.";
        }
      }

      // Prefer authenticated cloud chat for signed-in users. Only chat messages and public
      // retrieval excerpts are sent; transaction rows and dashboard totals stay local.
      let cloudAiError = "";
      if (shouldUseCloudServices({ supabase, localModelReady: Boolean(modelRef.current) }) && !personal) {
        try {
          const result = await streamAssistantReply({
            supabase,
            messages: [
              ...filterCloudHistory(messages),
              { role: "user", content: question }
            ],
            context: sources.map((item, index) => "[Source " + (index + 1) + ": " + item.title + " | " + item.source + "]\n" + item.excerpt).join("\n\n"),
            onToken: setStreamingText
          });
          setStreamingText("");
          setRemoteAiReady(true);

          let actionMessage = "";
          let actionKind = "generated";
          if (result.toolCalls.length > 1) {
            actionMessage = "I can prepare one change at a time. Please ask me to do one action first.";
            actionKind = "knowledge";
          } else if (result.toolCalls.length === 1) {
            const { name, arguments: args } = result.toolCalls[0];
            const amount = Number(args.amount);
            const validAmount = Number.isFinite(amount) && amount > 0 && amount <= 10000000;
            const title = typeof args.title === "string" ? args.title.trim() : "";
            const category = normalizeExpenseCategory(args.category);
            const budgetCategory = ["Food", "Travel", "Study", "Shopping", "Other"].find((item) => item.toLowerCase() === String(args.category || "").toLowerCase());
            actionKind = "action-draft";

            if (name === "prepare_expense" && title && title.length <= 80 && validAmount && category && typeof onPrepareExpense === "function") {
              const draft = { title, amount: amount.toFixed(2), category };
              onPrepareExpense(draft);
              actionMessage = "I've prepared " + title + " for ₹" + draft.amount + " in " + category + ". Review the form and tap Save expense to confirm.";
            } else if (name === "prepare_monthly_budget" && validAmount && typeof onPrepareBudget === "function") {
              onPrepareBudget(amount.toFixed(2));
              actionMessage = "I've filled your overall monthly budget with ₹" + amount.toFixed(2) + ". Review it on Budgets and tap Save to confirm.";
            } else if (name === "prepare_category_budget" && validAmount && budgetCategory && typeof onPrepareCategoryBudget === "function") {
              onPrepareCategoryBudget({ category: budgetCategory, amount: amount.toFixed(2) });
              actionMessage = "I've filled your " + budgetCategory + " budget with ₹" + amount.toFixed(2) + ". Review it on Budgets and tap Save to confirm.";
            } else if (name === "prepare_expense_edit" && title && title.length <= 80 && validAmount && typeof onPrepareExpenseEdit === "function") {
              const prepared = onPrepareExpenseEdit({ title, amount: amount.toFixed(2) });
              actionMessage = prepared
                ? "I found " + title + " and opened its edit form. Review the change and tap Save changes to confirm."
                : "I couldn't find exactly one expense titled " + title + ". Nothing was changed.";
            } else if (name === "request_expense_delete" && title && title.length <= 80 && typeof onRequestExpenseDelete === "function") {
              const outcome = await onRequestExpenseDelete({ title });
              actionMessage = getExpenseDeleteOutcomeMessage(title, outcome);
              actionKind = "action-delete-confirmation";
            } else if (name === "navigate_to_page" && ["Overview", "Transactions", "Budgets", "Group split", "AI assistant"].includes(args.page) && typeof onNavigate === "function") {
              onNavigate(args.page);
              actionMessage = "Opening " + args.page + " for you.";
              actionKind = "action-navigation";
            } else {
              actionMessage = "I couldn't safely prepare that action from the details provided. Nothing was changed.";
              actionKind = "knowledge";
            }
          }

          if (actionMessage) {
            setMessages((items) => [...items, {
              role: "assistant",
              text: actionMessage,
              kind: actionKind,
              sources
            }]);
          } else {
            setMessages((items) => [...items, { role: "assistant", text: result.answer, kind: "generated", sources }]);
          }
          return;
        } catch (cloudError) {
          setStreamingText("");
          if (!/Sign in to use cloud AI/i.test(cloudError.message || "")) {
            cloudAiError = cloudError.message || "Cloud AI is temporarily unavailable.";
          }
        }
      }

      // Never ask the optional local model to answer an unsupported question without grounded context.
      if (modelRef.current && (personal || sources.length > 0)) {
        try {
          const answer = await modelRef.current.generate({ question, context });
          setMessages((items) => [...items, {
            role: "assistant",
            text: answer,
            // A local-model answer based on personal expense calculations must stay out of cloud history.
            kind: personal ? "personal" : "generated",
            sources
          }]);
        } catch (modelError) {
          const fallback = personal || buildKnowledgeFallback(sources);
          setMessages((items) => [...items, {
            role: "assistant",
            text: fallback,
            kind: "knowledge",
            sources
          }]);
          setError("On-device AI couldn't generate a reply, so I showed the available verified information instead. " + (modelError.message || ""));
        }
      } else if (personal) {
        setMessages((items) => [...items, { role: "assistant", text: personal, kind: "personal" }]);
      } else {
        setMessages((items) => [...items, {
          role: "assistant",
          text: sources.length ? buildKnowledgeFallback(sources) : offlineAnswer?.text || buildKnowledgeFallback(sources),
          kind: "knowledge",
          sources
        }]);
      }
      if (retrievalNotice || cloudAiError) setError([retrievalNotice, cloudAiError].filter(Boolean).join(" "));
    } catch (e) {
      setError(e.message || "I couldn't complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="assistant-page">
      <div className="assistant-intro">
        <div className="assistant-orb"><Sparkles size={22}/></div>
        <div><div className="eyebrow">O P E S O R A · MONEY GUIDE</div><h1>Ask away.</h1><p>A conversational money companion, grounded in trusted Indian financial education.</p></div>
      </div>
      <div className="assistant-layout">
        <div className="assistant-chat panel">
          <div className="chat-heading"><div className="chat-avatar"><Bot size={18}/></div><div><b>Opesora assistant</b><span><i/> {remoteAiReady ? "Cloud AI · grounded in Indian sources" : modelStatus === "ready" ? "On-device AI · Private calculations" : "Dashboard insights · India knowledge base"}</span></div><span className="chat-mode">{remoteAiReady ? "AI CHAT" : modelStatus === "ready" ? "LOCAL AI" : "RAG SEARCH"}</span><button type="button" className="chat-new-button" onClick={startNewChat} disabled={busy}><Plus size={13}/> New chat</button></div>
          <div className="chat-messages">
            {messages.map((message, index) => <div className={`chat-message ${message.role}`} key={index}>
              <div className="chat-bubble">{message.text}
                {message.sources?.map((source, i) => <article className="source-result" key={i}>
                  <div className="source-kicker"><BookOpen size={13}/> SOURCE {i + 1}</div>
                  <b>{source.title}</b>
                  <p>{source.excerpt}</p>
                  {source.url && <a href={source.url} target="_blank" rel="noreferrer">{source.source} <ArrowUpRight size={12}/></a>}
                </article>)}
              </div>
            </div>)}
            {streamingText && <div className="chat-message assistant"><div className="chat-bubble">{streamingText}</div></div>}
            {busy && !streamingText && <div className="chat-message assistant"><div className="chat-bubble typing"><LoaderCircle size={15}/> {modelRef.current ? "Thinking locally…" : supabase && authUser ? "Thinking with Opesora AI…" : "Searching your knowledge base…"}</div></div>}
            <div ref={bottomRef}/>
          </div>
          {error && <div className="chat-error" role="alert">{error}</div>}
          <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about your budget, UPI safety, saving..." aria-label="Ask Opesora"/>
            <button type="submit" disabled={!draft.trim() || busy} aria-label="Send message"><Send size={17}/></button>
          </form>
          <p className="chat-disclaimer">Educational information only. Never share passwords, OTPs or UPI PINs. Your dashboard totals and transaction records stay in this browser. {modelStatus === "ready" ? "With on-device AI enabled, your questions and retrieved reference excerpts are processed locally in this browser." : "Chat messages and public excerpts go to the free NVIDIA model, whose provider may retain prompts and replies for model improvement."} Never include passwords, OTPs, UPI PINs or identifying bank details.</p>
        </div>
        <aside className="assistant-side">
          <article className="panel model-panel">
            <div className="source-icon"><Cpu size={17}/></div>
            <h3>On-device AI model</h3>
            {modelStatus === "ready" ? <p className="model-ready">Model ready · running on {modelDevice}. Your expense summary is processed locally.</p> :
              modelStatus === "loading" ? <><p>Loading the local language model. First download is around 270–390 MB; your browser can cache it for later visits.</p><div className="model-progress"><span style={{ width: `${modelProgress}%` }}/></div><small>{modelProgress > 0 ? `${modelProgress}% downloaded` : "Preparing model…"}</small></> :
              <><p>Enable a small language model that generates answers in your browser. No paid AI API and no upload of your expense history.</p><button className="model-enable" onClick={enableModel}><Cpu size={14}/> {modelStatus === "error" ? "Try loading again" : "Enable on-device AI"}</button><small>First use requires a one-time model download. Newer devices work best.</small></>}
          </article>
          <article className="panel prompt-panel"><div className="panel-heading"><div><h2>Try asking</h2><p>Quick questions to get started</p></div></div>
            {["How much have I spent?", "How much is left in my budget?", "What should I know about UPI collect requests?", "How can I start saving as a student?"].map((item) => <button className="suggestion" key={item} onClick={() => send(item)}>{item}<ArrowUpRight size={14}/></button>)}
          </article>
          <article className="panel sources-panel"><div className="source-icon"><BookOpen size={17}/></div><h3>Grounded in Indian sources</h3><p>RAG retrieval draws from financial education material published by RBI, NPCI and SEBI.</p><div className="source-tags"><span>RBI</span><span>NPCI</span><span>SEBI</span></div></article>
          <p className="assistant-honesty">Small on-device models can make mistakes. Verify important financial information against the linked official sources.</p>
        </aside>
      </div>
    </section>
  );
}
