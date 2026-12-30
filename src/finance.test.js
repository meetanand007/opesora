import test from "node:test";
import assert from "node:assert/strict";
import { splitEqualAmount, isCurrentMonthExpense, calculateGroupBalances, getMonthlySpendingInsights, getCurrentMonthExpenses, isValidCloudExpenseRecord, isValidLocalExpenseRecord, filterValidLocalExpenseRecords, requiresLocalExpenseRecovery, isValidCloudCategoryBudgetRecord, isValidCloudGroupRecord, isValidCloudGroupExpenseRecord, isValidCloudGroupShareRecord, groupSharesMatchExpenses, localDateKey, parsePositiveBudget, formatExpenseDate } from "./finance.js";

test("splits ₹100 across three people without losing paise", () => {
  const shares = splitEqualAmount(100, ["Aarav", "Diya", "You"], "Aarav");
  assert.deepEqual(shares.map((x) => x.share_amount), [33.34, 33.33, 33.33]);
  assert.equal(Math.round(shares.reduce((sum, x) => sum + x.share_amount, 0) * 100), 10000);
});

test("marks the payer as settled and adds payer if not in participants", () => {
  const shares = splitEqualAmount(90, ["Diya", "You"], "Aarav");
  assert.deepEqual(shares.map((x) => x.person_name), ["Aarav", "Diya", "You"]);
  assert.equal(shares[0].is_settled, true);
  assert.equal(shares[1].is_settled, false);
});

test("removes duplicate and blank participant names", () => {
  const shares = splitEqualAmount(20, ["Aarav", "Diya", "Aarav", " "], "Aarav");
  assert.equal(shares.length, 2);
  assert.equal(Math.round(shares.reduce((sum, x) => sum + x.share_amount, 0) * 100), 2000);
});

test("rejects invalid amounts and fewer than two participants", () => {
  assert.throws(() => splitEqualAmount(0, ["A", "B"], "A"), RangeError);
  assert.throws(() => splitEqualAmount(10, ["A"], "A"), RangeError);
});


test("counts only expenses from the current month in monthly totals", () => {
  const now = new Date(2026, 11, 26);
  assert.equal(isCurrentMonthExpense({ expenseDate: "2026-12-01" }, now), true);
  assert.equal(isCurrentMonthExpense({ expenseDate: "2026-11-30" }, now), false);
  assert.equal(isCurrentMonthExpense({ date: "Today" }, now), true);
  assert.equal(isCurrentMonthExpense({ date: "Yesterday" }, now), true);
  const firstDay = new Date(2027, 0, 1);
  assert.equal(isCurrentMonthExpense({ date: "Yesterday" }, firstDay), false);
});


test("nets group balances across payers and recorded settlements", () => {
  const rows = [
    { id: "bill-1", total_amount: 100, paid_by: "Aarav" },
    { id: "bill-2", total_amount: 60, paid_by: "Diya" },
  ];
  const shares = [
    { group_expense_id: "bill-1", person_name: "Aarav", share_amount: 33.34, is_settled: true },
    { group_expense_id: "bill-1", person_name: "Diya", share_amount: 33.33, is_settled: false },
    { group_expense_id: "bill-1", person_name: "You", share_amount: 33.33, is_settled: false },
    { group_expense_id: "bill-2", person_name: "Diya", share_amount: 30, is_settled: true },
    { group_expense_id: "bill-2", person_name: "Aarav", share_amount: 30, is_settled: false },
  ];
  const balances = calculateGroupBalances(rows, shares);
  assert.deepEqual(balances, [
    { person_name: "Aarav", net_balance: 36.66 },
    { person_name: "Diya", net_balance: -3.33 },
    { person_name: "You", net_balance: -33.33 },
  ]);
  assert.equal(Math.round(balances.reduce((sum, item) => sum + item.net_balance, 0) * 100), 0);
});

test("settled shares clear the debtor and reduce the payer's receivable", () => {
  const rows = [{ id: "bill-1", total_amount: 90, paid_by: "Aarav" }];
  const shares = [
    { group_expense_id: "bill-1", person_name: "Aarav", share_amount: 30, is_settled: true },
    { group_expense_id: "bill-1", person_name: "Diya", share_amount: 30, is_settled: true },
    { group_expense_id: "bill-1", person_name: "You", share_amount: 30, is_settled: false },
  ];
  assert.deepEqual(calculateGroupBalances(rows, shares), [
    { person_name: "Aarav", net_balance: 30 },
    { person_name: "Diya", net_balance: 0 },
    { person_name: "You", net_balance: -30 },
  ]);
});


test("monthly spending insights include only this month and rank categories", async () => {
  const now = new Date(2026, 11, 10);
  const insights = getMonthlySpendingInsights([
    { amount: 120, category: "Food", expenseDate: "2026-12-02" },
    { amount: 80, category: "Travel", expenseDate: "2026-12-03" },
    { amount: 30, category: "Food", expenseDate: "2026-12-09" },
    { amount: 500, category: "Shopping", expenseDate: "2026-11-30" },
  ], now);

  assert.equal(insights.spent, 230);
  assert.equal(insights.transactionCount, 3);
  assert.deepEqual(insights.categories, [
    { category: "Food", amount: 150 },
    { category: "Travel", amount: 80 },
  ]);
  assert.equal(insights.daysElapsed, 10);
  assert.equal(insights.daysInMonth, 31);
  assert.equal(insights.averageDailySpend, 23);
  assert.equal(insights.projectedMonthSpend, 713);
});

test("monthly spending insights handle an empty month without NaN", async () => {
  const { getMonthlySpendingInsights } = await import("./finance.js");
  const insights = getMonthlySpendingInsights([], new Date(2027, 1, 1));
  assert.equal(insights.spent, 0);
  assert.deepEqual(insights.categories, []);
  assert.equal(insights.averageDailySpend, 0);
  assert.equal(insights.projectedMonthSpend, 0);
  assert.equal(insights.daysInMonth, 28);
});


test("assistant personal calculations receive only current-month expenses", () => {
  const now = new Date(2026, 11, 26);
  const current = getCurrentMonthExpenses([
    { amount: 120, category: "Food", expense_date: "2026-12-02" },
    { amount: 500, category: "Shopping", expense_date: "2026-11-30" },
    { amount: 45, category: "Travel", date: "Today" },
  ], now);
  assert.deepEqual(current.map((item) => item.amount), [120, 45]);
});


test("formats local date keys without locale-dependent formatting", () => {
  assert.equal(localDateKey(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(localDateKey(new Date(2026, 11, 26)), "2026-12-26");
});


test("ignores malformed calendar dates in expense month totals", () => {
  const now = new Date(2026, 11, 26);
  assert.equal(isCurrentMonthExpense({ expense_date: "2026-12-99" }, now), false);
  assert.equal(isCurrentMonthExpense({ expense_date: "2026-02-30" }, now), false);
  assert.equal(isCurrentMonthExpense({ expense_date: "2026-13-01" }, now), false);
  assert.equal(isCurrentMonthExpense({ expense_date: "2026-12-01" }, now), true);
});


test("uses only finite positive values for the saved overall budget", () => {
  assert.equal(parsePositiveBudget("8500"), 8500);
  assert.equal(parsePositiveBudget("0.5"), 0.5);
  assert.equal(parsePositiveBudget(""), 12000);
  assert.equal(parsePositiveBudget("not-a-number"), 12000);
  assert.equal(parsePositiveBudget("-500"), 12000);
  assert.equal(parsePositiveBudget("Infinity"), 12000);
  assert.equal(parsePositiveBudget("NaN"), 12000);
  assert.equal(parsePositiveBudget("0", 9000), 9000);
});


test("rejects invalid saved cloud budgets when no fallback is provided", () => {
  assert.equal(Number.isNaN(parsePositiveBudget("invalid", Number.NaN)), true);
  assert.equal(Number.isNaN(parsePositiveBudget("0", Number.NaN)), true);
  assert.equal(parsePositiveBudget("9500", Number.NaN), 9500);
});

 
test("validates local expenses before rendering or allowing edits", () => {
  const valid = { id: 123, title: "Lunch", category: "Food", amount: "125.50", date: "Today" };
  assert.equal(isValidLocalExpenseRecord(valid), true);
  assert.equal(isValidLocalExpenseRecord({ ...valid, id: "legacy-id", date: "2026-12-26" }), true);
  assert.equal(isValidLocalExpenseRecord({ ...valid, expenseDate: "2026-12-25", date: "Today" }), true);
  assert.equal(isValidLocalExpenseRecord({ ...valid, id: undefined }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, id: "" }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, id: 0 }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, id: Number.MAX_SAFE_INTEGER + 1 }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, title: " " }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, category: "" }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, amount: "Infinity" }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, amount: "0" }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, date: "not-a-date" }), false);
  assert.equal(isValidLocalExpenseRecord({ ...valid, date: "2026-02-30" }), false);
  assert.equal(isValidLocalExpenseRecord(null), false);
  assert.equal(isValidLocalExpenseRecord([]), false);
});

test("rejects duplicate local expense identifiers as an ambiguous record set", () => {
  const first = { id: 1, title: "Lunch", category: "Food", amount: 100, date: "Today" };
  const second = { id: 1, title: "Cab", category: "Travel", amount: 80, date: "Yesterday" };
  const unique = { id: 2, title: "Book", category: "Study", amount: 120, date: "2026-12-25" };
  assert.deepEqual(filterValidLocalExpenseRecords([first, second, unique]), [unique]);
  assert.deepEqual(filterValidLocalExpenseRecords([first]), [first]);
  assert.deepEqual(filterValidLocalExpenseRecords(null), []);
});

test("detects local expense data that must be backed up before replacement", () => {
  const valid = { id: 1, title: "Lunch", category: "Food", amount: 100, date: "Today" };
  assert.equal(requiresLocalExpenseRecovery(JSON.stringify([valid])), false);
  assert.equal(requiresLocalExpenseRecovery(JSON.stringify([])), false);
  assert.equal(requiresLocalExpenseRecovery(JSON.stringify([{ ...valid, id: "" }])), true);
  assert.equal(requiresLocalExpenseRecovery(JSON.stringify([valid, { ...valid, title: "Duplicate" }])), true);
  assert.equal(requiresLocalExpenseRecovery("{malformed"), true);
  assert.equal(requiresLocalExpenseRecovery(JSON.stringify({ id: 1 })), true);
  assert.equal(requiresLocalExpenseRecovery(null), false);
});

test("accepts only complete, positive cloud expense records", () => {
  const valid = {
    id: "expense-1",
    amount: "125.50",
    category: "Food",
    note: "Lunch",
    expense_date: "2026-12-26",
  };
  assert.equal(isValidCloudExpenseRecord(valid), true);
  assert.equal(isValidCloudExpenseRecord({ ...valid, amount: "0" }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, amount: "-1" }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, amount: "Infinity" }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, id: "" }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, category: " " }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, note: 123 }), false);
  assert.equal(isValidCloudExpenseRecord({ ...valid, expense_date: "2026-02-30" }), false);
  assert.equal(isValidCloudExpenseRecord(null), false);
  assert.equal(isValidCloudExpenseRecord([]), false);
});


test("accepts only valid cloud category budget records", () => {
  const valid = { category: "Food", monthly_limit: "2500" };
  assert.equal(isValidCloudCategoryBudgetRecord(valid, ["Food", "Travel"]), true);
  assert.equal(isValidCloudCategoryBudgetRecord({ category: "Overall", monthly_limit: 12000 }, ["Food"]), true);
  assert.equal(isValidCloudCategoryBudgetRecord({ ...valid, monthly_limit: "0" }, ["Food"]), false);
  assert.equal(isValidCloudCategoryBudgetRecord({ ...valid, monthly_limit: "-1" }, ["Food"]), false);
  assert.equal(isValidCloudCategoryBudgetRecord({ ...valid, monthly_limit: "Infinity" }, ["Food"]), false);
  assert.equal(isValidCloudCategoryBudgetRecord({ ...valid, category: "Unknown" }, ["Food"]), false);
  assert.equal(isValidCloudCategoryBudgetRecord(null, ["Food"]), false);
});


test("validates cloud group records and bill ownership", () => {
  const group = { id: "group-1", name: "Trip" };
  const bill = { id: "bill-1", group_id: "group-1", title: "Dinner", total_amount: "100", paid_by: "Aarav", expense_date: "2026-12-26" };
  assert.equal(isValidCloudGroupRecord(group), true);
  assert.equal(isValidCloudGroupRecord({ ...group, name: " " }), false);
  assert.equal(isValidCloudGroupExpenseRecord(bill, "group-1"), true);
  assert.equal(isValidCloudGroupExpenseRecord(bill, "group-2"), false);
  assert.equal(isValidCloudGroupExpenseRecord({ ...bill, total_amount: "Infinity" }, "group-1"), false);
  assert.equal(isValidCloudGroupExpenseRecord({ ...bill, expense_date: "2026-02-30" }, "group-1"), false);
});

test("validates cloud split records and reconciles every bill to its shares", () => {
  const rows = [{ id: "bill-1", total_amount: 100, paid_by: "Aarav" }];
  const shares = [
    { id: "share-1", group_expense_id: "bill-1", person_name: "Aarav", share_amount: 50, is_settled: true },
    { id: "share-2", group_expense_id: "bill-1", person_name: "Diya", share_amount: 50, is_settled: false },
  ];
  assert.equal(isValidCloudGroupShareRecord(shares[0], ["bill-1"]), true);
  assert.equal(isValidCloudGroupShareRecord({ ...shares[0], share_amount: "NaN" }, ["bill-1"]), false);
  assert.equal(isValidCloudGroupShareRecord({ ...shares[0], group_expense_id: "other" }, ["bill-1"]), false);
  assert.equal(groupSharesMatchExpenses(rows, shares), true);
  assert.equal(groupSharesMatchExpenses(rows, [shares[0]]), false);
  assert.equal(groupSharesMatchExpenses(rows, [shares[0], { ...shares[1], share_amount: 40 }]), false);
  assert.equal(groupSharesMatchExpenses(rows, [shares[0], { ...shares[1], person_name: "Aarav" }]), false);
});


test("formats expense dates dynamically", () => {
 const now = new Date(2027, 0, 3, 12);
 assert.equal(formatExpenseDate({ expenseDate: "2027-01-03" }, now), "Today");
 assert.equal(formatExpenseDate({ expense_date: "2027-01-02" }, now), "Yesterday");
 assert.equal(formatExpenseDate({ expenseDate: "2026-12-28" }, now), "28 Dec 2026");
 assert.equal(formatExpenseDate({ date: "not-a-date" }, now), "Date unavailable");
});

test("recovers the original date from legacy timestamp IDs instead of freezing relative labels", () => {
  const now = new Date(2027, 0, 3, 12);
  const oldTodayRecord = { id: new Date(2026, 11, 28, 9).getTime(), date: "Today" };
  const oldYesterdayRecord = { id: new Date(2026, 11, 27, 18).getTime(), date: "Yesterday" };
  assert.equal(formatExpenseDate(oldTodayRecord, now), "28 Dec 2026");
  assert.equal(formatExpenseDate(oldYesterdayRecord, now), "27 Dec 2026");
  assert.equal(isCurrentMonthExpense(oldTodayRecord, now), false);
  assert.equal(isCurrentMonthExpense(oldYesterdayRecord, now), false);
  assert.equal(formatExpenseDate({ id: 1, date: "Today" }, now), "Today");
  assert.equal(isCurrentMonthExpense({ id: 1, date: "Today" }, now), true);
});
