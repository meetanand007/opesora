import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("demo user can record an expense and find it in transactions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();

  await expect(page.getByRole("heading", { name: "A little more clarity." })).toBeVisible();
  await page.getByRole("button", { name: /add expense/i }).click();

  await page.getByPlaceholder("e.g. Lunch, bus pass...").fill("Browser test lunch");
  await page.getByPlaceholder("0.00").fill("145.50");
  await page.getByRole("button", { name: /save expense/i }).click();

  await expect(page.getByText("Browser test lunch")).toBeVisible();
  const transactionsNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Transactions" })
    : page.locator(".sidebar").getByRole("button", { name: "Transactions" });
  await transactionsNavigation.click();
  await expect(page.getByRole("heading", { name: "Your transactions." })).toBeVisible();
  await expect(page.getByText("Browser test lunch")).toBeVisible();
  await expect(page.getByText(/₹145[.]50/)).toBeVisible();
});

test("demo workspace remains usable at the selected viewport", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await expect(page.getByRole("button", { name: /add expense/i })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 2);
});

test("dashboard animations respect reduced-motion preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".spending-insights")).toBeVisible();

  const motion = await page.locator(".spending-insights").evaluate((element) => ({
    preference: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    duration: getComputedStyle(element).animationDuration,
  }));

  expect(motion.preference).toBe(true);
  expect(Number.parseFloat(motion.duration)).toBeLessThanOrEqual(0.001);
});

test("expense form supports the Other category", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await page.getByRole("button", { name: /add expense/i }).click();

  await page.getByPlaceholder("e.g. Lunch, bus pass...").fill("Browser test miscellaneous");
  await page.getByPlaceholder("0.00").fill("75");
  await page.getByLabel("Category").selectOption("Other");
  await page.getByRole("button", { name: /save expense/i }).click();

  await expect(page.getByText("Browser test miscellaneous")).toBeVisible();
  await expect(page.getByText("Other", { exact: true })).toBeVisible();
});


test("empty expense form explains required fields instead of silently ignoring save", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await page.getByRole("button", { name: /add expense/i }).click();
  await page.getByRole("button", { name: /save expense/i }).click();
  await expect(page.getByText("Enter what you spent on.")).toBeVisible();
  await expect(page.getByText("Enter an amount greater than ₹0.")).toBeVisible();
});

test("expense dialog closes with Escape and browser back restores the previous page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await page.getByRole("button", { name: /add expense/i }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".expense-modal")).toHaveCount(0);
  const transactionsNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Transactions" })
    : page.locator(".sidebar").getByRole("button", { name: "Transactions" });
  await transactionsNavigation.click();
  await expect(page).toHaveURL(/#transactions$/);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "A little more clarity." })).toBeVisible();
});


test("dashboard clearly warns when monthly spending exceeds budget", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("opesora-budget", "12000");
    localStorage.setItem("opesora-expenses", JSON.stringify([
      { id: 101, title: "Rent and essentials", category: "Other", amount: 15550, date: "Today", expenseDate: "2026-12-28", icon: "🧾" }
    ]));
  });
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await expect(page.getByText(/Over budget by ₹3,550(?:\.00)?/)).toBeVisible();
  await expect(page.getByText("130%", { exact: true })).toBeVisible();
});
