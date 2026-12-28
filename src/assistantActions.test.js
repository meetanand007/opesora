import test from "node:test";
import assert from "node:assert/strict";
import { parseExpenseDraftCommand, parseWorkspaceNavigationCommand, parseOverallBudgetDraftCommand, parseExpenseEditDraftCommand, parseExpenseDeleteCommand, parseCategoryBudgetDraftCommand, getExpenseDeleteOutcomeMessage, normalizeExpenseCategory } from "./assistantActions.js";

test("parses explicit expense draft commands", () => {
  assert.deepEqual(parseExpenseDraftCommand("Add expense lunch for ₹150 in food"), {
    title: "lunch",
    amount: "150.00",
    category: "Food",
  });
  assert.deepEqual(parseExpenseDraftCommand("please record expense Metro pass at 42.50 under travel"), {
    title: "Metro pass",
    amount: "42.50",
    category: "Travel",
  });
  assert.deepEqual(parseExpenseDraftCommand("log expense notebook for 80"), {
    title: "notebook",
    amount: "80.00",
    category: "Food",
  });
  assert.deepEqual(parseExpenseDraftCommand("add expense stationery for ₹120 under other"), {
    title: "stationery",
    amount: "120.00",
    category: "Other",
  });
});

test("rejects ambiguous or unsafe expense draft commands", () => {
  for (const value of [
    "",
    "add expense lunch",
    "add expense lunch for 0",
    "add expense lunch for -10",
    "add expense lunch for 12.345",
    "add expense lunch for 10000001",
    "add expense lunch for 20 in crypto",
    "show my spending",
    null,
  ]) {
    assert.equal(parseExpenseDraftCommand(value), null, String(value));
  }
});


test("parses only explicit workspace navigation commands", () => {
  assert.equal(parseWorkspaceNavigationCommand("open transactions"), "Transactions");
  assert.equal(parseWorkspaceNavigationCommand("show my budgets"), "Budgets");
  assert.equal(parseWorkspaceNavigationCommand("go to group split"), "Group split");
  assert.equal(parseWorkspaceNavigationCommand("please open dashboard"), "Overview");
  assert.equal(parseWorkspaceNavigationCommand("delete all my expenses"), null);
  assert.equal(parseWorkspaceNavigationCommand("change my budget"), null);
  assert.equal(parseWorkspaceNavigationCommand(null), null);
});


test("parses only valid explicit overall budget draft commands", () => {
  assert.equal(parseOverallBudgetDraftCommand("set monthly budget to ₹12000"), "12000.00");
  assert.equal(parseOverallBudgetDraftCommand("change my overall monthly budget to 9500.50"), "9500.50");
  assert.equal(parseOverallBudgetDraftCommand("update monthly budget to 0"), null);
  assert.equal(parseOverallBudgetDraftCommand("set monthly budget to -100"), null);
  assert.equal(parseOverallBudgetDraftCommand("set monthly budget to 10000001"), null);
  assert.equal(parseOverallBudgetDraftCommand("set food budget to 1000"), null);
  assert.equal(parseOverallBudgetDraftCommand("what is my monthly budget"), null);
});


test("parses exact-title expense edit drafts", () => {
  assert.deepEqual(parseExpenseEditDraftCommand('edit expense "Lunch at campus" to ₹150'), {
    title: "Lunch at campus",
    amount: "150.00",
  });
  assert.deepEqual(parseExpenseEditDraftCommand("update expense Metro recharge to 275.50"), {
    title: "Metro recharge",
    amount: "275.50",
  });
  assert.equal(parseExpenseEditDraftCommand("edit expense lunch to 0"), null);
  assert.equal(parseExpenseEditDraftCommand("edit expense lunch to -20"), null);
  assert.equal(parseExpenseEditDraftCommand("edit all expenses to 100"), null);
});

test("parses explicit expense deletion requests only", () => {
  assert.deepEqual(parseExpenseDeleteCommand('delete expense "Lunch at campus"'), {
    title: "Lunch at campus",
  });
  assert.equal(parseExpenseDeleteCommand("delete all expenses"), null);
  assert.equal(parseExpenseDeleteCommand("remove my account"), null);
  assert.equal(parseExpenseDeleteCommand(null), null);
});


test("parses bounded category budget draft commands", () => {
  assert.deepEqual(parseCategoryBudgetDraftCommand("set food budget to ₹2500"), {
    category: "Food",
    amount: "2500.00",
  });
  assert.deepEqual(parseCategoryBudgetDraftCommand("update my travel budget to 1800.50"), {
    category: "Travel",
    amount: "1800.50",
  });
  assert.deepEqual(parseCategoryBudgetDraftCommand("set other budget to ₹900"), { category: "Other", amount: "900.00" });
  assert.equal(parseCategoryBudgetDraftCommand("set crypto budget to 1000"), null);
  assert.equal(parseCategoryBudgetDraftCommand("set food budget to 0"), null);
  assert.equal(parseCategoryBudgetDraftCommand("set food budget to -10"), null);
  assert.equal(parseCategoryBudgetDraftCommand("change my overall monthly budget to 12000"), null);
});

test("describes deletion outcomes without confusing save failures with missing expenses", () => {
  assert.match(getExpenseDeleteOutcomeMessage("Lunch", "deleted"), /deleted after your confirmation/);
  assert.match(getExpenseDeleteOutcomeMessage("Lunch", "cancelled"), /unchanged/);
  assert.match(getExpenseDeleteOutcomeMessage("Lunch", "not-found"), /couldn't find exactly one/);
  assert.match(getExpenseDeleteOutcomeMessage("Lunch", "failed"), /couldn't verify deletion/);
});

test("normalizes every supported AI expense category, including Other", () => {
  assert.equal(normalizeExpenseCategory("Food"), "Food");
  assert.equal(normalizeExpenseCategory("travel"), "Travel");
  assert.equal(normalizeExpenseCategory(" OTHER "), "Other");
  assert.equal(normalizeExpenseCategory("crypto"), null);
  assert.equal(normalizeExpenseCategory(null), null);
});
