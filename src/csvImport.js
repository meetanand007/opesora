const MAX_IMPORT_ROWS = 500;

function splitCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("The CSV contains an unfinished quoted field.");
  row.push(field.replace(/\r$/, ""));
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

function normalizeHeader(value) {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

function parseAmount(value) {
  if (typeof value !== "string") return NaN;
  const normalized = value.trim().replace(/[₹,\s]/g, "").replace(/[()]/g, "");
  if (!normalized) return NaN;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : NaN;
}

function parseStatementDate(value) {
  const raw = value.trim();
  let year;
  let month;
  let day;

  let match = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) {
    [, year, month, day] = match;
  } else {
    match = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (!match) return null;
    const first = Number(match[1]);
    const second = Number(match[2]);
    year = match[3];
    // Indian bank statements conventionally use DD/MM/YYYY.
    day = String(first);
    month = String(second);
  }

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) return null;

  return date.toISOString().slice(0, 10);
}

function inferCategory(description) {
  const value = description.toLowerCase();
  if (/swiggy|zomato|restaurant|cafe|food|grocery|canteen|dining|blinkit|zepto/.test(value)) return "Food";
  if (/metro|uber|ola|rapido|bus|fuel|petrol|train|irctc|flight|transport/.test(value)) return "Travel";
  if (/book|notebook|stationery|course|college|tuition|exam|education/.test(value)) return "Study";
  return "Shopping";
}

export function parseBankStatementCsv(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Choose a non-empty CSV statement.");
  }

  const rows = splitCsv(input.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("The CSV needs a header row and at least one transaction.");

  const headers = rows[0].map(normalizeHeader);
  const findColumn = (...names) => headers.findIndex((header) => names.includes(header));
  const dateIndex = findColumn("date", "transaction date", "txn date", "value date");
  const descriptionIndex = findColumn("description", "narration", "remarks", "merchant", "details", "particulars");
  const debitIndex = findColumn("debit", "debit amount", "withdrawal", "withdrawals", "withdrawal amount", "paid out");
  const amountIndex = findColumn("amount", "transaction amount");
  const typeIndex = findColumn("type", "transaction type", "dr cr", "dr/cr");

  if (dateIndex < 0 || descriptionIndex < 0 || (debitIndex < 0 && amountIndex < 0)) {
    throw new Error("CSV needs Date, Description/Narration, and Debit or signed Amount columns.");
  }

  const imported = [];
  let skipped = 0;

  for (const row of rows.slice(1)) {
    if (imported.length + skipped >= MAX_IMPORT_ROWS) {
      throw new Error("This statement has more than 500 rows. Split it into smaller CSV files.");
    }

    const description = (row[descriptionIndex] || "").trim();
    const date = parseStatementDate(row[dateIndex] || "");
    const type = typeIndex >= 0 ? (row[typeIndex] || "").trim().toLowerCase() : "";

    let amount;
    if (debitIndex >= 0) {
      amount = parseAmount(row[debitIndex] || "");
    } else {
      amount = parseAmount(row[amountIndex] || "");
      if (type && !/^(dr|debit|withdrawal|paid out)$/.test(type)) {
        skipped += 1;
        continue;
      }
      if (amount > 0 && !type) {
        skipped += 1;
        continue;
      }
      amount = Math.abs(amount);
    }

    if (!description || !date || !Number.isFinite(amount) || amount <= 0) {
      skipped += 1;
      continue;
    }

    imported.push({
      title: description.slice(0, 80),
      category: inferCategory(description),
      amount: Number(amount.toFixed(2)),
      expenseDate: date,
    });
  }

  if (!imported.length) {
    throw new Error("No debit transactions could be imported. Check that the CSV has debit amounts and valid dates.");
  }

  return { transactions: imported, skipped };
}

function transactionKey(item) {
  return [
    item.expenseDate || item.expense_date,
    String(item.title || item.note || "").trim().toLocaleLowerCase("en-IN"),
    Number(item.amount).toFixed(2),
  ].join("|");
}

// Treat existing transactions as a multiset: two genuinely separate purchases
// can share a date, merchant and amount, so a Set would discard valid rows.
export function removeExistingStatementDuplicates(imported, existing) {
  const existingCounts = new Map();
  for (const item of existing || []) {
    const key = transactionKey(item);
    existingCounts.set(key, (existingCounts.get(key) || 0) + 1);
  }

  const transactions = [];
  let duplicates = 0;
  for (const item of imported || []) {
    const key = transactionKey(item);
    const count = existingCounts.get(key) || 0;
    if (count > 0) {
      duplicates += 1;
      existingCounts.set(key, count - 1);
    } else {
      transactions.push(item);
    }
  }
  return { transactions, duplicates };
}
