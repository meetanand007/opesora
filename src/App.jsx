import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import AuthPanel from "./AuthPanel";
const ChatAssistant = lazy(() => import("./ChatAssistant"));
const BudgetsPage = lazy(() => import("./WorkspacePages").then((module) => ({ default: module.BudgetsPage })));
const GroupSplitPage = lazy(() => import("./WorkspacePages").then((module) => ({ default: module.GroupSplitPage })));
import { supabase } from "./supabaseClient";
import { getMonthlySpendingInsights, isValidCloudExpenseRecord, filterValidLocalExpenseRecords, requiresLocalExpenseRecovery, localDateKey, parsePositiveBudget, formatExpenseDate } from "./finance.js";
import { parseBankStatementCsv } from "./csvImport.js";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleHelp,
  CreditCard, LayoutDashboard, Plus, Search, Settings2, Sparkles,
  Target, Users, Wallet, X, PiggyBank, TrendingUp, Bot, Pencil, Trash2
} from "lucide-react";

const seedToday = localDateKey();
const seedYesterdayDate = new Date();
seedYesterdayDate.setDate(seedYesterdayDate.getDate() - 1);
const seedYesterday = localDateKey(seedYesterdayDate);
const initialExpenses = [
  { id: 1, title: "Lunch at campus", category: "Food", amount: 120, date: "Today", expenseDate: seedToday, icon: "🍱" },
  { id: 2, title: "Metro recharge", category: "Travel", amount: 250, date: "Today", expenseDate: seedToday, icon: "🚇" },
  { id: 3, title: "Notebook", category: "Study", amount: 85, date: "Yesterday", expenseDate: seedYesterday, icon: "📚" },
  { id: 4, title: "Coffee with friends", category: "Food", amount: 95, date: "Yesterday", expenseDate: seedYesterday, icon: "☕" },
];

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(value);

function readExpenses() {
  try {
    const saved = localStorage.getItem("opesora-expenses");
    if (!saved) return initialExpenses;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return initialExpenses;
    return filterValidLocalExpenseRecords(parsed);
  } catch {
    return initialExpenses;
  }
}

function persistLocalExpenses(expenses) {
  try {
    const saved = localStorage.getItem("opesora-expenses");
    if (saved && requiresLocalExpenseRecovery(saved)) {
      localStorage.setItem("opesora-expenses-recovery", saved);
    }
    localStorage.setItem("opesora-expenses", JSON.stringify(expenses));
    return true;
  } catch {
    return false;
  }
}


function IntroExperience() {
  const [visible, setVisible] = useState(() => { try { return !sessionStorage.getItem("opesora-intro-seen"); } catch { return false; } });
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!visible) return undefined;
    try { sessionStorage.setItem("opesora-intro-seen", "1"); } catch { /* non-blocking */ }
    const timer = window.setTimeout(() => setVisible(false), reduceMotion ? 1 : 1100);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  const introCss = ".opesora-intro{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at 50% 48%,#24251f 0%,#171916 43%,#10120f 100%);color:#f2eee3;isolation:isolate;animation:intro-exit 1s cubic-bezier(.7,0,.2,1) 3.15s forwards}.opesora-intro:before{content:'';position:absolute;inset:-30%;background:linear-gradient(118deg,transparent 35%,#d8b66b12 48%,#f0d99d20 50%,transparent 56%);transform:translateX(-65%);animation:intro-sweep 2.2s ease-in-out .25s forwards}.intro-sheen{position:absolute;width:70vw;height:70vw;max-width:850px;max-height:850px;border:1px solid #b9954d22;border-radius:50%;box-shadow:0 0 100px #c69d4920,inset 0 0 70px #c69d4910;animation:intro-orbit 8s linear infinite}.intro-sheen:before,.intro-sheen:after{content:'';position:absolute;border:1px solid #d5b36b55;border-radius:50%;inset:8%;transform:rotate(-28deg) scaleY(.55)}.intro-sheen:after{inset:17%;border-color:#a8864738;transform:rotate(35deg) scaleY(.62)}.intro-portal{position:absolute;width:min(42vw,390px);height:min(42vw,390px);min-width:245px;min-height:245px;border:1.5px solid #d4ad5d;border-radius:50%;box-shadow:0 0 20px #c49a4c25,inset 0 0 24px #c49a4c12;transform:scale(.72);opacity:0;animation:portal-form 1.15s cubic-bezier(.2,.8,.2,1) .35s forwards,portal-expand 1.05s cubic-bezier(.65,0,.2,1) 2.55s forwards}.intro-portal:before{content:'';position:absolute;inset:10px;border:1px solid #c6a15b50;border-radius:50%;transform:rotateX(66deg) rotate(-18deg)}.intro-portal:after{content:'';position:absolute;left:50%;top:-3px;width:7px;height:7px;border-radius:50%;background:#f1d18b;box-shadow:0 0 14px 4px #d5ad5b;transform:translateX(-50%);animation:intro-orbit-dot 3s linear infinite}.intro-brand{position:relative;z-index:2;display:grid;justify-items:center;gap:13px;opacity:0;transform:translateY(12px);animation:intro-brand-in .8s ease 1.05s forwards}.intro-symbol{height:43px;display:flex;align-items:end;gap:5px}.intro-symbol i{display:block;width:9px;border-radius:2px 2px 0 0;background:linear-gradient(180deg,#f0d99d,#c39a4c);box-shadow:0 0 15px #d0a65025}.intro-symbol i:nth-child(1){height:19px}.intro-symbol i:nth-child(2){height:29px}.intro-symbol i:nth-child(3){height:41px;position:relative}.intro-symbol i:nth-child(3):after{content:'';position:absolute;width:17px;height:3px;right:-2px;top:-2px;background:#f0d99d;transform:rotate(-38deg);transform-origin:right}.intro-wordmark{font:500 clamp(25px,4vw,39px) Manrope,sans-serif;letter-spacing:.24em;padding-left:.24em;color:#eee8d8}.intro-tagline{font-size:9px;letter-spacing:.38em;padding-left:.38em;color:#b9a477}.intro-skip{position:absolute;z-index:5;right:25px;top:23px;border:1px solid #a58b514d;background:#171914aa;color:#d7c69e;border-radius:30px;padding:8px 13px;font:500 11px DM Sans,sans-serif;cursor:pointer;backdrop-filter:blur(8px)}.intro-skip:hover{border-color:#d8b66b;color:#fff0c6}.intro-floor{position:absolute;bottom:15%;width:min(75vw,780px);height:1px;background:linear-gradient(90deg,transparent,#b58e4a88,#f0d99d,#b58e4a88,transparent);box-shadow:0 0 24px #c69d4938;animation:intro-floor 1.3s ease .4s both}.intro-caption{position:absolute;top:calc(50% + min(25vw,205px));font-size:9px;letter-spacing:.28em;color:#8e8878;opacity:0;animation:intro-caption-in .7s ease 1.45s forwards}@keyframes intro-sweep{to{transform:translateX(65%)}}@keyframes intro-orbit{to{transform:rotate(360deg)}}@keyframes portal-form{to{opacity:1;transform:scale(1)}}@keyframes portal-expand{to{transform:scale(7);opacity:0;border-color:#f0d99d}}@keyframes intro-orbit-dot{to{transform:translateX(-50%) rotate(360deg)}}@keyframes intro-brand-in{to{opacity:1;transform:translateY(0)}}@keyframes intro-floor{from{opacity:0;transform:scaleX(.35)}to{opacity:1;transform:scaleX(1)}}@keyframes intro-caption-in{to{opacity:1}}@keyframes intro-exit{to{opacity:0;visibility:hidden;pointer-events:none}}@media(max-width:640px){.intro-portal{width:270px;height:270px}.intro-sheen{width:105vw;height:105vw}.intro-caption{top:calc(50% + 155px)}.intro-skip{right:15px;top:15px}}@media(prefers-reduced-motion:reduce){.opesora-intro{animation:none;opacity:0;visibility:hidden;pointer-events:none}.intro-sheen,.intro-portal,.intro-brand,.intro-floor,.intro-caption,.opesora-intro:before{animation:none!important}}";
  return (
    <div className="opesora-intro" role="status" aria-label="Opening Opesora">
      <style>{introCss}</style>
      <button className="intro-skip" onClick={() => setVisible(false)}>Skip intro ↗</button>
      <div className="intro-sheen" aria-hidden="true"/>
      <div className="intro-portal" aria-hidden="true"/>
      <div className="intro-brand">
        <div className="intro-symbol" aria-hidden="true"><i/><i/><i/></div>
        <div className="intro-wordmark">OPESORA</div>
        <div className="intro-tagline">PLAN · TRACK · GROW</div>
      </div>
      <div className="intro-floor" aria-hidden="true"/>
      <div className="intro-caption">A CLEARER WAY TO MANAGE YOUR MONEY</div>
    </div>
  );
}

export default function App() {
  const [expenses, setExpenses] = useState(readExpenses);
  const [budget, setBudget] = useState(() => parsePositiveBudget(localStorage.getItem("opesora-budget")));
  const [budgetDraft, setBudgetDraft] = useState(() => String(parsePositiveBudget(localStorage.getItem("opesora-budget"))));
  const [categoryBudgetDraft, setCategoryBudgetDraft] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [statementPreview, setStatementPreview] = useState(null);
  const [statementError, setStatementError] = useState("");
  const [statementBusy, setStatementBusy] = useState(false);
  const statementInputRef = useRef(null);
  const [form, setForm] = useState({ title: "", category: "Food", amount: "" });
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [activeNav, setActiveNav] = useState(() => ({ "#transactions": "Transactions", "#budgets": "Budgets", "#groups": "Group split", "#ai": "AI assistant" }[window.location.hash] || "Overview"));
  const [formErrors, setFormErrors] = useState({});
  const [query, setQuery] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const authUserRef = useRef(null);
  const authEventReceivedRef = useRef(false);
  const isCurrentAccount = (userId) => (authUserRef.current?.id ?? null) === (userId ?? null);
  const [showAuth, setShowAuth] = useState(false);
  const [authRecoveryMode, setAuthRecoveryMode] = useState(false);
  const [cloudStatus, setCloudStatus] = useState("");
  const [cloudError, setCloudError] = useState("");
  const [cloudCanRetry, setCloudCanRetry] = useState(false);
  const [cloudRetry, setCloudRetry] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    authEventReceivedRef.current = false;
    supabase.auth.getSession().then(({ data }) => {
      // An auth event is authoritative if it arrives while the initial lookup is pending.
      if (authEventReceivedRef.current) return;
      const currentUser = data.session?.user ?? null;
      authUserRef.current = currentUser;
      setAuthUser(currentUser);
    }).catch(() => {
      if (authEventReceivedRef.current) return;
      setCloudStatus("SESSION ISSUE");
      setCloudError("We couldn’t verify your sign-in session. Check your connection and refresh the page.");
      setCloudCanRetry(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      authEventReceivedRef.current = true;
      if (event === "PASSWORD_RECOVERY") {
        setAuthRecoveryMode(true);
        setShowAuth(true);
      }
      const nextUser = session?.user ?? null;
      const previousUserId = authUserRef.current?.id ?? null;
      if (nextUser?.id !== previousUserId) {
        setShowForm(false);
        setEditingExpenseId(null);
        setForm({ title: "", category: "Food", amount: "" });
        setQuery("");
        setExpenses(nextUser ? [] : readExpenses());
        setBudget(nextUser ? 12000 : (parsePositiveBudget(localStorage.getItem("opesora-budget"))));
        setCloudStatus(nextUser ? "SYNCING" : "");
        setCloudError("");
        setCloudCanRetry(false);
      }
      authUserRef.current = nextUser;
      setAuthUser(nextUser);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const hashFor = { Overview: "", Transactions: "#transactions", Budgets: "#budgets", "Group split": "#groups", "AI assistant": "#ai" };
    const syncHash = () => setActiveNav(({ "#transactions": "Transactions", "#budgets": "Budgets", "#groups": "Group split", "#ai": "AI assistant" }[window.location.hash] || "Overview"));
    const nextHash = hashFor[activeNav] || "";
    if (window.location.hash !== nextHash) window.history.pushState({ opesoraPage: activeNav }, "", window.location.pathname + window.location.search + nextHash);
    window.addEventListener("popstate", syncHash);
    window.addEventListener("hashchange", syncHash);
    return () => { window.removeEventListener("popstate", syncHash); window.removeEventListener("hashchange", syncHash); };
  }, [activeNav]);

  useEffect(() => {
    if (!showForm && !showAuth) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (showForm) closeExpenseForm();
        else { setShowAuth(false); setAuthRecoveryMode(false); }
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector(".expense-modal, .auth-modal");
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex=\"-1\"])")];
      if (!focusable.length) { event.preventDefault(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, showAuth]);

  useEffect(() => {
    if (!authUser || !supabase) return;
    let cancelled = false;
    async function loadCloudData() {
      try {
      setCloudStatus("SYNCING");
      setCloudError("");
      setCloudCanRetry(false);
      const monthStart = localDateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      const { data, error } = await supabase.from("expenses")
        .select("id, amount, category, note, expense_date")
        .eq("user_id", authUser.id)
        .order("expense_date", { ascending: false });
      if (cancelled || !isCurrentAccount(authUser.id)) return;
      if (error) {
        setCloudStatus("SYNC ISSUE");
        setCloudError("We couldn’t load your saved expenses. Check your connection and try syncing again.");
        setCloudCanRetry(true);
        return;
      }
      if (!Array.isArray(data) || data.some((row) => !isValidCloudExpenseRecord(row))) {
        setCloudStatus("SYNC ISSUE");
        setCloudError("Some saved expenses contain invalid details. Your existing dashboard data was kept unchanged; review the affected records before relying on your totals.");
        setCloudCanRetry(false);
        return;
      }
      const today = localDateKey(new Date());
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = localDateKey(yesterdayDate);
      setExpenses(data.map((row) => ({
        id: row.id,
        title: row.note || row.category,
        category: row.category,
        amount: Number(row.amount),
        date: row.expense_date === today ? "Today" : row.expense_date === yesterday ? "Yesterday" : row.expense_date,
        expenseDate: row.expense_date,
        icon: row.category === "Food" ? "🍜" : row.category === "Travel" ? "🚌" : row.category === "Study" ? "📖" : "🛍️"
      })));
      const { data: budgetRow, error: budgetError } = await supabase.from("budgets")
        .select("monthly_limit")
        .eq("user_id", authUser.id)
        .eq("category", "Overall")
        .eq("month_start", monthStart)
        .maybeSingle();
      if (cancelled || !isCurrentAccount(authUser.id)) return;
      if (budgetError) {
        setCloudStatus("SYNC ISSUE");
        setCloudError("Your expenses loaded, but we couldn’t load your budget. Try syncing again.");
        setCloudCanRetry(true);
        return;
      }
      if (budgetRow) {
        const cloudBudget = parsePositiveBudget(budgetRow.monthly_limit, Number.NaN);
        if (!Number.isFinite(cloudBudget)) {
          setCloudStatus("SYNC ISSUE");
          setCloudError("Your expenses loaded, but the saved monthly budget is invalid. Update your budget before relying on spending guidance.");
          setCloudCanRetry(false);
          return;
        }
        setBudget(cloudBudget);
      }
      setCloudStatus("CLOUD SYNC");
      } catch {
        if (cancelled || !isCurrentAccount(authUser.id)) return;
        setCloudStatus("SYNC ISSUE");
        setCloudError("We couldn’t finish syncing your account. Check your connection and try syncing again.");
        setCloudCanRetry(true);
      }
    }
    loadCloudData();
    return () => { cancelled = true; };
  }, [authUser, cloudRetry]);

  useEffect(() => {
    if (!authUser) localStorage.setItem("opesora-budget", String(budget));
  }, [budget, authUser]);
  useEffect(() => {
    setBudgetDraft(String(budget));
  }, [budget]);

  const monthlyInsights = useMemo(() => getMonthlySpendingInsights(expenses), [expenses]);
  const spent = monthlyInsights.spent;
  const allTimeSpent = useMemo(() => expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0), [expenses]);
  const categoryInsights = monthlyInsights.categories;
  const topCategory = categoryInsights[0] || null;
  const { daysElapsed, daysInMonth, averageDailySpend, projectedMonthSpend } = monthlyInsights;
  const daysRemaining = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate() + 1;
  const safeToday = Math.max(0, Math.floor((budget - spent) / daysRemaining));
  const todayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toUpperCase() + " · YOUR MONEY CHECK-IN";
  const filtered = expenses.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()));
  const accountLabel = typeof authUser?.user_metadata?.full_name === "string" && authUser.user_metadata.full_name.trim()
    ? authUser.user_metadata.full_name.trim()
    : authUser?.email?.split("@")[0] || "Student account";

  async function addExpense(event) {
    event.preventDefault();
    const errors = {};
    if (!form.title.trim()) errors.title = "Enter what you spent on.";
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) errors.amount = "Enter an amount greater than ₹0.";
    if (Object.keys(errors).length) { setFormErrors(errors); return; }
    setFormErrors({});
    try {
      const originalExpense = editingExpenseId ? expenses.find((item) => item.id === editingExpenseId) : null;
      const today = localDateKey(new Date());
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = localDateKey(yesterdayDate);
      const originalDate = originalExpense?.expenseDate || originalExpense?.expense_date || (originalExpense?.date === "Yesterday" ? yesterday : originalExpense?.date === "Today" ? today : originalExpense?.date);
      const expenseDate = editingExpenseId ? (originalDate || today) : today;
      const expense = { ...form, amount: Number(form.amount), date: editingExpenseId ? (originalExpense?.date || expenseDate) : "Today", expenseDate, icon: form.category === "Food" ? "🍜" : form.category === "Travel" ? "🚌" : form.category === "Study" ? "📖" : "🛍️" };
      if (editingExpenseId) {
        if (authUser && supabase) {
          const { data: updated, error } = await supabase.from("expenses").update({ amount: expense.amount, category: expense.category, note: expense.title }).eq("id", editingExpenseId).eq("user_id", authUser.id).select("id,amount,category,note").maybeSingle();
          if (!isCurrentAccount(authUser.id)) return;
          if (error || !updated || Number(updated.amount) !== expense.amount || updated.category !== expense.category || updated.note !== expense.title) {
            setCloudStatus("SAVE FAILED");
            setCloudError("We couldn’t verify that this edit was saved to your account. Your displayed transaction is unchanged; please retry.");
            setCloudCanRetry(false);
            return;
          }
          setCloudStatus("CLOUD SYNC"); setCloudError("");
        }
        const updatedExpenses = expenses.map((item) => item.id === editingExpenseId ? { ...item, ...expense, id: editingExpenseId } : item);
        if (!authUser && !persistLocalExpenses(updatedExpenses)) {
          setCloudStatus("LOCAL SAVE ISSUE");
          setCloudError("Your browser couldn’t save this change. Your previous expense data was kept; free up browser storage and try again.");
          setCloudCanRetry(false);
          return;
        }
        setExpenses(updatedExpenses);
      } else if (authUser && supabase) {
        const { data, error } = await supabase.from("expenses").insert({
          user_id: authUser.id,
          amount: expense.amount,
          category: expense.category,
          note: expense.title,
          payment_method: "other",
          expense_date: localDateKey(new Date())
        }).select("id").single();
        if (!isCurrentAccount(authUser.id)) return;
        if (error || !data?.id) {
          setCloudStatus("SAVE FAILED");
          setCloudError("This expense wasn’t saved to your account. Your existing transactions are unchanged; please try again.");
          setCloudCanRetry(false);
          return;
        }
        setExpenses((items) => [{ ...expense, id: data.id }, ...items]);
        setCloudStatus("CLOUD SYNC");
        setCloudError("");
      } else {
        const nextExpenses = [{ ...expense, id: Date.now() }, ...expenses];
        if (!persistLocalExpenses(nextExpenses)) {
          setCloudStatus("LOCAL SAVE ISSUE");
          setCloudError("Your browser couldn’t save this expense. Your previous expense data was kept; free up browser storage and try again.");
          setCloudCanRetry(false);
          return;
        }
        setExpenses(nextExpenses);
      }
      setForm({ title: "", category: "Food", amount: "" });
      setEditingExpenseId(null);
      setShowForm(false);
    } catch {
      if (authUser && !isCurrentAccount(authUser.id)) return;
      setCloudStatus("SAVE FAILED");
      setCloudError("The expense could not be saved because the connection failed. Your displayed transactions are unchanged; please retry.");
      setCloudCanRetry(false);
    }
  }

  async function handleStatementFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("CSV files must be smaller than 2 MB.");
      const parsed = parseBankStatementCsv(await file.text());
      const keyFor = (item) => [item.expenseDate || item.expense_date, item.title.trim().toLowerCase(), Number(item.amount).toFixed(2)].join("|");
      const seen = new Set(expenses.map(keyFor));
      const transactions = [];
      let duplicates = 0;
      for (const item of parsed.transactions) {
        const key = keyFor(item);
        if (seen.has(key)) {
          duplicates += 1;
          continue;
        }
        seen.add(key);
        transactions.push(item);
      }
      setStatementPreview({ filename: file.name, transactions, duplicates, skipped: parsed.skipped });
      setStatementError("");
    } catch (error) {
      setStatementPreview(null);
      setStatementError(error.message || "This statement could not be read.");
    }
  }

  async function confirmStatementImport() {
    if (!statementPreview?.transactions?.length || statementBusy) return;
    setStatementBusy(true);
    setStatementError("");

    const today = localDateKey(new Date());
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = localDateKey(yesterdayDate);
    const iconFor = (category) => category === "Food" ? "🍜" : category === "Travel" ? "🚌" : category === "Study" ? "📖" : "🛍️";
    const dateLabel = (date) => date === today ? "Today" : date === yesterday ? "Yesterday" : new Date(date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    const records = statementPreview.transactions.map((item) => ({
      title: item.title,
      category: item.category,
      amount: Number(item.amount),
      expenseDate: item.expenseDate,
      date: dateLabel(item.expenseDate),
      icon: iconFor(item.category),
    }));

    try {
      if (authUser && supabase) {
        const payload = records.map((item) => ({
          user_id: authUser.id,
          amount: item.amount,
          category: item.category,
          note: item.title,
          payment_method: "other",
          expense_date: item.expenseDate,
        }));
        const { data, error } = await supabase.from("expenses").insert(payload).select("id,amount,category,note,expense_date");
        if (!isCurrentAccount(authUser.id)) return;
        if (error || !Array.isArray(data) || data.length !== payload.length || data.some((row) => !row.id)) {
          setCloudStatus("IMPORT FAILED");
          setStatementError("We couldn't verify every imported transaction. Your current transaction list was left unchanged; please retry.");
          return;
        }
        const imported = data.map((row, index) => ({
          ...records[index],
          id: row.id,
          title: row.note,
          amount: Number(row.amount),
          category: row.category,
          expenseDate: row.expense_date,
        }));
        setExpenses((items) => [...imported, ...items]);
        setCloudStatus("CLOUD SYNC");
        setCloudError("");
      } else {
        const nextExpenses = [
          ...records.map((item, index) => ({ ...item, id: Date.now() + index })),
          ...expenses,
        ];
        if (!persistLocalExpenses(nextExpenses)) {
          setCloudStatus("LOCAL SAVE ISSUE");
          setStatementError("Your browser couldn't save this import. Your previous transactions were kept; free up browser storage and retry.");
          return;
        }
        setExpenses(nextExpenses);
      }
      setStatementPreview(null);
    } catch {
      if (authUser && !isCurrentAccount(authUser.id)) return;
      setStatementError("The statement import failed. Your displayed transactions are unchanged; please retry.");
    } finally {
      setStatementBusy(false);
    }
  }

  function openNewExpense() {
    setEditingExpenseId(null);
    setForm({ title: "", category: "Food", amount: "" });
    setShowForm(true);
  }

  function prepareExpenseDraft(draft) {
    if (!draft || typeof draft.title !== "string" || !Number.isFinite(Number(draft.amount))) return;
    setActiveNav("Overview");
    setEditingExpenseId(null);
    setForm({ title: draft.title, category: draft.category, amount: String(draft.amount) });
    setShowForm(true);
  }

  function prepareBudgetDraft(amount) {
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) return;
    setActiveNav("Budgets");
    setBudgetDraft(String(amount));
  }

  function prepareCategoryBudgetDraft(draft) {
    if (!draft || !["Food", "Travel", "Study", "Shopping", "Other"].includes(draft.category) || !Number.isFinite(Number(draft.amount)) || Number(draft.amount) <= 0) return;
    setCategoryBudgetDraft(draft);
    setActiveNav("Budgets");
  }

  function prepareExpenseEditDraft(draft) {
    const matches = expenses.filter((item) => item.title.trim().toLowerCase() === draft.title.trim().toLowerCase());
    if (matches.length !== 1) return false;
    const item = matches[0];
    setEditingExpenseId(item.id);
    setForm({ title: item.title, category: item.category, amount: String(draft.amount) });
    setShowForm(true);
    return true;
  }

  async function requestExpenseDeleteDraft(draft) {
    const matches = expenses.filter((item) => item.title.trim().toLowerCase() === draft.title.trim().toLowerCase());
    if (matches.length !== 1) return "not-found";
    return deleteExpense(matches[0]);
  }

  function closeExpenseForm() {
    setFormErrors({});
    setShowForm(false);
    setEditingExpenseId(null);
    setForm({ title: "", category: "Food", amount: "" });
  }

  function editExpense(item) {
    setEditingExpenseId(item.id);
    setForm({ title: item.title, category: item.category, amount: String(item.amount) });
    setShowForm(true);
  }

  async function deleteExpense(item) {
    if (!window.confirm(`Delete “${item.title}” (${money(item.amount)})? This cannot be undone.`)) return "cancelled";
    try {
      if (authUser && supabase) {
        const { data: deleted, error } = await supabase.from("expenses").delete().eq("id", item.id).eq("user_id", authUser.id).select("id").maybeSingle();
        if (!isCurrentAccount(authUser.id)) return "failed";
        if (error || !deleted) {
          setCloudStatus("DELETE FAILED");
          setCloudError("We couldn’t verify that this expense was deleted. It remains in your account view; please retry.");
          setCloudCanRetry(false);
          return "failed";
        }
        setCloudStatus("CLOUD SYNC"); setCloudError("");
      }
      const nextExpenses = expenses.filter((entry) => entry.id !== item.id);
      if (!authUser && !persistLocalExpenses(nextExpenses)) {
        setCloudStatus("LOCAL SAVE ISSUE");
        setCloudError("Your browser couldn’t save this deletion. Your previous expense data was kept; free up browser storage and try again.");
        setCloudCanRetry(false);
        return "failed";
      }
      setExpenses(nextExpenses);
      return "deleted";
    } catch {
      if (authUser && !isCurrentAccount(authUser.id)) return "failed";
      setCloudStatus("DELETE FAILED");
      setCloudError("The expense could not be deleted because the connection failed. It remains in your account view; please retry.");
      setCloudCanRetry(false);
      return "failed";
    }
  }

  async function saveBudget(nextValue = Number(budgetDraft)) {
    const nextBudget = Number(nextValue);
    if (!Number.isFinite(nextBudget) || nextBudget <= 0) {
      setCloudStatus("SAVE FAILED");
      setCloudError("Enter a monthly budget greater than ₹0.");
      setCloudCanRetry(false);
      return;
    }
    if (!authUser || !supabase) {
      setBudget(nextBudget);
      setCloudError("");
      return;
    }
    try {
      const monthStart = localDateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      const { data: existing, error: readError } = await supabase.from("budgets")
        .select("id").eq("user_id", authUser.id).eq("category", "Overall")
        .eq("month_start", monthStart).maybeSingle();
      if (!isCurrentAccount(authUser.id)) return;
      if (readError) { setCloudStatus("SAVE FAILED"); setCloudError("We couldn’t check your saved budget. Your current budget is unchanged; please retry."); setCloudCanRetry(false); return; }
      const result = existing
        ? await supabase.from("budgets").update({ monthly_limit: nextBudget }).eq("id", existing.id).select("id,monthly_limit").maybeSingle()
        : await supabase.from("budgets").insert({ user_id: authUser.id, category: "Overall", monthly_limit: nextBudget, month_start: monthStart }).select("id,monthly_limit").single();
      if (!isCurrentAccount(authUser.id)) return;
      const saved = !result.error && result.data && Number(result.data.monthly_limit) === nextBudget;
      if (!saved) {
        setCloudStatus("SAVE FAILED");
        setCloudError("We couldn’t verify that your budget change was saved. Your current budget is unchanged; please retry.");
        setCloudCanRetry(false);
        return;
      }
      setBudget(nextBudget);
      setCloudStatus("CLOUD SYNC");
      setCloudError("");
      setCloudCanRetry(false);
    } catch {
      if (!isCurrentAccount(authUser.id)) return;
      setCloudStatus("SAVE FAILED");
      setCloudError("Your budget change could not be saved because the connection failed. Your current budget is unchanged; please retry.");
      setCloudCanRetry(false);
    }
  }

  async function signOut() {
    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      setCloudStatus("");
      setCloudError("");
      setCloudCanRetry(false);
    } catch {
      setCloudStatus("SIGN OUT FAILED");
      setCloudError("We couldn’t sign you out because the connection failed. Please retry.");
      setCloudCanRetry(false);
    }
  }

  const nav = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Transactions", icon: CreditCard },
    { label: "Budgets", icon: Target },
    { label: "Group split", icon: Users },
    { label: "AI assistant", icon: Sparkles },
  ];

  return (
    <>
      <IntroExperience />
      <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActiveNav("Overview")}><span className="brand-mark">o</span><span>opesora<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">YOUR MONEY SPACE</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} className={activeNav === label ? "nav-item active" : "nav-item"} onClick={() => setActiveNav(label)}><Icon size={18}/>{label}</button>)}</nav>
        <div className="sidebar-bottom"><div className="help-card" role="button" tabIndex={0} onClick={() => setActiveNav("AI assistant")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setActiveNav("AI assistant"); }}><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><span>Small steps make a big difference.</span></div><div className="profile" aria-label={authUser ? `Signed in as ${accountLabel}` : "Demo workspace"}><div className="avatar">{accountLabel.charAt(0).toUpperCase()}</div><span><b>{accountLabel}</b><small>{authUser?.email || "Demo workspace"}</small></span></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="mobile-brand"><span className="brand-mark">o</span> opesora<span className="brand-dot">.</span></div><div className="breadcrumb">Your workspace <span>/</span> <b>{activeNav}</b></div><div className="top-actions"><span className="demo-pill"><i/> {authUser ? (cloudStatus || "CLOUD SYNC") : cloudStatus === "SESSION ISSUE" || cloudStatus === "LOCAL SAVE ISSUE" ? cloudStatus : "DEMO MODE"}</span><span className="icon-button" aria-hidden="true"><Bell size={18}/></span><button className="account-chip" onClick={() => authUser ? signOut() : setShowAuth(true)}>{authUser ? "Sign out" : "Sign in"}</button></div></header>

        {cloudError && (authUser || cloudStatus === "SESSION ISSUE" || cloudStatus === "LOCAL SAVE ISSUE") && <div className="cloud-error-banner" role="alert"><span>{cloudError}</span>{cloudCanRetry && <button type="button" onClick={() => setCloudRetry((value) => value + 1)}>Retry sync</button>}</div>}

        {activeNav === "AI assistant" ? <Suspense fallback={<div className="assistant-loading" role="status">Preparing your money guide…</div>}><ChatAssistant key={authUser?.id ?? "demo"} authUser={authUser} expenses={expenses} budget={budget} supabase={supabase} onPrepareExpense={prepareExpenseDraft} onNavigate={setActiveNav} onPrepareBudget={prepareBudgetDraft} onPrepareExpenseEdit={prepareExpenseEditDraft} onRequestExpenseDelete={requestExpenseDeleteDraft} onPrepareCategoryBudget={prepareCategoryBudgetDraft} /></Suspense> : activeNav === "Overview" || activeNav === "Transactions" ? <>
          <section className="welcome-row"><div><div className="eyebrow">{todayLabel}</div><h1>{activeNav === "Overview" ? "A little more clarity." : "Your transactions."}</h1><p>{activeNav === "Overview" ? "Your money has a plan. Let's keep it that way." : "Every small expense adds up. Keep an eye on the details."}</p></div><button className="primary-button" onClick={openNewExpense}><Plus size={17}/> Add expense</button></section>
{activeNav === "Transactions" ? <>
          <section className="transactions-overview">
            <div className="transactions-intro">
              <div><span className="eyebrow">YOUR MONEY, IN MOTION</span><h2>Every rupee, accounted for.</h2><p>A clear timeline of where your money goes.</p></div>
              <div className="transaction-total"><span>TOTAL RECORDED</span><strong>{money(allTimeSpent)}</strong><small>{expenses.length} transactions</small></div>
            </div>
            <div className="transaction-summary">
              <article><span>Recorded expenses</span><strong>{expenses.length}</strong><small>All activity in this view</small></article>
              <article><span>Average transaction</span><strong>{money(expenses.length ? allTimeSpent / expenses.length : 0)}</strong><small>Per recorded expense</small></article>
              <article><span>Largest expense</span><strong>{money(expenses.length ? Math.max(...expenses.map((item) => Number(item.amount))) : 0)}</strong><small>Highest single amount</small></article>
            </div>
          </section>
          <section className="panel all-transactions-panel">
            <div className="panel-heading"><div><h2>All transactions</h2><p>Your recorded money moves, newest first</p></div><div className="transaction-heading-actions"><button type="button" className="secondary-button" onClick={() => statementInputRef.current?.click()}>Import CSV</button><span className="transaction-count">{filtered.length} shown</span></div></div>
            <input ref={statementInputRef} type="file" accept=".csv,text/csv" aria-label="Choose bank statement CSV" hidden onChange={handleStatementFileChange}/>
            {statementError && !statementPreview && <p className="workspace-notice" role="alert">{statementError}</p>}
            <div className="search-box"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expenses"/></div>
            <div className="transaction-list full-transaction-list">{filtered.length ? filtered.map((item) => <div className="transaction transaction-manage" key={item.id}><div className="transaction-emoji">{item.icon}</div><div className="transaction-info"><b>{item.title}</b><span>{item.category} · {formatExpenseDate(item)}</span></div><strong>-{money(item.amount)}</strong><div className="transaction-actions"><button type="button" onClick={() => editExpense(item)} aria-label={`Edit ${item.title}`} title="Edit expense"><Pencil size={15}/></button><button type="button" onClick={() => deleteExpense(item)} aria-label={`Delete ${item.title}`} title="Delete expense"><Trash2 size={15}/></button></div></div>) : <div className="empty-state">No matching expenses yet.</div>}</div>
          </section>
        </> : <>          <section className="hero-card"><div className="hero-copy"><div className="hero-label"><Wallet size={15}/> SAFE TO SPEND TODAY</div><div className="hero-amount">{money(safeToday)}</div><p>A simple daily guide based on your remaining monthly budget.</p><div className="hero-foot"><span className={spent > budget ? "budget-warning-text" : ""}><span className="pulse-dot"/> {spent > budget ? `Over budget by ${money(spent - budget)}` : "You’re in control"}</span><span>Monthly plan <b>{money(budget)}</b></span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="coin coin-back">₹</div><div className="coin coin-front">₹</div><div className="art-spark">✳</div></div></section>

          <section className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Total spent</span><span className="stat-icon peach"><ArrowUpRight size={17}/></span></div><strong>{money(spent)}</strong><small>Across {monthlyInsights.transactionCount} expenses this month</small></article><article className="stat-card"><div className="stat-top"><span>Budget remaining</span><span className="stat-icon mint"><PiggyBank size={17}/></span></div><strong>{money(Math.max(0, budget - spent))}</strong><small>Of {money(budget)} monthly budget</small></article><article className="stat-card"><div className="stat-top"><span>Budget used</span><span className="stat-icon lilac"><TrendingUp size={17}/></span></div><strong>{budget ? Math.round(spent / budget * 100) : 0}%</strong><small className={spent > budget ? "budget-warning-text" : ""}>{spent > budget ? "Over budget" : "Within budget"}</small><div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(100, spent / budget * 100)}%` }}/></div></article></section>

          <section className="spending-insights" aria-labelledby="spending-insights-title">
            <div className="insights-heading"><div><span className="eyebrow">YOUR MONTH, DECODED</span><h2 id="spending-insights-title">Spending insights</h2><p>Patterns from your recorded expenses this month.</p></div><span className="insights-period">{daysElapsed} of {daysInMonth} days elapsed</span></div>
            <div className="insights-metrics">
              <article className="insight-metric"><span>Average per day</span><strong>{money(averageDailySpend)}</strong><small>Month-to-date average</small></article>
              <article className="insight-metric"><span>Month-end estimate</span><strong>{money(projectedMonthSpend)}</strong><small>At your current daily pace</small></article>
              <article className="insight-metric"><span>Top category</span><strong>{topCategory?.category || "—"}</strong><small>{topCategory ? money(topCategory.amount) + " recorded" : "Add expenses to see a pattern"}</small></article>
            </div>
            <div className="insights-category-panel">
              <div className="insights-category-heading"><b>Where it’s going</b><span>{money(spent)} total this month</span></div>
              {categoryInsights.length ? <div className="insights-category-list">{categoryInsights.map(({category,amount}) => <div className="insight-category" key={category}><div><span>{category}</span><b>{money(amount)}</b></div><div className="insight-track"><span style={{width: (spent ? amount / spent * 100 : 0) + "%"}}/></div></div>)}</div> : <div className="insights-empty">Your category breakdown will appear after you record an expense.</div>}
            </div>
            <p className="insights-footnote">Estimates use only expenses recorded in Opesora; they are not bank statements or guaranteed forecasts.</p>
          </section>

          <section className="content-grid"><article className="panel transactions-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest money moves</p></div><button className="text-button" onClick={() => setActiveNav("Transactions")}>View all <ArrowUpRight size={14}/></button></div><div className="search-box"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expenses"/></div><div className="transaction-list">{filtered.length ? filtered.slice(0, 5).map((item) => <div className="transaction" key={item.id}><div className="transaction-emoji">{item.icon}</div><div className="transaction-info"><b>{item.title}</b><span>{item.category} · {formatExpenseDate(item)}</span></div><strong>-{money(item.amount)}</strong></div>) : <div className="empty-state">No matching expenses yet.</div>}</div></article>
          <article className="panel budget-panel"><div className="panel-heading"><div><h2>Monthly budget</h2><p>A plan, not a restriction</p></div><span className="budget-symbol"><Target size={18}/></span></div><div className="budget-number">{money(budget)}</div><div className="budget-caption">Your monthly spending limit</div><div className="budget-bar"><div style={{ width: `${Math.min(100, spent / budget * 100)}%` }}/></div><div className="budget-legend"><span><i className="legend-spent"/> Spent <b>{money(spent)}</b></span><span><i className="legend-left"/> Left <b>{money(Math.max(0, budget-spent))}</b></span></div><label className="budget-edit">Adjust budget<input type="number" min="0.01" step="0.01" value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} onBlur={() => saveBudget()}/></label></article></section>
        </>}</> : activeNav === "Budgets" ? <Suspense fallback={<div className="assistant-loading" role="status">Opening your budgets…</div>}><BudgetsPage key={authUser?.id ?? "demo"} authUser={authUser} supabase={supabase} budget={budget} budgetDraft={budgetDraft} setBudgetDraft={setBudgetDraft} expenses={expenses} saveOverallBudget={saveBudget} categoryBudgetDraft={categoryBudgetDraft} onClearCategoryBudgetDraft={() => setCategoryBudgetDraft(null)}/></Suspense> : <Suspense fallback={<div className="assistant-loading" role="status">Opening your group split…</div>}><GroupSplitPage key={authUser?.id ?? "demo"} authUser={authUser} supabase={supabase}/></Suspense>}

        {activeNav === "Overview" && <button
          type="button"
          className="assistant-fab"
          onClick={() => setActiveNav("AI assistant")}
          aria-label="Open Opesora AI assistant"
          title="Chat with Opesora"
        >
          <span className="assistant-fab-icon"><Bot size={19}/><span aria-hidden="true">✦</span></span>
          <span className="assistant-fab-label">Ask Opesora</span>
        </button>}
        <footer className="footer"><span>© 2026 Opesora</span><span>Built for student life in India <span className="footer-star">✳</span></span></footer>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        {nav.map(({ label, icon: Icon }) => (
          <button key={label} type="button" className={activeNav === label ? "mobile-nav-item active" : "mobile-nav-item"} aria-current={activeNav === label ? "page" : undefined} onClick={() => setActiveNav(label)}>
            <Icon size={18}/>
            <span>{label === "Group split" ? "Groups" : label === "AI assistant" ? "AI" : label}</span>
          </button>
        ))}
      </nav>

      {showAuth && <AuthPanel initialMode={authRecoveryMode ? "recovery" : "signin"} onClose={() => { setShowAuth(false); setAuthRecoveryMode(false); }} />}
      {statementPreview && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !statementBusy && setStatementPreview(null)}>
        <section className="expense-modal statement-import-modal" role="dialog" aria-modal="true" aria-labelledby="statement-import-title">
          <div className="modal-heading"><div><span className="eyebrow">PRIVATE CSV IMPORT</span><h2 id="statement-import-title">Review statement</h2></div><button type="button" className="icon-button" aria-label="Close import preview" disabled={statementBusy} onClick={() => setStatementPreview(null)}><X size={18}/></button></div>
          <p className="local-note">{statementPreview.filename} · {statementPreview.transactions.length} new debits · {statementPreview.duplicates} duplicates skipped · {statementPreview.skipped} credits or invalid rows skipped.</p>
          <p className="local-note">The file is read in this browser. Only the transactions you confirm are saved to Opesora; credits and balances are not imported.</p>
          {statementError && <p className="workspace-notice" role="alert">{statementError}</p>}
          <div className="statement-preview-list">{statementPreview.transactions.slice(0, 8).map((item, index) => <div className="statement-preview-row" key={item.expenseDate + item.title + item.amount + index}><span>{item.title}<small>{item.category} · {item.expenseDate}</small></span><b>{money(item.amount)}</b></div>)}</div>
          {statementPreview.transactions.length > 8 && <p className="local-note">Showing 8 of {statementPreview.transactions.length} transactions.</p>}
          {!statementPreview.transactions.length && <p className="workspace-notice">All debit transactions in this file already exist in your list.</p>}
          <button type="button" className="primary-button full-button" disabled={statementBusy || !statementPreview.transactions.length} onClick={confirmStatementImport}>{statementBusy ? "Importing…" : `Import ${statementPreview.transactions.length} expenses`}</button>
          <button type="button" className="secondary-button full-button" disabled={statementBusy} onClick={() => { setStatementPreview(null); setStatementError(""); }}>Cancel</button>
        </section>
      </div>}
      {showForm && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeExpenseForm()}><form className="expense-modal" onSubmit={addExpense}><div className="modal-heading"><div><span className="eyebrow">{editingExpenseId ? "UPDATE MONEY MOVE" : "NEW MONEY MOVE"}</span><h2>{editingExpenseId ? "Edit expense" : "Add an expense"}</h2></div><button type="button" className="icon-button" onClick={closeExpenseForm} aria-label="Close"><X size={18}/></button></div><label>What did you spend on?<input autoFocus aria-invalid={Boolean(formErrors.title)} placeholder="e.g. Lunch, bus pass..." value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setFormErrors((old) => ({ ...old, title: "" })); }}/>{formErrors.title && <small className="field-error" role="alert">{formErrors.title}</small>}</label><div className="form-row"><label>Amount (₹)<input type="number" min="0.01" step="0.01" aria-invalid={Boolean(formErrors.amount)} placeholder="0.00" value={form.amount} onChange={(e) => { setForm({ ...form, amount: e.target.value }); setFormErrors((old) => ({ ...old, amount: "" })); }}/>{formErrors.amount && <small className="field-error" role="alert">{formErrors.amount}</small>}</label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Food</option><option>Travel</option><option>Study</option><option>Shopping</option><option>Other</option></select></label></div><button className="primary-button full-button" type="submit">{editingExpenseId ? "Save changes" : "Save expense"} <ArrowUpRight size={16}/></button>{editingExpenseId && <button type="button" className="secondary-button full-button" onClick={closeExpenseForm}>Cancel editing</button>}<p className="local-note">{authUser ? "Saved to your private Opesora account." : "Saved in this browser only. Sign in to enable cloud saving."}</p></form></div>}
      </div>
    </>
  );
}