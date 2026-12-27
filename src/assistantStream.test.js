import test from "node:test";
import assert from "node:assert/strict";
import { extractChatDelta, filterCloudHistory } from "./assistantStream.js";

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
    { role: "user", text: "How much did I spend?" },
    { role: "assistant", text: "You spent ₹4,200.", kind: "personal" },
    { role: "assistant", text: "I prepared an expense for ₹150.", kind: "action-draft" },
    { role: "assistant", text: "UPI collect requests are payment approvals.", kind: "knowledge" },
    { role: "assistant", text: "Welcome." }
  ]);
  assert.deepEqual(history, [
    { role: "user", content: "How much did I spend?" },
    { role: "assistant", content: "UPI collect requests are payment approvals." },
    { role: "assistant", content: "Welcome." }
  ]);
});
