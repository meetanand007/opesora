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


export function calculateGroupBalances(rows = [], shares = []) {
  const balances = new Map();
  const ensure = (name) => {
    if (!balances.has(name)) balances.set(name, { netPaise: 0, paidPaise: 0, sharePaise: 0 });
    return balances.get(name);
  };
  const sharesByBill = new Map();
  shares.forEach((share) => {
    const list = sharesByBill.get(share.group_expense_id) || [];
    list.push(share);
    sharesByBill.set(share.group_expense_id, list);
  });

  rows.forEach((row) => {
    const payer = String(row.paid_by || "").trim();
    if (!payer) return;
    const totalPaise = Math.round((Number(row.total_amount) || 0) * 100);
    const payerBalance = ensure(payer);
    payerBalance.netPaise += totalPaise;
    payerBalance.paidPaise += totalPaise;

    (sharesByBill.get(row.id) || []).forEach((share) => {
      const person = String(share.person_name || "").trim();
      if (!person) return;
      const sharePaise = Math.round((Number(share.share_amount) || 0) * 100);
      const personBalance = ensure(person);
      personBalance.netPaise -= sharePaise;
      personBalance.sharePaise += sharePaise;

      if (share.is_settled && person !== payer) {
        personBalance.netPaise += sharePaise;
        payerBalance.netPaise -= sharePaise;
      }
    });
  });

  return [...balances.entries()]
    .map(([name, value]) => [name, {
      net: value.netPaise / 100,
      paid: value.paidPaise / 100,
      share: value.sharePaise / 100,
    }])
    .sort((a, b) => b[1].net - a[1].net);
}
