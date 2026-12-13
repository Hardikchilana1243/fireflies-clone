import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveLibraryScreenshot(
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

test.describe("Phase 12 Real Database-Backed Meetings Library", () => {
  test("loads real FastAPI seeded meetings, date groups, avatars, menus, details drawer, and navigation", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/meetings");
    await expect(page).toHaveURL(/\/meetings$/);

    // Wait for real FastAPI seeded records (`8` meetings)
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();
    const standupTitle = page.getByRole("link", {
      name: "Engineering Weekly Standup",
    });
    await expect(standupTitle).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Client Discovery Call" })
    ).toBeVisible();

    // Confirm no duplicate date headings & exact formatted metadata on first row
    const standupCard = page.getByRole("article", {
      name: "Engineering Weekly Standup",
    });
    await expect(standupCard).toContainText("5 min");
    await expect(standupCard).toContainText("4 participants");

    const dateSectionHeadings = await page
      .locator('div.space-y-5 > section > div > h2')
      .allTextContents();
    expect(new Set(dateSectionHeadings).size).toBe(dateSectionHeadings.length);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveLibraryScreenshot(page, "library-1920x1080.png");

    // Verify right-side Ask Fred placeholder panel & two-pane Filters popover
    await expect(page.getByRole("complementary", { name: "Ask Fred assistant panel" })).toBeVisible();
    await page.getByRole("button", { name: "Open meeting filters" }).click();
    await expect(page.getByRole("tab", { name: "Participants" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Date Range" })).toBeVisible();
    await saveLibraryScreenshot(page, "library-filters-participants.png");
    await page.getByRole("tab", { name: "Date Range" }).click();
    await expect(page.getByRole("radio", { name: "Last 7 Days" })).toBeVisible();
    await saveLibraryScreenshot(page, "library-filters-daterange.png");
    await page.getByRole("tab", { name: "Hosted by" }).click();
    await expect(page.getByText("Unavailable", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");

    // 1440x900 & 1280x800 layout verification
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole("complementary", { name: "Ask Fred assistant panel" })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveLibraryScreenshot(page, "library-1440x900.png");

    // Light theme Library capture at 1920x1080 for parity check
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "light");
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    });
    await saveLibraryScreenshot(page, "library-light-1920x1080.png");
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveLibraryScreenshot(page, "library-1280x800.png");

    await page.setViewportSize({ width: 1440, height: 900 });

    // Hover meeting row -> reveals Details & ellipsis actions cleanly
    await standupCard.hover();
    await saveLibraryScreenshot(page, "library-row-hover.png");

    // Participant tooltip check
    const firstParticipantAvatar = standupCard
      .getByRole("img", { name: "Alex Morgan" })
      .first();
    await firstParticipantAvatar.hover();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await saveLibraryScreenshot(page, "library-participant-tooltip.png");

    // Avatar-to-Checkbox selection state without navigating away
    const rowCheckbox = standupCard.getByRole("checkbox", {
      name: "Select Engineering Weekly Standup",
    });
    await rowCheckbox.click();
    await expect(page.getByText("1 selected")).toBeVisible();
    await expect(page).toHaveURL(/\/meetings$/);
    await saveLibraryScreenshot(page, "library-avatar-selected.png");
    await rowCheckbox.click();
    await expect(page.getByText("1 selected")).toHaveCount(0);

    // Keyboard focus exposes row actions; Ellipsis menu opens & dismisses cleanly
    const moreActionsBtn = standupCard.getByRole("button", {
      name: "More actions for Engineering Weekly Standup",
    });
    await moreActionsBtn.focus();
    await moreActionsBtn.click();
    const rowMenu = page.getByRole("menu");
    await expect(rowMenu).toBeVisible();
    await expect(
      rowMenu.getByRole("menuitem", { name: "Open meeting" })
    ).toBeVisible();
    await expect(
      rowMenu.getByRole("menuitem", { name: "Edit meeting" })
    ).toBeEnabled();
    await expect(
      rowMenu.getByRole("menuitem", { name: "Delete meeting" })
    ).toBeEnabled();
    await saveLibraryScreenshot(page, "library-ellipsis-menu.png");
    await page.keyboard.press("Escape");
    await expect(rowMenu).toHaveCount(0);
    await expect(page).toHaveURL(/\/meetings$/);

    // Details drawer loads full meeting overview & participants via GET /meetings/{id}
    const detailsBtn = standupCard.getByRole("button", {
      name: "View details for Engineering Weekly Standup",
    });
    await detailsBtn.click();
    const drawer = page.getByRole("dialog", { name: "Engineering Weekly Standup" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText("Meeting Summary")).toBeVisible();
    await expect(drawer.getByText("Participants (4)")).toBeVisible();
    await saveLibraryScreenshot(page, "library-details-drawer.png");
    await drawer.getByRole("button", { name: "Close drawer" }).click();
    await expect(drawer).toHaveCount(0);

    // Row navigation opens `/meetings/[id]` and browser Back returns cleanly
    await standupTitle.click();
    await expect(page).toHaveURL(/\/meetings\/\d+$/);
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/meetings$/);

    expect(consoleErrors).toEqual([]);
  });

  test("handles mocked loading, empty, error+retry, and pagination states cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Controlled Loading Skeleton State
    let loadingPending = true;
    const pendingReleases: Array<() => void> = [];
    await page.route("**/api/v1/meetings?**", async (route) => {
      if (loadingPending) {
        await new Promise<void>((resolve) => {
          pendingReleases.push(resolve);
        });
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [],
          total: 0,
          page: 1,
          page_size: 20,
          total_pages: 0,
        }),
      });
    });

    await page.goto("/meetings");
    await expect(page.getByLabel("Loading meetings")).toBeVisible();
    await saveLibraryScreenshot(page, "library-loading-state.png");
    loadingPending = false;
    pendingReleases.forEach((release) => release());

    // 2. Controlled Empty Library State
    await expect(page.getByRole("heading", { name: "No meetings yet" })).toBeVisible();
    await saveLibraryScreenshot(page, "library-empty-state.png");
    await page.unroute("**/api/v1/meetings?**");

    // 3. Controlled Error + Retry Recovery State
    let shouldFail = true;
    await page.route("**/api/v1/meetings?**", async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Simulated database connection error" }),
        });
        return;
      }
      const requestedPage =
        new URL(route.request().url()).searchParams.get("page") === "2" ? 2 : 1;
      const count = requestedPage === 2 ? 5 : 20;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: Array.from({ length: count }, (_, i) => ({
            id: (requestedPage - 1) * 20 + i + 1,
            title: `Paginated Demo Meeting ${(requestedPage - 1) * 20 + i + 1}`,
            description: null,
            meeting_date: "2026-12-10T14:00:00Z",
            duration_seconds: 900,
            media_url: null,
            media_type: null,
            source: "seeded",
            participants: [],
            created_at: "2026-12-10T14:00:00Z",
            updated_at: "2026-12-10T14:00:00Z",
          })),
          total: 25,
          page: requestedPage,
          page_size: 20,
          total_pages: 2,
        }),
      });
    });

    await page.goto("/meetings");
    await expect(
      page.getByRole("alert").filter({ hasText: "Simulated database connection error" })
    ).toBeVisible({ timeout: 10_000 });
    await saveLibraryScreenshot(page, "library-error-state.png");

    // Click Retry -> recovers cleanly and displays paginated Page 1 -> Page 2
    shouldFail = false;
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(page.getByText("Showing 1–20 of 25 meetings")).toBeVisible();
    await expect(page.getByText("Page 1 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Showing 21–25 of 25 meetings")).toBeVisible();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
  });
});
