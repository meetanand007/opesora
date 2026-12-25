import test from "node:test";
import assert from "node:assert/strict";
import { splitEqualAmount, isCurrentMonthExpense, calculateGroupBalances } from "./finance.js";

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


test("calculates net group balances across bills and recorded settlements", () => {
  const rows = [
    { id: "one", total_amount: 900, paid_by: "Aarav" },
    { id: "two", total_amount: 600, paid_by: "Diya" },
  ];
  const shares = [
    { group_expense_id: "one", person_name: "Aarav", share_amount: 300, is_settled: true },
    { group_expense_id: "one", person_name: "Diya", share_amount: 300, is_settled: true },
    { group_expense_id: "one", person_name: "You", share_amount: 300, is_settled: false },
    { group_expense_id: "two", person_name: "Diya", share_amount: 300, is_settled: true },
    { group_expense_id: "two", person_name: "Aarav", share_amount: 300, is_settled: false },
  ];
  const balances = Object.fromEntries(calculateGroupBalances(rows, shares));
  assert.equal(Math.round(balances.Aarav.net * 100), 0);
  assert.equal(Math.round(balances.Diya.net * 100), 30000);
  assert.equal(Math.round(balances.You.net * 100), -30000);
});

test("returns zero net when every participant has settled their share", () => {
  const rows = [{ id: "bill", total_amount: 100, paid_by: "A" }];
  const shares = [
    { group_expense_id: "bill", person_name: "A", share_amount: 50, is_settled: true },
    { group_expense_id: "bill", person_name: "B", share_amount: 50, is_settled: true },
  ];
  const balances = Object.fromEntries(calculateGroupBalances(rows, shares));
  assert.equal(balances.A.net, 0);
  assert.equal(balances.B.net, 0);
});
