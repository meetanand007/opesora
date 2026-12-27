import test from "node:test";
import assert from "node:assert/strict";
import { buildKnowledgeFallback } from "./assistantResponses.js";

test("returns a grounded answer with source attribution", () => {
  const answer = buildKnowledgeFallback([{ excerpt: "Never share your UPI PIN with anyone.", source: "NPCI" }]);
  assert.match(answer, /Never share your UPI PIN/);
  assert.match(answer, /NPCI/);
  assert.match(answer, /not personalised financial advice/);
});

test("limits long retrieved passages without cutting a word", () => {
  const passage = "verified guidance ".repeat(100);
  const answer = buildKnowledgeFallback([{ excerpt: passage, source: "RBI" }]);
  assert.ok(answer.length < 800);
  assert.match(answer, /…/);
  assert.doesNotMatch(answer, /guidanc…/);
});

test("explains when retrieval returns no usable source", () => {
  assert.match(buildKnowledgeFallback([]), /couldn't find a close match/i);
  assert.match(buildKnowledgeFallback([{ excerpt: " ", source: "RBI" }]), /couldn't find a close match/i);
});
