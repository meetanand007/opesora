import test from "node:test";
import assert from "node:assert/strict";
import { getPasswordPolicyError } from "./passwordPolicy.js";

test("requires at least eight characters", () => {
  assert.match(getPasswordPolicyError("Aa1!abc"), /at least 8 characters/);
});

test("requires lowercase, uppercase, a number and a symbol", () => {
  assert.match(getPasswordPolicyError("PASSWORD1!"), /lowercase/);
  assert.match(getPasswordPolicyError("password1!"), /uppercase/);
  assert.match(getPasswordPolicyError("Password!"), /number/);
  assert.match(getPasswordPolicyError("Password1"), /symbol/);
});

test("accepts a password meeting the policy", () => {
  assert.equal(getPasswordPolicyError("Opesora2026!"), null);
});
