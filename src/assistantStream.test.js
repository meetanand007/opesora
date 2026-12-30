import test from "node:test";
import assert from "node:assert/strict";
import { extractChatDelta, filterCloudHistory, mergeToolCallDelta, finalizeToolCalls, shouldUseCloudServices } from "./assistantStream.js";

test("extracts streamed assistant text", () => {
  assert.equal(extractChatDelta({ choices: [{ delta: { content: "Hello" } }] }), "Hello");
});

test("ignores non-text stream chunks", () => {
  assert.equal(extractChatDelta({ choices: [{ delta: { role: "assistant" } }] }), "");
  assert.equal(extractChatDelta(null), "");
});

test("surfaces gateway stream errors", () => {
  assert.throws(() => extractChatDelta({ error: "rate limited" }), /rate limited/);
});

test("cloud history excludes local personal calculations and action drafts", () => {
  const history = filterCloudHistory([
    { role: "user", text: "How much did I spend?", kind: "personal" },
    { role: "assistant", text: "You spent ₹4,200.", kind: "personal" },
    { role: "assistant", text: "I prepared an expense for ₹150.", kind: "action-draft" },
    { role: "assistant", text: "UPI collect requests are payment approvals.", kind: "knowledge" },
    { role: "assistant", text: "Welcome." }
  ]);
  assert.deepEqual(history, [
    { role: "assistant", content: "UPI collect requests are payment approvals." },
    { role: "assistant", content: "Welcome." }
  ]);
});

test("reassembles streamed tool-call arguments into a validated action", () => {
  const deltas = [];
  mergeToolCallDelta(deltas, { index: 0, id: "call_1", type: "function", function: { name: "prepare_expense", arguments: '{"title":"Lunch",' } });
  mergeToolCallDelta(deltas, { index: 0, function: { arguments: '"amount":120,"category":"Food"}' } });
  assert.deepEqual(finalizeToolCalls(deltas), [
    { id: "call_1", name: "prepare_expense", arguments: { title: "Lunch", amount: 120, category: "Food" } }
  ]);
});

test("ignores malformed streamed tool-call JSON", () => {
  const deltas = [];
  mergeToolCallDelta(deltas, { index: 0, function: { name: "prepare_expense", arguments: "{broken" } });
  assert.deepEqual(finalizeToolCalls(deltas), []);
});

test("cloud history excludes private local-model calculations", () => {
  const history = filterCloudHistory([
    { role: "user", text: "How much did I spend?", kind: "personal" },
    { role: "assistant", text: "You spent ₹4,200.", kind: "personal" },
    { role: "assistant", text: "Based on your private budget, you have ₹800 left.", kind: "personal" },
    { role: "assistant", text: "UPI collect requests require careful verification.", kind: "knowledge" },
    { role: "assistant", text: "A general answer.", kind: "generated" }
  ]);
  assert.deepEqual(history, [
    { role: "assistant", content: "UPI collect requests require careful verification." },
    { role: "assistant", content: "A general answer." }
  ]);
});

test("a ready on-device model keeps retrieval and answer generation off cloud services", () => {
  const supabase = { functions: { invoke() {} } };
  assert.equal(shouldUseCloudServices({ supabase, localModelReady: true }), false);
  assert.equal(shouldUseCloudServices({ supabase, localModelReady: false }), true);
  assert.equal(shouldUseCloudServices({ supabase: null, localModelReady: false }), false);
});
