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

test("expense dates remain tied to their calendar date instead of staying Today", async ({ page }) => {
  await page.addInitScript(() => {
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 6);
    const expenseDate = [
      oldDate.getFullYear(),
      String(oldDate.getMonth() + 1).padStart(2, "0"),
      String(oldDate.getDate()).padStart(2, "0"),
    ].join("-");
    localStorage.setItem("opesora-expenses", JSON.stringify([
      { id: 301, title: "Date regression check", category: "Food", amount: 90, date: "Today", expenseDate, icon: "🍜" }
    ]));
  });
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  const transactionsNavigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Transactions" })
    : page.locator(".sidebar").getByRole("button", { name: "Transactions" });
  await transactionsNavigation.click();
  const dateLabel = await page.locator(".transaction-info span").filter({ hasText: "Food" }).first().textContent();
  expect(dateLabel).not.toContain("Today");
  expect(dateLabel).not.toContain("Yesterday");
  expect(dateLabel).toMatch(/\d{1,2} [A-Z][a-z]{2}/);
});

test("intro is not replayed after the first visit in the same tab", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /skip intro/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "A little more clarity." })).toBeVisible();
});

test("sign-in dialog traps keyboard focus and closes with Escape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  const dialog = page.locator(".auth-modal");
  await expect(dialog).toBeVisible();
  await dialog.evaluate((element) => {
    const focusable = [...element.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
    focusable[0].focus();
  });
  await page.keyboard.press("Shift+Tab");
  const focusWrapped = await dialog.evaluate((element) => {
    const focusable = [...element.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
    return document.activeElement === focusable[focusable.length - 1];
  });
  expect(focusWrapped).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("non-functional notification controls are removed and help card opens the assistant", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await expect(page.getByRole("button", { name: "Notifications" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /settings/i })).toHaveCount(0);
  test.skip(page.viewportSize().width <= 640, "The help card lives in the desktop sidebar.");
  await page.locator(".help-card").click();
  await expect(page.getByRole("heading", { name: "Ask away." })).toBeVisible();
});

test("muted dashboard text meets WCAG AA contrast for normal text", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("opesora-expenses", JSON.stringify([
      { id: 401, title: "Contrast check", category: "Food", amount: 90, date: "Today", expenseDate: new Date().toISOString().slice(0, 10), icon: "🍜" }
    ]));
  });
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  const ratios = await page.evaluate(() => {
    const luminance = (color) => {
      const values = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
    };
    const contrast = (foreground, background) => {
      const a = luminance(foreground), b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    return [".footer", ".transaction-info span", ".insight-metric small"].map((selector) => {
      const element = document.querySelector(selector);
      let backgroundNode = element;
      while (backgroundNode && getComputedStyle(backgroundNode).backgroundColor === "rgba(0, 0, 0, 0)") {
        backgroundNode = backgroundNode.parentElement;
      }
      const foreground = getComputedStyle(element).color;
      const background = backgroundNode ? getComputedStyle(backgroundNode).backgroundColor : getComputedStyle(document.body).backgroundColor;
      return { selector, ratio: contrast(foreground, background) };
    });
  });
  for (const item of ratios) {
    expect(item.ratio, item.selector + " contrast").toBeGreaterThanOrEqual(4.5);
  }
});
