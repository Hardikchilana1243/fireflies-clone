import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function savePhase13Screenshot(
  page: import("@playwright/test").Page,
  filename: string
) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(240);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
    caret: "initial",
  });
}

test.describe("Phase 13 Fireflies Search, Advanced Filters, Sorting & URL Sync", () => {
  test("verifies live search, participant directory, custom/preset dates, sorting, URL persistence, back/forward, and overlay nav", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // 1 & 2. Debounced local title search & clear while preserving sort=oldest
    await page.getByRole("tab", { name: "Oldest first" }).click();
    await expect(page).toHaveURL(/sort=oldest/);
    const oldestFirstTitle = await page.locator("article a").first().textContent();
    expect(oldestFirstTitle).toContain("Quarterly Business Review");

    await page.getByRole("button", { name: "Open local library search" }).click();
    const localSearchInput = page.getByRole("searchbox", { name: "Filter meetings by title" });
    await localSearchInput.fill("Roadmap");
    await expect(page).toHaveURL(/search=Roadmap/);
    await expect(page).toHaveURL(/sort=oldest/);
    await expect(page.getByText("Showing 1–1 of 1 meeting")).toBeVisible();
    await expect(page.getByRole("link", { name: "Product Roadmap — Q1 Planning" })).toBeVisible();
    await savePhase13Screenshot(page, "p13-local-search-results.png");

    // Clear search -> preserves sort=oldest
    await page.getByRole("button", { name: "Remove Search Roadmap filter" }).click();
    await expect(page).toHaveURL(/sort=oldest/);
    await expect(page).not.toHaveURL(/search=/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // 3. No-results search state + Clear all filters
    await page.goto("/meetings?search=NonExistentMeetingXYZ999");
    await expect(page.getByRole("heading", { name: "No meetings match these filters" })).toBeVisible();
    await savePhase13Screenshot(page, "p13-no-results.png");
    await page.getByRole("button", { name: "Clear all filters" }).click();
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // Reset sort back to newest default
    await expect(page.getByRole("tab", { name: "Newest first" })).toHaveAttribute("aria-selected", "true");

    // 4. Real database-backed participant directory search, selection & Clear all
    await page.getByRole("button", { name: "Open meeting filters" }).click();
    const participantSearchBox = page.getByRole("searchbox", { name: "Search participant" });
    await participantSearchBox.fill("Rachel");
    await expect(page.getByRole("radio", { name: /Rachel Brooks/ })).toBeVisible();
    await page.getByRole("radio", { name: /Rachel Brooks/ }).click();
    await expect(page).toHaveURL(/participant=Rachel\+Brooks|participant=Rachel%20Brooks/);
    await expect(page.getByRole("link", { name: "Client Discovery Call" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Engineering Weekly Standup" })).toHaveCount(0);
    await savePhase13Screenshot(page, "p13-participant-applied.png");

    // Clear participant search + selection via Clear all
    await participantSearchBox.fill("");
    await page.getByRole("button", { name: "Clear all", exact: true }).click();
    await expect(page).not.toHaveURL(/participant=/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // 5, 6 & 7. Date Range presets + invalid custom range rejection + valid inclusive custom range
    await page.getByRole("tab", { name: "Date Range" }).click();
    await expect(page.getByRole("radio", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Last 7 Days" })).toBeVisible();
    await page.getByRole("button", { name: "Custom Date Range" }).click();

    await page.getByLabel("From (UTC)").fill("2026-12-15");
    await page.getByLabel("To (UTC)").fill("2026-12-01");
    await page.getByRole("button", { name: "Apply Date Range" }).click();
    await expect(page.getByText("Start date cannot be later than end date.")).toBeVisible();

    // Valid inclusive UTC custom range Dec 7..Dec 11 (Sprint Planning Dec 7, Client Discovery Dec 9, Roadmap Dec 10, Standup Dec 11 = 4 meetings)
    await page.getByLabel("From (UTC)").fill("2026-12-07");
    await page.getByLabel("To (UTC)").fill("2026-12-11");
    await page.getByRole("button", { name: "Apply Date Range" }).click();
    await savePhase13Screenshot(page, "p13-custom-date-range-open.png");
    await expect(page).toHaveURL(/date_from=2026-12-07/);
    await expect(page).toHaveURL(/date_to=2026-12-11/);
    await expect(page.getByText("Showing 1–4 of 4 meetings")).toBeVisible();

    // 9. Combine custom date range + participant + sort=oldest
    await page.getByRole("tab", { name: "Participants" }).click();
    await page.getByRole("searchbox", { name: "Search participant" }).fill("Sarah");
    await page.getByRole("radio", { name: /Sarah Chen/ }).click();
    await page.getByRole("searchbox", { name: "Search participant" }).fill("");
    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "Oldest first" }).click();
    await expect(page).toHaveURL(/sort=oldest/);
    await expect(page.getByText("Showing 1–4 of 4 meetings")).toBeVisible();
    await savePhase13Screenshot(page, "p13-combined-filters.png");

    // 13. Refresh persistence
    await page.reload();
    await expect(page).toHaveURL(/date_from=2026-12-07/);
    await expect(page).toHaveURL(/sort=oldest/);
    await expect(page.getByRole("tab", { name: "Oldest first" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Showing 1–4 of 4 meetings")).toBeVisible();

    // 10 & 11. Clear All Filters inside Uploads contextual section preserves section cleanly
    await page.getByRole("link", { name: /Uploads/ }).click();
    await expect(page).toHaveURL(/scope=uploads/);
    await page.getByRole("button", { name: "Open meeting filters" }).click();
    await page.getByRole("radio", { name: /Alex Morgan/ }).click();
    await expect(page).toHaveURL(/scope=uploads/);
    await expect(page).toHaveURL(/participant=/);
    await page.getByRole("button", { name: "Clear All Filters", exact: true }).click();
    await expect(page).toHaveURL(/scope=uploads/);
    await expect(page).not.toHaveURL(/participant=/);
    await page.keyboard.press("Escape");

    // 12. Pagination out-of-range safeguard + URL back/forward navigation
    await page.goto("/meetings?date_from=2026-12-07&date_to=2026-12-11");
    await page.goto("/meetings?page=4");
    await expect(page.getByRole("heading", { name: "Page 4 has no results" })).toBeVisible();
    await page.getByRole("button", { name: "Return to Page 1" }).click();
    await expect(page).toHaveURL(/\/meetings$/);
    await page.goBack();
    await expect(page).toHaveURL(/page=4/);
    await page.goBack();
    await expect(page).toHaveURL(/date_from=2026-12-07/);
    await page.goForward();
    await expect(page).toHaveURL(/page=4/);

    // Invalid direct URL date range recovery
    await page.goto("/meetings?date_from=2026-12-20&date_to=2026-12-01");
    await expect(
      page.getByRole("alert").filter({ hasText: "cannot be later than end date" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Reset date range" }).click();
    await expect(page).toHaveURL(/\/meetings$/);

    // 15, 16 & 17. Global search overlay from non-meetings route, keyboard nav, focus restoration, Light theme
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/settings");
    await page.getByRole("radio", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    const globalSearchTrigger = page.getByRole("button", { name: "Open global search" });
    await globalSearchTrigger.click();
    const overlay = page.getByRole("dialog", { name: "Global meeting and transcript search" });
    await expect(overlay).toBeVisible();
    const overlayInput = overlay.getByRole("searchbox", { name: "Search by title or transcript keyword" });
    await overlayInput.fill("Client Discovery");
    await expect(overlay.getByRole("option", { name: /Client Discovery Call/ })).toBeVisible();
    await savePhase13Screenshot(page, "p13-global-search-light-1440x900.png");

    // Escape restores focus to trigger
    await page.keyboard.press("Escape");
    await expect(overlay).toHaveCount(0);
    await expect(globalSearchTrigger).toBeFocused();

    // Reopen via Ctrl+K, navigate with ArrowDown + Enter to detail route
    await page.keyboard.press("Control+k");
    await overlay.getByRole("searchbox", { name: "Search by title or transcript keyword" }).fill("Client Discovery");
    await expect(overlay.getByRole("option", { name: /Client Discovery Call/ })).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/meetings\/\d+$/);

    // Restore dark theme before ending
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    expect(consoleErrors).toEqual([]);
  });

  test("handles mocked global search API failure and retry recovery without affecting real backend assertions", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    let failGlobalSearch = true;
    await page.route("**/api/v1/meetings/search?**", async (route) => {
      if (failGlobalSearch) {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Temporary search unavailability" }),
        });
        return;
      }
      await route.continue();
    });

    await page.keyboard.press("Control+k");
    const overlay = page.getByRole("dialog", { name: "Global meeting and transcript search" });
    await overlay.getByRole("searchbox", { name: "Search by title or transcript keyword" }).fill("Standup");
    await expect(overlay.getByRole("alert")).toContainText("Temporary search unavailability");

    failGlobalSearch = false;
    await overlay.getByRole("button", { name: "Retry" }).click();
    await expect(overlay.getByRole("option", { name: /Engineering Weekly Standup/ })).toBeVisible();
  });
});
