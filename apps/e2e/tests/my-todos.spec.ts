import { expect, test } from "@playwright/test";
import { testUser } from "../support/test-user.ts";

test("a signed-in user adds a todo, sees it in their list and completes it", async ({ page }) => {
  const title = `E2E todo ${Date.now()}`;

  await page.goto("/login");
  await page.getByTestId("login-email-input").fill(testUser.email);
  await page.getByTestId("login-password-input").fill(testUser.password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("nav-my-todos")).toBeVisible();

  await page.getByTestId("nav-my-todos").click();
  await expect(page).toHaveURL(/\/my-todos$/);

  await page.getByTestId("form-title-input").fill(title);
  await page.getByTestId("form-deadline-input").fill("2099-12-31");
  await page.getByTestId("form-starts-at-input").fill("2099-12-01");
  await page.getByTestId("form-submit").click();
  await expect(page.getByTestId("todos-form-saved")).toBeVisible();

  const row = page
    .getByTestId("todo-row")
    .filter({ has: page.getByTestId("todo-row-title").filter({ hasText: title }) });
  await expect(row).toBeVisible();
  await expect(row.getByTestId("todo-row-starts-at")).toHaveAttribute("datetime", "2099-12-01");
  await expect(row.getByTestId("todo-row-deadline")).toHaveAttribute("datetime", "2099-12-31");

  const badge = row.getByTestId("todo-status-badge");
  await expect(badge).toHaveAttribute("data-status", "scheduled");
  await badge.click();
  await expect(row.getByTestId("todo-status-badge")).toHaveAttribute("data-status", "completed");
});
