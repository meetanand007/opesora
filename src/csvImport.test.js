import test from "node:test";
import assert from "node:assert/strict";
import { parseBankStatementCsv, removeExistingStatementDuplicates } from "./csvImport.js";

test("imports only debit rows from a typical Indian bank CSV", () => {
  const csv = [
    "Date,Narration,Debit,Credit,Balance",
    "01/12/2026,UPI-SWIGGY,230.50,,5000",
    "02/12/2026,UPI-METRO,50,,4950",
    "03/12/2026,SALARY,,10000,14950",
    "04/12/2026,UPI-BOOKSTORE,450,,14500",
  ].join("\n");

  const result = parseBankStatementCsv(csv);
  assert.equal(result.transactions.length, 3);
  assert.equal(result.skipped, 1);
  assert.deepEqual(result.transactions.map((item) => item.category), ["Food", "Travel", "Study"]);
  assert.equal(result.transactions[0].amount, 230.5);
  assert.equal(result.transactions[0].expenseDate, "2026-12-01");
});

test("supports quoted descriptions, escaped quotes, and comma-formatted amounts", () => {
  const csv = [
    "Transaction Date,Particulars,Amount,Type",
    '05/12/2026,"Cafe, ""Campus""","1,250.75",DR',
  ].join("\n");

  const result = parseBankStatementCsv(csv);
  assert.equal(result.transactions[0].title, 'Cafe, "Campus"');
  assert.equal(result.transactions[0].amount, 1250.75);
});

test("supports signed amount exports and ignores credits", () => {
  const csv = [
    "Date,Description,Amount",
    "06/12/2026,UPI Food,-99.50",
    "07/12/2026,Refund,250.00",
  ].join("\n");

  const result = parseBankStatementCsv(csv);
  assert.equal(result.transactions.length, 1);
  assert.equal(result.transactions[0].amount, 99.5);
  assert.equal(result.skipped, 1);
});

test("rejects malformed headers, invalid dates, and empty statements", () => {
  assert.throws(() => parseBankStatementCsv("Date,Description\n01/12/2026,Lunch"), /Debit or signed Amount/);
  assert.throws(() => parseBankStatementCsv("Date,Description,Debit\n31/02/2026,Lunch,100"), /No debit transactions/);
  assert.throws(() => parseBankStatementCsv(""), /non-empty CSV/);
  assert.throws(() => parseBankStatementCsv('Date,Description,Debit\n01/12/2026,"unfinished,100'), /unfinished quoted/);
});

test("deduplicates only against transactions already saved, not identical purchases within one statement", () => {
  const existing = [
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
  ];
  const incoming = [
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
    { expenseDate: "2026-12-10", title: "UPI-BOOKS", amount: 230 },
  ];
  const result = removeExistingStatementDuplicates(incoming, existing);
  assert.equal(result.duplicates, 1);
  assert.equal(result.transactions.length, 2);
  assert.equal(result.transactions[0], incoming[1]);
  assert.equal(result.transactions[1], incoming[2]);
});

test("deduplicates repeated statement rows up to the count already stored", () => {
  const existing = [
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
  ];
  const incoming = [
    { expenseDate: "2026-12-10", title: "upi-swiggy", amount: 230 },
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
    { expenseDate: "2026-12-10", title: "UPI-SWIGGY", amount: 230 },
  ];
  const result = removeExistingStatementDuplicates(incoming, existing);
  assert.equal(result.duplicates, 2);
  assert.equal(result.transactions.length, 1);
});
