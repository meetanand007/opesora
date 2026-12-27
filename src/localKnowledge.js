const documents = [
  { title: "Budgeting basics for students", source: "Reserve Bank of India — Financial Education", url: "https://www.rbi.org.in/financialeducation/", keywords: ["budget", "budgeting", "plan", "allowance", "student", "spending", "expense", "monthly"], excerpt: "A budget is a plan for income and spending over a chosen period. List expected money, record fixed commitments such as rent, transport and fees, then estimate flexible spending. Compare the plan with actual expenses regularly and adjust it when circumstances change. A budget is a guide, not a punishment." },
  { title: "UPI payment safety", source: "National Payments Corporation of India — UPI FAQs", url: "https://www.npci.org.in/what-we-do/upi/faqs", keywords: ["upi", "pin", "otp", "payment", "safe", "safety", "scam", "receive", "money"], excerpt: "Never share a UPI PIN or OTP with anyone, including someone claiming to be bank or app support. Check the payee and amount before approving a payment. Receiving money does not require you to disclose your PIN. Enter it only in the genuine UPI app's authorisation screen." },
  { title: "Understanding UPI collect requests", source: "National Payments Corporation of India — UPI FAQs", url: "https://www.npci.org.in/what-we-do/upi/faqs", keywords: ["collect", "request", "upi", "refund", "approve", "debit"], excerpt: "A UPI collect request asks you to approve a payment. Review who raised it, the amount and purpose. Approving a collect request with a UPI PIN authorises money to be debited; it is not required simply to receive money. Decline unexpected requests." },
  { title: "Recognising digital payment fraud", source: "Reserve Bank of India — BE(A)WARE", url: "https://www.rbi.org.in/commonman/Upload/english/Content/PDFs/English%20BEAWARE.pdf", keywords: ["fraud", "scam", "phishing", "fake", "customer care", "link", "remote access", "otp", "pin"], excerpt: "Common digital-payment risks include impersonation, phishing links, fake customer-care numbers, suspicious apps and messages that create urgency. Never share passwords, card details, CVV, OTP or UPI PIN. Verify support details through official bank channels. If you suspect fraud, contact your bank immediately." },
  { title: "Saving and emergency funds", source: "Reserve Bank of India — FAME financial awareness material", url: "https://www.rbi.org.in/FinancialEducation/fame.aspx", keywords: ["save", "saving", "savings", "emergency", "fund", "goal", "habit"], excerpt: "Saving means setting aside part of available money for a future need or goal. Choose a small, realistic amount after essential commitments and set it aside consistently. An emergency buffer is for unexpected necessary costs; the right amount depends on individual circumstances." },
  { title: "Borrowing and credit discipline", source: "Reserve Bank of India — Financial Education", url: "https://www.rbi.org.in/financialeducation/", keywords: ["borrow", "borrowing", "loan", "credit", "interest", "repayment", "emi", "lender"], excerpt: "Borrowing creates a repayment obligation. Before taking credit, understand the amount received, interest rate, fees, repayment schedule, late-payment consequences and total amount payable. Be cautious of instant-loan apps or lenders whose identity, terms or permissions are unclear." },
  { title: "Investment risk and avoiding unrealistic promises", source: "SEBI Investor Education", url: "https://investor.sebi.gov.in/", keywords: ["invest", "investment", "stock", "mutual fund", "return", "risk", "trading", "sebi"], excerpt: "Investments involve different levels of risk, and returns are not guaranteed. Understand the product, costs, liquidity, time horizon and possibility of losing money. Be sceptical of guaranteed high returns, pressure to act immediately, unsolicited tips and unregistered intermediaries." },
  { title: "Failed or pending UPI transactions", source: "National Payments Corporation of India — UPI FAQs", url: "https://www.npci.org.in/what-we-do/upi/faqs", keywords: ["failed", "pending", "transaction", "upi", "debited", "refund", "complaint"], excerpt: "When a UPI transaction is pending, check its status in the UPI app and review your bank statement before trying again to avoid paying twice. For failed or disputed transactions, use the complaint option in the UPI app or contact your bank through official channels." }
];

const stopWords = new Set(["what","how","can","could","should","would","the","a","an","is","are","i","me","my","you","your","to","for","of","in","on","about","please","tell","explain","do","does","it","this","that","with","and","or","be","as","from"]);

export function searchLocalKnowledge(query, limit = 3) {
  const terms = String(query || "").toLowerCase().match(/[a-z0-9]+/g) || [];
  const useful = terms.filter((term) => !stopWords.has(term));
  if (!useful.length) return [];
  return documents.map((doc) => {
    const titleTerms = doc.title.toLowerCase().match(/[a-z0-9]+/g) || [];
    const excerptTerms = new Set(doc.excerpt.toLowerCase().match(/[a-z0-9]+/g) || []);
    const keywords = new Set(doc.keywords.map((word) => word.toLowerCase()));
    const score = useful.reduce((total, term) => total + (titleTerms.includes(term) ? 4 : 0) + (keywords.has(term) ? 3 : 0) + (excerptTerms.has(term) ? 1 : 0), 0);
    return { ...doc, score };
  }).filter((doc) => doc.score >= 3).sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.min(limit, 5))).map(({ title, source, url, excerpt }) => ({ title, source, url, excerpt }));
}

export function localKnowledgeAnswer(query) {
  const results = searchLocalKnowledge(query, 2);
  if (!results.length) return { text: "I don't have a reliable offline answer for that question yet. Try asking about student budgeting, UPI safety, payment fraud, saving, borrowing, investments or failed UPI payments. For questions outside these topics, I don't want to guess.", sources: [] };
  const lead = results[0];
  return {
    text: `Here's the relevant guidance I have available: ${lead.excerpt}\\n\\nThis is general educational information from ${lead.source}, not personalised financial advice. Check the linked official source for current details.`,
    sources: results
  };
}
