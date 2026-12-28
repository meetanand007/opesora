import { test, expect } from "@playwright/test";

async function openWorkspace(page) {
  await page.goto("/");
  await page.getByRole("button", { name: /skip intro/i }).click();
  await expect(page.getByRole("button", { name: /add expense/i })).toBeVisible();
}

function navigationButton(page, label, mobileLabel = label) {
  if (page.viewportSize().width <= 640) {
    return page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: mobileLabel });
  }
  return page.locator(".sidebar").getByRole("button", { name: label === "AI" ? "AI assistant" : label });
}

test("browser-agent visual smoke: capture overview, transactions, assistant and auth modal", async ({ page }, testInfo) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await openWorkspace(page);
  await page.screenshot({ path: testInfo.outputPath("overview.png"), fullPage: true });
  await testInfo.attach("overview", { path: testInfo.outputPath("overview.png"), contentType: "image/png" });

  await navigationButton(page, "Transactions").click();
  await expect(page.getByRole("heading", { name: "Your transactions." })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("transactions.png"), fullPage: true });
  await testInfo.attach("transactions", { path: testInfo.outputPath("transactions.png"), contentType: "image/png" });

  await navigationButton(page, "AI assistant", "AI").click();
  await expect(page.getByRole("heading", { name: "Ask away." })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("assistant.png"), fullPage: true });
  await testInfo.attach("assistant", { path: testInfo.outputPath("assistant.png"), contentType: "image/png" });

  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("dialog", { name: /welcome back/i })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("sign-in.png"), fullPage: true });
  await testInfo.attach("sign-in", { path: testInfo.outputPath("sign-in.png"), contentType: "image/png" });

  expect(pageErrors, "uncaught browser exceptions").toEqual([]);
});
