import { test, expect } from "@playwright/test";

async function openTransactions(page) {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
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

test("imports debit rows from a private CSV preview and skips credits", async ({ page }) => {
  await openTransactions(page);
  const csv = [
    "Date,Narration,Debit,Credit,Balance",
    "01/12/2026,UPI-SWIGGY,230.50,,5000",
    "02/12/2026,SALARY,,10000,15000",
  ].join("\n");

  await page.getByRole("button", { name: "Import CSV" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "statement.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });

  await expect(page.getByRole("dialog", { name: "Review statement" })).toBeVisible();
  await expect(page.getByText(/1 new debits/)).toBeVisible();
  await expect(page.getByText(/1 credits or invalid rows skipped/)).toBeVisible();
  await page.getByRole("button", { name: "Import 1 expenses" }).click();
  await expect(page.getByText("UPI-SWIGGY", { exact: true })).toBeVisible();
});

test("CSV re-import detects already recorded transactions", async ({ page }) => {
  await openTransactions(page);
  const csv = [
    "Date,Narration,Debit,Credit",
    "01/12/2026,UPI-SWIGGY,230.50,",
  ].join("\n");
  const file = { name: "statement.csv", mimeType: "text/csv", buffer: Buffer.from(csv) };

  await page.getByRole("button", { name: "Import CSV" }).click();
  await page.locator('input[type="file"]').setInputFiles(file);
  await page.getByRole("button", { name: "Import 1 expenses" }).click();
  await expect(page.getByText("UPI-SWIGGY", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Import CSV" }).click();
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText(/1 duplicates skipped/)).toBeVisible();
  await expect(page.getByText(/All debit transactions in this file already exist/)).toBeVisible();
});
