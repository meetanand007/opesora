import test from "node:test";
import assert from "node:assert/strict";
import { parseExpenseDraftCommand } from "./assistantActions.js";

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
