export function splitEqualAmount(amount, people, payer) {
  const members = [...new Set((people || []).map((name) => String(name).trim()).filter(Boolean))];
  const total = Number(amount);
  if (!Number.isFinite(total) || total <= 0) throw new RangeError("Amount must be greater than zero.");
  if (members.length < 2) throw new RangeError("At least two people are required.");
  const payerName = String(payer || "").trim() || members[0];
  const participants = members.includes(payerName) ? members : [payerName, ...members];
  const totalPaise = Math.round(total * 100);
  const basePaise = Math.floor(totalPaise / participants.length);
  const extraPaise = totalPaise % participants.length;
  return participants.map((person_name, index) => ({
    person_name,
    share_amount: (basePaise + (index < extraPaise ? 1 : 0)) / 100,
    is_settled: person_name === payerName,
  }));
}


export function isCurrentMonthExpense(expense, now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const today = now.toLocaleDateString("en-CA");
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toLocaleDateString("en-CA");
  let expenseDate = expense?.expenseDate || expense?.expense_date || expense?.date;
  if (expenseDate === "Today") expenseDate = today;
  if (expenseDate === "Yesterday") expenseDate = yesterday;
  if (typeof expenseDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) return false;
  return expenseDate.slice(0, 7) === `${year}-${month}`;
}
