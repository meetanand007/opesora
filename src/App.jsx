import { useEffect, useMemo, useState } from "react";
import AuthPanel from "./AuthPanel";
import ChatAssistant from "./ChatAssistant";
import { supabase } from "./supabaseClient";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleHelp,
  CreditCard, LayoutDashboard, Plus, Search, Settings2, Sparkles,
  Target, Users, Wallet, X, PiggyBank, TrendingUp, Bot
} from "lucide-react";

const initialExpenses = [
  { id: 1, title: "Lunch at campus", category: "Food", amount: 120, date: "Today", icon: "🍱" },
  { id: 2, title: "Metro recharge", category: "Travel", amount: 250, date: "Today", icon: "🚇" },
  { id: 3, title: "Notebook", category: "Study", amount: 85, date: "Yesterday", icon: "📚" },
  { id: 4, title: "Coffee with friends", category: "Food", amount: 95, date: "Yesterday", icon: "☕" },
];

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(value);

function readExpenses() {
  try {
    const saved = localStorage.getItem("opesora-expenses");
    return saved ? JSON.parse(saved) : initialExpenses;
  } catch {
    return initialExpenses;
  }
}

export default function App() {
  const [expenses, setExpenses] = useState(readExpenses);
  const [budget, setBudget] = useState(() => Number(localStorage.getItem("opesora-budget")) || 12000);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", category: "Food", amount: "" });
  const [activeNav, setActiveNav] = useState("Overview");
  const [query, setQuery] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [cloudStatus, setCloudStatus] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setAuthUser(data.session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      if (!nextUser) {
        setExpenses(readExpenses());
        setBudget(Number(localStorage.getItem("opesora-budget")) || 12000);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authUser || !supabase) return;
    let cancelled = false;
    async function loadCloudData() {
      setCloudStatus("SYNCING");
      const monthStart = new Date().toLocaleDateString("en-CA").slice(0, 7) + "-01";
      const { data, error } = await supabase.from("expenses")
        .select("id, amount, category, note, expense_date")
        .eq("user_id", authUser.id)
        .gte("expense_date", monthStart)
        .order("expense_date", { ascending: false });
      if (cancelled) return;
      if (error) {
        setCloudStatus("SYNC ISSUE");
        return;
      }
      const today = new Date().toLocaleDateString("en-CA");
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = yesterdayDate.toLocaleDateString("en-CA");
      setExpenses((data || []).map((row) => ({
        id: row.id,
        title: row.note || row.category,
        category: row.category,
        amount: Number(row.amount),
        date: row.expense_date === today ? "Today" : row.expense_date === yesterday ? "Yesterday" : row.expense_date,
        icon: row.category === "Food" ? "🍜" : row.category === "Travel" ? "🚌" : row.category === "Study" ? "📖" : "🛍️"
      })));
      const { data: budgetRow } = await supabase.from("budgets")
        .select("monthly_limit")
        .eq("user_id", authUser.id)
        .eq("category", "Overall")
        .eq("month_start", monthStart)
        .maybeSingle();
      if (!cancelled && budgetRow) setBudget(Number(budgetRow.monthly_limit));
      if (!cancelled) setCloudStatus("CLOUD SYNC");
    }
    loadCloudData();
    return () => { cancelled = true; };
  }, [authUser]);

  useEffect(() => {
    if (!authUser) localStorage.setItem("opesora-expenses", JSON.stringify(expenses));
  }, [expenses, authUser]);
  useEffect(() => {
    if (!authUser) localStorage.setItem("opesora-budget", String(budget));
  }, [budget, authUser]);

  const spent = useMemo(() => expenses.reduce((sum, item) => sum + Number(item.amount), 0), [expenses]);
  const safeToday = Math.max(0, Math.floor((budget - spent) / 30));
  const filtered = expenses.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()));

  async function addExpense(event) {
    event.preventDefault();
    if (!form.title.trim() || !Number(form.amount) || Number(form.amount) <= 0) return;
    const expense = { ...form, amount: Number(form.amount), date: "Today", icon: form.category === "Food" ? "🍜" : form.category === "Travel" ? "🚌" : form.category === "Study" ? "📖" : "🛍️" };
    if (authUser && supabase) {
      const { data, error } = await supabase.from("expenses").insert({
        user_id: authUser.id,
        amount: expense.amount,
        category: expense.category,
        note: expense.title,
        payment_method: "other",
        expense_date: new Date().toLocaleDateString("en-CA")
      }).select("id").single();
      if (error) {
        setCloudStatus("SAVE FAILED");
        return;
      }
      setExpenses((items) => [{ ...expense, id: data.id }, ...items]);
      setCloudStatus("CLOUD SYNC");
    } else {
      setExpenses((items) => [{ ...expense, id: Date.now() }, ...items]);
    }
    setForm({ title: "", category: "Food", amount: "" });
    setShowForm(false);
  }

  async function saveBudget() {
    if (!authUser || !supabase) return;
    const monthStart = new Date().toLocaleDateString("en-CA").slice(0, 7) + "-01";
    const { data: existing, error: readError } = await supabase.from("budgets")
      .select("id").eq("user_id", authUser.id).eq("category", "Overall")
      .eq("month_start", monthStart).maybeSingle();
    if (readError) { setCloudStatus("SAVE FAILED"); return; }
    const result = existing
      ? await supabase.from("budgets").update({ monthly_limit: budget }).eq("id", existing.id)
      : await supabase.from("budgets").insert({ user_id: authUser.id, category: "Overall", monthly_limit: budget, month_start: monthStart });
    setCloudStatus(result.error ? "SAVE FAILED" : "CLOUD SYNC");
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setCloudStatus("");
  }

  const nav = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Transactions", icon: CreditCard },
    { label: "Budgets", icon: Target },
    { label: "Group split", icon: Users },
    { label: "AI assistant", icon: Sparkles },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActiveNav("Overview")}><span className="brand-mark">o</span><span>opesora<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">YOUR MONEY SPACE</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} className={activeNav === label ? "nav-item active" : "nav-item"} onClick={() => setActiveNav(label)}><Icon size={18}/>{label}</button>)}</nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><span>Small steps make a big difference.</span></div><button className="profile"><div className="avatar">S</div><span><b>Student account</b><small>Demo workspace</small></span><Settings2 size={17}/></button></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="mobile-brand"><span className="brand-mark">o</span> opesora<span className="brand-dot">.</span></div><div className="breadcrumb">Your workspace <span>/</span> <b>{activeNav}</b></div><div className="top-actions"><span className="demo-pill"><i/> {authUser ? (cloudStatus || "CLOUD SYNC") : "DEMO MODE"}</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><button className="account-chip" onClick={() => authUser ? signOut() : setShowAuth(true)}>{authUser ? "Sign out" : "Sign in"}</button></div></header>

        {activeNav === "AI assistant" ? <ChatAssistant expenses={expenses} budget={budget} supabase={supabase} /> : activeNav === "Overview" || activeNav === "Transactions" ? <>
          <section className="welcome-row"><div><div className="eyebrow">THURSDAY, YOUR MONEY CHECK-IN</div><h1>{activeNav === "Overview" ? "A little more clarity." : "Your transactions."}</h1><p>{activeNav === "Overview" ? "Your money has a plan. Let's keep it that way." : "Every small expense adds up. Keep an eye on the details."}</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17}/> Add expense</button></section>
{activeNav === "Transactions" ? <>
          <section className="transactions-overview">
            <div className="transactions-intro">
              <div><span className="eyebrow">YOUR MONEY, IN MOTION</span><h2>Every rupee, accounted for.</h2><p>A clear timeline of where your money goes.</p></div>
              <div className="transaction-total"><span>TOTAL RECORDED</span><strong>{money(spent)}</strong><small>{expenses.length} transactions</small></div>
            </div>
            <div className="transaction-summary">
              <article><span>Recorded expenses</span><strong>{expenses.length}</strong><small>All activity in this view</small></article>
              <article><span>Average transaction</span><strong>{money(expenses.length ? spent / expenses.length : 0)}</strong><small>Per recorded expense</small></article>
              <article><span>Largest expense</span><strong>{money(expenses.length ? Math.max(...expenses.map((item) => Number(item.amount))) : 0)}</strong><small>Highest single amount</small></article>
            </div>
          </section>
          <section className="panel all-transactions-panel">
            <div className="panel-heading"><div><h2>All transactions</h2><p>Your recorded money moves, newest first</p></div><span className="transaction-count">{filtered.length} shown</span></div>
            <div className="search-box"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expenses"/></div>
            <div className="transaction-list full-transaction-list">{filtered.length ? filtered.map((item) => <div className="transaction" key={item.id}><div className="transaction-emoji">{item.icon}</div><div className="transaction-info"><b>{item.title}</b><span>{item.category} · {item.date}</span></div><strong>-{money(item.amount)}</strong></div>) : <div className="empty-state">No matching expenses yet.</div>}</div>
          </section>
        </> : <>          <section className="hero-card"><div className="hero-copy"><div className="hero-label"><Wallet size={15}/> SAFE TO SPEND TODAY</div><div className="hero-amount">{money(safeToday)}</div><p>A simple daily guide based on your remaining monthly budget.</p><div className="hero-foot"><span><span className="pulse-dot"/> You're in control</span><span>Monthly plan <b>{money(budget)}</b></span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="coin coin-back">₹</div><div className="coin coin-front">₹</div><div className="art-spark">✳</div></div></section>

          <section className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Total spent</span><span className="stat-icon peach"><ArrowUpRight size={17}/></span></div><strong>{money(spent)}</strong><small>Across {expenses.length} recorded expenses</small></article><article className="stat-card"><div className="stat-top"><span>Budget remaining</span><span className="stat-icon mint"><PiggyBank size={17}/></span></div><strong>{money(Math.max(0, budget - spent))}</strong><small>Of {money(budget)} monthly budget</small></article><article className="stat-card"><div className="stat-top"><span>Budget used</span><span className="stat-icon lilac"><TrendingUp size={17}/></span></div><strong>{budget ? Math.min(100, Math.round(spent / budget * 100)) : 0}%</strong><div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(100, spent / budget * 100)}%` }}/></div></article></section>

          <section className="content-grid"><article className="panel transactions-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest money moves</p></div><button className="text-button" onClick={() => setActiveNav("Transactions")}>View all <ArrowUpRight size={14}/></button></div><div className="search-box"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expenses"/></div><div className="transaction-list">{filtered.length ? filtered.slice(0, 5).map((item) => <div className="transaction" key={item.id}><div className="transaction-emoji">{item.icon}</div><div className="transaction-info"><b>{item.title}</b><span>{item.category} · {item.date}</span></div><strong>-{money(item.amount)}</strong></div>) : <div className="empty-state">No matching expenses yet.</div>}</div></article>
          <article className="panel budget-panel"><div className="panel-heading"><div><h2>Monthly budget</h2><p>A plan, not a restriction</p></div><span className="budget-symbol"><Target size={18}/></span></div><div className="budget-number">{money(budget)}</div><div className="budget-caption">Your monthly spending limit</div><div className="budget-bar"><div style={{ width: `${Math.min(100, spent / budget * 100)}%` }}/></div><div className="budget-legend"><span><i className="legend-spent"/> Spent <b>{money(spent)}</b></span><span><i className="legend-left"/> Left <b>{money(Math.max(0, budget-spent))}</b></span></div><label className="budget-edit">Adjust budget<input type="number" min="1" value={budget} onChange={(e) => setBudget(Math.max(1, Number(e.target.value)))} onBlur={saveBudget}/></label></article></section>
        </>}</> : <section className="welcome-row secondary-page"><div><div className="eyebrow">O P E S O R A</div><h1>{activeNav}</h1><p>{activeNav === "Budgets" ? "Set a monthly limit and track your spending from the overview." : "Keep shared costs organised without moving money."}</p><div className="coming-note"><Sparkles size={18}/><span>{activeNav === "Group split" ? "Group split calculations are planned next. No payments are transferred." : "Budget controls are available on the Overview screen."}</span></div><button className="secondary-button" onClick={() => setActiveNav("Overview")}>Back to overview <ArrowDownLeft size={16}/></button></div></section>}

        {activeNav === "Overview" && <button
          type="button"
          onClick={() => setActiveNav("AI assistant")}
          aria-label="Open Opesora AI assistant"
          title="Chat with Opesora"
          style={{
            position: "fixed", right: "28px", bottom: "28px", zIndex: 10,
            display: "flex", alignItems: "center", gap: "10px",
            padding: "10px 16px 10px 10px", borderRadius: "999px",
            border: "1px solid #806b3f",
            background: "linear-gradient(135deg, #e6ca86, #c9a85d)",
            color: "#211d12", boxShadow: "0 8px 28px #0008",
            fontSize: "12px", fontWeight: 800, letterSpacing: ".1px",
            cursor: "pointer"
          }}
        >
          <span style={{
            position: "relative", width: "35px", height: "35px",
            display: "grid", placeItems: "center", borderRadius: "50%",
            background: "#27251d", color: "#f2d99d"
          }}>
            <Bot size={19}/>
            <span aria-hidden="true" style={{
              position: "absolute", right: "-2px", top: "-4px",
              color: "#fff4ce", fontSize: "13px"
            }}>✦</span>
          </span>
          Ask Opesora
        </button>}
        <footer className="footer"><span>© 2026 Opesora</span><span>Built for student life in India <span className="footer-star">✳</span></span></footer>
      </main>

      {showAuth && <AuthPanel onClose={() => setShowAuth(false)} />}
      {showForm && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowForm(false)}><form className="expense-modal" onSubmit={addExpense}><div className="modal-heading"><div><span className="eyebrow">NEW MONEY MOVE</span><h2>Add an expense</h2></div><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Close"><X size={18}/></button></div><label>What did you spend on?<input autoFocus placeholder="e.g. Lunch, bus pass..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/></label><div className="form-row"><label>Amount (₹)<input type="number" min="1" placeholder="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}/></label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Food</option><option>Travel</option><option>Study</option><option>Shopping</option></select></label></div><button className="primary-button full-button" type="submit">Save expense <ArrowUpRight size={16}/></button><p className="local-note">{authUser ? "Saved to your private Opesora account." : "Saved in this browser only. Sign in to enable cloud saving."}</p></form></div>}
    </div>
  );
}