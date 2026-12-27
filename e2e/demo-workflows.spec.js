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
  await expect(page.getByText(/₹145\\.50/)).toBeVisible();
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
  await page.getByRole("button", { name: /skip intro/i }).click();

  const motion = await page.evaluate(() => {
    const card = document.querySelector(".spending-insights");
    return {
      exists: Boolean(card),
      preference: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      duration: card ? getComputedStyle(card).animationDuration : null,
    };
  });

  expect(motion.exists).toBe(true);
  expect(motion.preference).toBe(true);
  expect(Number.parseFloat(motion.duration)).toBeLessThanOrEqual(0.001);
});
