import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bot, BookOpen, LoaderCircle, Send, Sparkles } from "lucide-react";

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(value);

function personalAnswer(question, expenses, budget) {
  const q = question.toLowerCase();
  const spent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const remaining = Math.max(0, budget - spent);
  const safeToday = Math.max(0, Math.floor(remaining / 30));
  if (/safe to spend|spend today|today's limit|daily limit/.test(q)) {
    return `Your simple daily guide is ${money(safeToday)}. That's calculated from your ${money(remaining)} remaining monthly budget, spread across 30 days. It's a planning estimate, not a bank balance.`;
  }
  if (/how much.*(spent|spending)|total spent|spent so far|my expenses/.test(q)) {
    return `Your recorded expenses on this dashboard add up to ${money(spent)} across ${expenses.length} entries. Your monthly budget is ${money(budget)}, leaving ${money(remaining)}.`;
  }
  if (/budget.*(left|remaining)|remaining.*budget|left in.*budget/.test(q)) {
    return `You have ${money(remaining)} left from your ${money(budget)} monthly budget, based on ${money(spent)} in recorded expenses.`;
  }
  const category = ["food", "travel", "study", "shopping"].find((name) => q.includes(name));
  if (category && /(spent|expense|how much|total)/.test(q)) {
    const total = expenses.filter((item) => String(item.category).toLowerCase() === category)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return `Your recorded ${category} expenses total ${money(total)} across ${expenses.filter((item) => String(item.category).toLowerCase() === category).length} entries.`;
  }
  return null;
}

export default function ChatAssistant({ expenses, budget, supabase }) {
  const [messages, setMessages] = useState([{
    role: "assistant",
    text: "Hi! I'm Opesora's money guide. I can calculate summaries from the expenses shown in your dashboard, or retrieve trusted Indian financial guidance from RBI, NPCI and SEBI."
  }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [messages, busy]);

  async function send(text = draft) {
    const question = text.trim();
    if (!question || busy) return;
    setDraft("");
    setError("");
    setMessages((items) => [...items, { role: "user", text: question }]);
    setBusy(true);
    try {
      const personal = personalAnswer(question, expenses, budget);
      if (personal) {
        setMessages((items) => [...items, { role: "assistant", text: personal, kind: "personal" }]);
      } else {
        if (!supabase) throw new Error("Sign in to use the trusted financial knowledge search. Your dashboard still works in demo mode.");
        const { data, error: invokeError } = await supabase.functions.invoke("opesora-knowledge-search", {
          body: { query: question, match_count: 4 }
        });
        if (invokeError) throw invokeError;
        if (data?.error) throw new Error(data.error);
        const results = (data?.results || []).slice(0, 3);
        if (!results.length) {
          setMessages((items) => [...items, { role: "assistant", text: "I couldn't find a close match in the current India-focused knowledge library. Try asking about budgeting, UPI safety, payment fraud, saving, borrowing or investment risks.", kind: "knowledge" }]);
        } else {
          setMessages((items) => [...items, {
            role: "assistant",
            text: "I found these relevant passages in Opesora's trusted financial knowledge library. These are retrieved source notes, not a generated personalised recommendation.",
            kind: "knowledge",
            sources: results.map((item) => ({
              title: item.title,
              excerpt: item.content,
              source: item.source_name,
              url: item.source_url,
              similarity: item.similarity
            }))
          }]);
        }
      }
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
        <div><div className="eyebrow">O P E S O R A · MONEY GUIDE</div><h1>Ask away.</h1><p>Get a clearer picture of your money and find trusted financial education.</p></div>
      </div>
      <div className="assistant-layout">
        <div className="assistant-chat panel">
          <div className="chat-heading"><div className="chat-avatar"><Bot size={18}/></div><div><b>Opesora assistant</b><span><i/> Dashboard insights · India knowledge base</span></div><span className="chat-mode">RAG SEARCH</span></div>
          <div className="chat-messages">
            {messages.map((message, index) => <div className={`chat-message ${message.role}`} key={index}>
              <div className="chat-bubble">{message.text}
                {message.sources?.map((source, i) => <article className="source-result" key={i}>
                  <div className="source-kicker"><BookOpen size={13}/> SOURCE {i + 1}</div>
                  <b>{source.title}</b>
                  <p>{source.excerpt}</p>
                  <a href={source.url} target="_blank" rel="noreferrer">{source.source} <ArrowUpRight size={12}/></a>
                </article>)}
              </div>
            </div>)}
            {busy && <div className="chat-message assistant"><div className="chat-bubble typing"><LoaderCircle size={15}/> Searching your knowledge base…</div></div>}
            <div ref={bottomRef}/>
          </div>
          {error && <div className="chat-error" role="alert">{error}</div>}
          <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about your budget, UPI safety, saving..." aria-label="Ask Opesora"/>
            <button type="submit" disabled={!draft.trim() || busy} aria-label="Send message"><Send size={17}/></button>
          </form>
          <p className="chat-disclaimer">Educational information only. Never share passwords, OTPs or UPI PINs. Personal totals use only the expenses currently loaded in this dashboard.</p>
        </div>
        <aside className="assistant-side">
          <article className="panel prompt-panel"><div className="panel-heading"><div><h2>Try asking</h2><p>Quick questions to get started</p></div></div>
            {["How much have I spent?", "How much is left in my budget?", "What should I know about UPI collect requests?", "How can I start saving as a student?"].map((item) => <button className="suggestion" key={item} onClick={() => send(item)}>{item}<ArrowUpRight size={14}/></button>)}
          </article>
          <article className="panel sources-panel"><div className="source-icon"><BookOpen size={17}/></div><h3>Grounded in Indian sources</h3><p>Knowledge retrieval draws from financial education material published by RBI, NPCI and SEBI.</p><div className="source-tags"><span>RBI</span><span>NPCI</span><span>SEBI</span></div></article>
          <p className="assistant-honesty">Current mode: local expense calculations + retrieval-augmented source search. A generative language model is not connected yet.</p>
        </aside>
      </div>
    </section>
  );
}
