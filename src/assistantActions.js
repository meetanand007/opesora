const categories = new Set(["food", "travel", "study", "shopping"]);

export function parseExpenseDraftCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\s+)?(?:add|record|log)\s+(?:an?\s+)?expense\s+(.+?)\s+(?:for|at)\s+₹?\s*(\d+(?:\.\d{1,2})?)(?:\s+(?:in|under)\s+(food|travel|study|shopping))?\s*[.!]?$/i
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

const navigationTargets = [
  { target: "Overview", pattern: /^(?:please\s+)?(?:open|go to|show)\s+(?:my\s+)?(?:overview|dashboard)\s*[.!]?$/i },
  { target: "Transactions", pattern: /^(?:please\s+)?(?:open|go to|show)\s+(?:my\s+)?(?:transactions|expenses)\s*[.!]?$/i },
  { target: "Budgets", pattern: /^(?:please\s+)?(?:open|go to|show)\s+(?:my\s+)?budgets?\s*[.!]?$/i },
  { target: "Group split", pattern: /^(?:please\s+)?(?:open|go to|show)\s+(?:my\s+)?(?:group split|groups)\s*[.!]?$/i },
];

export function parseWorkspaceNavigationCommand(input) {
  if (typeof input !== "string") return null;
  const command = input.trim();
  return navigationTargets.find(({ pattern }) => pattern.test(command))?.target ?? null;
}

export function parseOverallBudgetDraftCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\s+)?(?:set|change|update)\s+(?:my\s+)?(?:overall\s+)?monthly\s+budget\s+to\s+₹?\s*(\d+(?:\.\d{1,2})?)\s*[.!]?$/i
  );
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) return null;
  return amount.toFixed(2);
}

export function parseExpenseEditDraftCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\s+)?(?:edit|update|change)\s+expense\s+["']?(.+?)["']?\s+to\s+₹?\s*(\d+(?:\.\d{1,2})?)\s*[.!]?$/i
  );
  if (!match) return null;
  const title = match[1].trim().replace(/^["']|["']$/g, "");
  const amount = Number(match[2]);
  if (!title || title.length > 80 || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) return null;
  return { title, amount: amount.toFixed(2) };
}

export function parseExpenseDeleteCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\s+)?delete\s+expense\s+["']?(.+?)["']?\s*[.!]?$/i
  );
  if (!match) return null;
  const title = match[1].trim().replace(/^["']|["']$/g, "");
  if (!title || title.length > 80) return null;
  return { title };
}


const budgetCategories = new Set(["food", "travel", "study", "shopping"]);

export function parseCategoryBudgetDraftCommand(input) {
  if (typeof input !== "string") return null;
  const match = input.trim().match(
    /^(?:please\s+)?(?:set|change|update)\s+(?:my\s+)?(food|travel|study|shopping)\s+budget\s+to\s+₹?\s*(\d+(?:\.\d{1,2})?)\s*[.!]?$/i
  );
  if (!match) return null;
  const category = match[1].toLowerCase();
  const amount = Number(match[2]);
  if (!budgetCategories.has(category) || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) return null;
  return {
    category: category[0].toUpperCase() + category.slice(1),
    amount: amount.toFixed(2),
  };
}
