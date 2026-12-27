import test from "node:test";
import assert from "node:assert/strict";
import { parseExpenseDraftCommand, parseWorkspaceNavigationCommand, parseOverallBudgetDraftCommand } from "./assistantActions.js";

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
