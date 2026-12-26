import test from "node:test";
import assert from "node:assert/strict";
import { safeExternalUrl } from "./safeExternalUrl.js";

test("allows valid HTTP and HTTPS source links", () => {
  assert.equal(safeExternalUrl("https://www.rbi.org.in/path"), "https://www.rbi.org.in/path");
  assert.equal(safeExternalUrl("http://example.com"), "http://example.com/");
});

test("rejects script, data, and other non-web protocols", () => {
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(safeExternalUrl("file:///etc/passwd"), null);
});

test("rejects malformed, empty, and non-string values", () => {
  assert.equal(safeExternalUrl(""), null);
  assert.equal(safeExternalUrl("   "), null);
  assert.equal(safeExternalUrl("not a url"), null);
  assert.equal(safeExternalUrl(null), null);
  assert.equal(safeExternalUrl({ href: "https://example.com" }), null);
});
