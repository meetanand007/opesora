const categories = new Set(["food", "travel", "study", "shopping"]);

export function parseExpenseDraftCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\\s+)?(?:add|record|log)\\s+(?:an?\\s+)?expense\\s+(.+?)\\s+(?:for|at)\\s+₹?\\s*(\\d+(?:\\.\\d{1,2})?)(?:\\s+(?:in|under)\\s+(food|travel|study|shopping))?\\s*[.!]?$/i
  );
  if (!match) return null;

  const title = match[1].trim();
  const amount = Number(match[2]);
  const category = (match[3] || "Food").toLowerCase();
  if (!title || title.length > 80 || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) return null;
  if (!categories.has(category)) return null;

  return {
    title,
    amount: amount.toFixed(2),
    category: category[0].toUpperCase() + category.slice(1),
  };
}
