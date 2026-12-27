import test from "node:test";
import assert from "node:assert/strict";
import { searchLocalKnowledge, localKnowledgeAnswer } from "./localKnowledge.js";

test("finds UPI safety guidance without a network connection", () => {
  const result = searchLocalKnowledge("Is it safe to share my UPI PIN?", 2);
  assert.equal(result[0].title, "UPI payment safety");
  assert.match(result[0].excerpt, /Never share a UPI PIN/);
  assert.match(result[0].url, /^https:\/\//);
});

test("finds student budgeting and savings guidance", () => {
  assert.equal(searchLocalKnowledge("how do I make a budget as a student?")[0].title, "Budgeting basics for students");
  assert.equal(searchLocalKnowledge("how can I start saving?")[0].title, "Saving and emergency funds");
});

test("does not invent an answer for unsupported questions", () => {
  const result = localKnowledgeAnswer("Who won a cricket match yesterday?");
  assert.equal(result.sources.length, 0);
  assert.match(result.text, /don't have a reliable offline answer/);
});

test("returns official source attribution", () => {
  const result = localKnowledgeAnswer("What is a UPI collect request?");
  assert.equal(result.sources[0].source, "National Payments Corporation of India — UPI FAQs");
  assert.match(result.text, /not personalised financial advice/);
  assert.match(result.text, /\\n\\n/);
  assert.doesNotMatch(result.text, /\\\\n/);
});
