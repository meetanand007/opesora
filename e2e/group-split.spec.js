import { test, expect } from "@playwright/test";

async function openGroups(page) {
  await page.goto("/");
  await page.locator(".opesora-intro").waitFor({ state: "hidden" });
  const navigation = page.viewportSize().width <= 640
    ? page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Groups" })
    : page.locator(".sidebar").getByRole("button", { name: "Group split" });
  await navigation.click();
  await expect(page.getByRole("heading", { name: "Split the cost, not the friendship." })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("demo user can create a group, split a bill, and record a settlement", async ({ page }) => {
  await openGroups(page);

  await page.getByRole("button", { name: "New group" }).click();
  await page.getByLabel("Group name").fill("Weekend trip");
  await page.getByRole("button", { name: "Create group" }).click();

  await expect(page.getByLabel("YOUR GROUPS")).toHaveValue(/.+/);
  await page.getByRole("button", { name: "Add bill" }).click();
  await page.getByLabel("What was it for?").fill("Dinner");
  await page.getByLabel("Total amount (₹)").fill("1200");
  await page.getByLabel("Paid by").fill("Aarav");
  await page.getByLabel("People sharing (comma separated)").fill("Aarav, Diya, You");
  await page.getByRole("button", { name: "Save shared bill" }).click();

  await expect(page.getByText("Dinner", { exact: true })).toBeVisible();
  // The total is shown in both the summary card and the shared-bill row.
  await expect(page.getByText("₹1,200.00").first()).toBeVisible();
  await expect(page.getByText(/Gets back ₹800.00/)).toBeVisible();
  await expect(page.getByText(/Owes ₹400.00/).first()).toBeVisible();

  await page.getByRole("button", { name: /Diya · ₹400.00/ }).click();
  await expect(page.getByText(/Diya · ₹400.00/)).toBeVisible();
});
