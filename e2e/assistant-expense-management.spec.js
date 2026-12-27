import { test, expect } from "@playwright/test";

async function openAssistant(page) {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  const navigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "AI" })
    : page.locator(".sidebar").getByRole("button", { name: "AI assistant" });
  await navigation.click();
  await expect(page.getByRole("heading", { name: "Ask away." })).toBeVisible();
}

async function openTransactions(page) {
  const navigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Transactions" })
    : page.locator(".sidebar").getByRole("button", { name: "Transactions" });
  await navigation.click();
  await expect(page.getByRole("heading", { name: "Your transactions." })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("assistant opens an expense edit form but requires Save changes", async ({ page }) => {
  await openAssistant(page);
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill('edit expense "Lunch at campus" to ₹150');
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByPlaceholder("e.g. Lunch, bus pass...")).toHaveValue("Lunch at campus");
  await expect(page.getByPlaceholder("0.00")).toHaveValue("150.00");
  await page.getByRole("button", { name: "Save changes" }).click();

  await openTransactions(page);
  await expect(page.getByText("Lunch at campus", { exact: true })).toBeVisible();
  await expect(page.getByText(/₹150\.00/)).toBeVisible();
});

test("assistant deletion requires the browser confirmation", async ({ page }) => {
  await openAssistant(page);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill('delete expense "Lunch at campus"');
  await page.getByRole("button", { name: "Send message" }).click();

  await openTransactions(page);
  await expect(page.getByText("Lunch at campus", { exact: true })).toHaveCount(0);
});

test("cancelling an assistant deletion leaves the expense unchanged", async ({ page }) => {
  await openAssistant(page);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("textbox", { name: "Ask Opesora" }).fill('delete expense "Lunch at campus"');
  await page.getByRole("button", { name: "Send message" }).click();

  await openTransactions(page);
  await expect(page.getByText("Lunch at campus", { exact: true })).toBeVisible();
});
