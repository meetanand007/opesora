import test from "node:test";
import assert from "node:assert/strict";
import { splitEqualAmount } from "./finance.js";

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
