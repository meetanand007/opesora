import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("assistant prepares a category budget draft that the user must save", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  const assistantNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "AI" })
    : page.locator(".sidebar").getByRole("button", { name: "AI assistant" });
  await assistantNavigation.click();

  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("set food budget to ₹2500");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByRole("heading", { name: "Budgets that make sense." })).toBeVisible();
  const foodCard = page.locator(".category-budget-card").filter({ hasText: "Food" });
  const input = foodCard.locator("#budget-Food");
  await expect(input).toHaveValue("2500.00");

  await input.fill("3000");
  await foodCard.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved in this browser; sign in to sync across devices.")).toBeVisible();
  await expect(input).toHaveValue("3000");
});
