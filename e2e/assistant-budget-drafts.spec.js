import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("assistant prepares an overall budget draft without saving it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();

  const assistantNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "AI" })
    : page.locator(".sidebar").getByRole("button", { name: "AI assistant" });
  await assistantNavigation.click();

  await page.getByRole("textbox", { name: "Ask Opesora" }).fill("set monthly budget to ₹12000");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByRole("heading", { name: "Budgets that make sense." })).toBeVisible();
  await expect(page.getByLabel("Monthly limit (₹)")).toHaveValue("12000.00");
  await expect(page.getByRole("button", { name: "Save overall limit" })).toBeVisible();
});
