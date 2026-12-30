import { test, expect } from "@playwright/test";

async function openAssistant(page) {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  const assistantNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "AI" })
    : page.locator(".sidebar").getByRole("button", { name: "AI assistant" });
  await assistantNavigation.click();
  await expect(page.getByRole("heading", { name: "Ask away." })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("assistant navigation command opens Transactions without changing data", async ({ page }) => {
  await openAssistant(page);
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("open transactions");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByRole("heading", { name: "Your transactions." })).toBeVisible();
});

test("assistant expense command prepares a draft that needs user confirmation", async ({ page }) => {
  await openAssistant(page);
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("add expense lunch for ₹150 in food");
  await page.getByRole("button", { name: "Send message" }).click();

  const title = page.getByPlaceholder("e.g. Lunch, bus pass...");
  const amount = page.getByPlaceholder("0.00");
  await expect(title).toHaveValue("lunch");
  await expect(amount).toHaveValue("150.00");
  await expect(page.getByRole("button", { name: /save expense/i })).toBeVisible();

  await page.getByRole("button", { name: /save expense/i }).click();
  await expect(page.getByText("lunch", { exact: true })).toBeVisible();
});

test("assistant reports a missing expense edit without crashing", async ({ page }) => {
  await openAssistant(page);
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill('edit expense "not in my transactions" to ₹150');
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByText(/couldn't find exactly one expense titled/i)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("assistant calculates private spending in the Other category", async ({ page }) => {
  await openAssistant(page);
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("add expense miscellaneous for ₹75 in other");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByPlaceholder("e.g. Lunch, bus pass...")).toHaveValue("miscellaneous");
  await expect(page.getByRole("combobox", { name: "Category" })).toHaveValue("Other");
  await page.getByRole("button", { name: /save expense/i }).click();

  // Saving a draft returns to Overview and unmounts the assistant; reopen it
  // so the next question runs against the newly saved expense.
  const assistantNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "AI" })
    : page.locator(".sidebar").getByRole("button", { name: "AI assistant" });
  await assistantNavigation.click();
  await expect(page.getByRole("heading", { name: "Ask away." })).toBeVisible();

  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("how much did I spend on other?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/recorded other expenses total ₹75[.]00 across 1 entries/i)).toBeVisible();
});
