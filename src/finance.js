export function splitEqualAmount(amount, people, payer) {
  const members = [...new Set((people || []).map((name) => String(name).trim()).filter(Boolean))];
  const total = Number(amount);
  if (!Number.isFinite(total) || total <= 0) throw new RangeError("Amount must be greater than zero.");
  if (members.length < 2) throw new RangeError("At least two people are required.");
  const payerName = String(payer || "").trim() || members[0];
  const participants = members.includes(payerName) ? members : [payerName, ...members];
  const totalPaise = Math.round(total * 100);
  const basePaise = Math.floor(totalPaise / participants.length);
  const extraPaise = totalPaise % participants.length;
  return participants.map((person_name, index) => ({
    person_name,
    share_amount: (basePaise + (index < extraPaise ? 1 : 0)) / 100,
    is_settled: person_name === payerName,
  }));
}


export function parsePositiveBudget(value, fallback = 12000) {
  const budget = Number(value);
  return Number.isFinite(budget) && budget > 0 ? budget : fallback;
}


function resolveExpenseDateKey(expense, now = new Date()) {
  let value = expense?.expenseDate ?? expense?.expense_date ?? expense?.date;
  if (value === "Today" || value === "Yesterday") {
    // Older local records stored relative labels only. Their numeric IDs were created with Date.now(),
    // so recover the original calendar date instead of letting "Today" remain frozen forever.
    const legacyTimestamp = Number(expense?.id);
    if (Number.isSafeInteger(legacyTimestamp) && legacyTimestamp >= 1_000_000_000_000 && legacyTimestamp <= 8_640_000_000_000_000) {
      const createdAt = new Date(legacyTimestamp);
      if (!Number.isNaN(createdAt.getTime())) return localDateKey(createdAt);
    }
    if (value === "Today") return localDateKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    return localDateKey(yesterday);
  }
  return isValidDateKey(value) ? value : null;
}

export function formatExpenseDate(expense, now = new Date()) {
  const value = resolveExpenseDateKey(expense, now);
  if (!value) return "Date unavailable";
  const [year, month, day] = value.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const difference = Math.round((today - target) / 86400000);
  if (difference === 0) return "Today";
  if (difference === 1) return "Yesterday";
  return target.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: year === now.getFullYear() ? undefined : "numeric" });
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isValidCloudCategoryBudgetRecord(row, allowedCategories = []) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const limit = Number(row.monthly_limit);
  return (row.category === "Overall" || (typeof row.category === "string" && allowedCategories.includes(row.category))) &&
    Number.isFinite(limit) && limit > 0;
}

export function isValidCloudGroupRecord(row) {
  return !!row && typeof row === "object" && !Array.isArray(row) &&
    typeof row.id === "string" && row.id.trim().length > 0 &&
    typeof row.name === "string" && row.name.trim().length > 0;
}

export function isValidCloudGroupExpenseRecord(row, expectedGroupId) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const amount = Number(row.total_amount);
  return typeof row.id === "string" && row.id.trim().length > 0 &&
    typeof row.group_id === "string" && row.group_id === expectedGroupId &&
    typeof row.title === "string" && row.title.trim().length > 0 &&
    Number.isFinite(amount) && amount > 0 &&
    typeof row.paid_by === "string" && row.paid_by.trim().length > 0 &&
    isValidDateKey(row.expense_date);
}

export function isValidCloudGroupShareRecord(row, expenseIds = []) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const amount = Number(row.share_amount);
  return typeof row.id === "string" && row.id.trim().length > 0 &&
    typeof row.group_expense_id === "string" && expenseIds.includes(row.group_expense_id) &&
    typeof row.person_name === "string" && row.person_name.trim().length > 0 &&
    Number.isFinite(amount) && amount >= 0 &&
    typeof row.is_settled === "boolean";
}

export function groupSharesMatchExpenses(rows = [], shares = []) {
  if (!Array.isArray(rows) || !Array.isArray(shares)) return false;
  return rows.every((row) => {
    const related = shares.filter((share) => share.group_expense_id === row.id);
    if (related.length < 2) return false;
    const people = related.map((share) => share.person_name.trim().toLowerCase());
    if (new Set(people).size !== people.length) return false;
    const shareTotal = related.reduce((sum, share) => sum + Math.round(Number(share.share_amount) * 100), 0);
    return shareTotal === Math.round(Number(row.total_amount) * 100) &&
      related.some((share) => share.person_name.trim() === row.paid_by.trim());
  });
}

export function isValidCloudExpenseRecord(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const amount = Number(row.amount);
  return typeof row.id === "string" && row.id.trim().length > 0 &&
    Number.isFinite(amount) && amount > 0 &&
    typeof row.category === "string" && row.category.trim().length > 0 &&
    (row.note == null || typeof row.note === "string") &&
    isValidDateKey(row.expense_date);
}

export function isValidLocalExpenseRecord(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const amount = Number(row.amount);
  const hasValidId =
    (typeof row.id === "string" && row.id.trim().length > 0) ||
    (typeof row.id === "number" && Number.isSafeInteger(row.id) && row.id > 0);
  const expenseDate = row.expenseDate ?? row.expense_date ?? row.date;
  const hasValidDate = expenseDate === "Today" || expenseDate === "Yesterday" || isValidDateKey(expenseDate);
  return hasValidId &&
    typeof row.title === "string" && row.title.trim().length > 0 &&
    typeof row.category === "string" && row.category.trim().length > 0 &&
    Number.isFinite(amount) && amount > 0 &&
    hasValidDate;
}

export function filterValidLocalExpenseRecords(rows) {
  if (!Array.isArray(rows)) return [];
  const validRows = rows.filter(isValidLocalExpenseRecord);
  const idCounts = new Map();
  for (const row of validRows) idCounts.set(row.id, (idCounts.get(row.id) || 0) + 1);
  return validRows.filter((row) => idCounts.get(row.id) === 1);
}

export function requiresLocalExpenseRecovery(savedValue) {
  if (typeof savedValue !== "string" || !savedValue) return false;
  try {
    const parsed = JSON.parse(savedValue);
    return !Array.isArray(parsed) || filterValidLocalExpenseRecords(parsed).length !== parsed.length;
  } catch {
    return true;
  }
}

export function isCurrentMonthExpense(expense, now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const today = localDateKey(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDateKey(yesterdayDate);
  let expenseDate = expense?.expenseDate || expense?.expense_date || expense?.date;
  if (expenseDate === "Today") expenseDate = today;
  if (expenseDate === "Yesterday") expenseDate = yesterday;
  if (!isValidDateKey(expenseDate)) return false;
  return expenseDate.slice(0, 7) === `${year}-${month}`;
}


export function calculateGroupBalances(rows = [], shares = []) {
  const balances = new Map();
  const toPaise = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
  };
  const add = (person, amount) => {
    if (!person) return;
    balances.set(person, (balances.get(person) || 0) + amount);
  };

  for (const row of rows) {
    const payer = String(row.paid_by || "").trim();
    if (!payer) continue;
    add(payer, toPaise(row.total_amount));

    for (const share of shares) {
      if (share.group_expense_id !== row.id) continue;
      const person = String(share.person_name || "").trim();
      if (!person) continue;
      const amount = toPaise(share.share_amount);
      add(person, -amount);

      if (person !== payer && share.is_settled) {
        add(person, amount);
        add(payer, -amount);
      }
    }
  }

  return [...balances.entries()]
    .map(([person_name, paise]) => ({
      person_name,
      net_balance: paise / 100,
    }))
    .sort((a, b) => a.person_name.localeCompare(b.person_name));
}


export function getCurrentMonthExpenses(expenses = [], now = new Date()) {
  return (expenses || []).filter((item) => isCurrentMonthExpense(item, now));
}

export function getMonthlySpendingInsights(expenses = [], now = new Date()) {
  const currentMonthExpenses = getCurrentMonthExpenses(expenses, now);
  const spent = currentMonthExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const categoryTotals = currentMonthExpenses.reduce((totals, item) => {
    const category = String(item.category || "Other");
    totals[category] = (totals[category] || 0) + Number(item.amount || 0);
    return totals;
  }, {});
  const categories = Object.entries(categoryTotals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
  const daysElapsed = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const averageDailySpend = spent / Math.max(1, daysElapsed);

  return {
    spent,
    transactionCount: currentMonthExpenses.length,
    categories,
    daysElapsed,
    daysInMonth,
    averageDailySpend,
    projectedMonthSpend: averageDailySpend * daysInMonth,
  };
}
