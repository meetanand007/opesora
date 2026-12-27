import test from "node:test";
import assert from "node:assert/strict";
import { extractChatDelta } from "./assistantStream.js";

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
