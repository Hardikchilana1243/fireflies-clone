import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveNotepadScreenshot(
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

test.describe("Phase 14 Database-Backed Fireflies Meeting Notepad", () => {
  test("renders real meeting detail, split panels, tools, expansion, themes, header menu, and all 8 seeded meetings", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // Preserve filtered/sorted library state when entering Notepad & clicking Back
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/meetings?sort=oldest");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();
    await page.getByRole("link", { name: "Engineering Weekly Standup" }).click();
    await expect(page).toHaveURL(/\/meetings\/1$/);

    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup", exact: true })
    ).toBeVisible();
    await expect(page.getByText("38 turns")).toBeVisible();
    await expect(page.getByRole("tab", { name: /Chapters · 4/ })).toBeVisible();
    await expect(page.getByText("0 of 5 completed").or(page.getByText(/of 5 completed/))).toBeVisible();
    await expect(page.getByRole("contentinfo", { name: "Meeting media player" })).toBeVisible();
    await expect(
      page.getByText("Simulated playback — no recording attached")
    ).toBeVisible();
    await expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveNotepadScreenshot(page, "notepad-dark-1920x1080.png");

    // 1440x900 & 1280x800 & Mobile 390x844
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveNotepadScreenshot(page, "notepad-dark-1440x900.png");

    await page.setViewportSize({ width: 1280, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveNotepadScreenshot(page, "notepad-dark-1280x800.png");

    // Light theme split capture at 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "light");
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    });
    await saveNotepadScreenshot(page, "notepad-light-1440x900.png");
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveNotepadScreenshot(page, "notepad-mobile-390x844.png");
    await page.setViewportSize({ width: 1440, height: 900 });

    // Direct URL refresh preserves real content
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup", exact: true })
    ).toBeVisible();

    // Tool Rail & Drawer (`Index` -> jumps to Chapters tab, `Smart Search` -> shows participants)
    await page.getByRole("button", { name: "Index" }).click();
    const indexDrawer = page.getByRole("complementary", { name: "Index drawer" });
    await expect(indexDrawer).toBeVisible();
    await saveNotepadScreenshot(page, "notepad-tool-drawer-index.png");
    await indexDrawer.getByRole("button", { name: /Chapters/ }).first().click();
    await expect(page.getByRole("tab", { name: /Chapters · 4/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await saveNotepadScreenshot(page, "notepad-chapters-tab.png");

    await page.getByRole("button", { name: "Smart Search" }).click();
    await expect(page.getByRole("complementary", { name: "Smart Search drawer" })).toBeVisible();
    await page.getByRole("button", { name: "Close tool drawer" }).click();

    // Header menu shows Rename/Delete disabled Phase 18 placeholders
    await page.getByRole("button", { name: "Open meeting title menu" }).click();
    await expect(page.getByRole("menuitem", { name: "Rename meeting (Phase 18)" })).toBeDisabled();
    await expect(page.getByRole("menuitem", { name: "Delete meeting (Phase 18)" })).toBeDisabled();
    await saveNotepadScreenshot(page, "notepad-header-menu.png");
    await page.keyboard.press("Escape");

    // Panel expansion: hide hidden panel cleanly & restore split view
    await page.getByRole("button", { name: "Expand summary panel" }).click();
    await expect(page.getByRole("region", { name: "Meeting transcript" })).toHaveCount(0);
    await saveNotepadScreenshot(page, "notepad-expanded-summary.png");
    await page.getByRole("button", { name: "Restore split view" }).click();
    await expect(page.getByRole("region", { name: "Meeting transcript" })).toBeVisible();

    await page.getByRole("button", { name: "Expand transcript panel" }).click();
    await expect(page.getByRole("region", { name: "Meeting summary and notes" })).toHaveCount(0);
    await saveNotepadScreenshot(page, "notepad-expanded-transcript.png");
    await page.getByRole("button", { name: "Restore split view" }).click();
    await expect(page.getByRole("region", { name: "Meeting summary and notes" })).toBeVisible();

    // Back button restores saved `/meetings?sort=oldest` library view
    await page.getByRole("button", { name: "Back to Meetings Library" }).click();
    await expect(page).toHaveURL(/\/meetings\?sort=oldest/);

    // Verify all 8 seeded meetings load uniquely with their own titles and transcripts
    const seenTitles = new Set<string>();
    for (let id = 1; id <= 8; id += 1) {
      await page.goto(`/meetings/${id}`);
      const heading = page.locator("h1");
      await expect(heading).toBeVisible();
      const title = (await heading.textContent())?.trim() ?? "";
      expect(title.length).toBeGreaterThan(0);
      expect(seenTitles.has(title)).toBe(false);
      seenTitles.add(title);
      await expect(page.locator("[data-segment-id]").first()).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });

  test("handles invalid meeting ID, 404 not found, and mocked backend failure with retry", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Invalid non-numeric ID
    await page.goto("/meetings/not-an-id");
    await expect(page.getByRole("heading", { name: "Invalid meeting ID" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Return to Meetings Library" })).toBeVisible();

    // Non-existent numeric ID -> 404 Not Found
    await page.goto("/meetings/999999");
    await expect(
      page.getByRole("alert").filter({ hasText: "Meeting not found" })
    ).toBeVisible();

    // Isolated mocked 500 -> Retry recovery
    let failOnce = true;
    await page.route("**/api/v1/meetings/1", async (route) => {
      if (failOnce) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Simulated meeting detail outage" }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/meetings/1");
    await expect(
      page.getByRole("alert").filter({ hasText: "Simulated meeting detail outage" })
    ).toBeVisible();

    failOnce = false;
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup", exact: true })
    ).toBeVisible();
  });
});
