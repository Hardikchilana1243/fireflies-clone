import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { TranscriptSegment } from "../../src/lib/api";
import {
  findTextMatchRanges,
  normalizeTranscriptSearchQuery,
  searchTranscriptSegments,
} from "../../src/features/notepad/utils/transcript-search";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveSearchScreenshot(page: Page, filename: string) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
    caret: "initial",
  });
}

function makeSegment(id: number, startMs: number, text: string): TranscriptSegment {
  return {
    id,
    meeting_id: 1,
    participant_id: 1,
    speaker: { id: 1, name: "Alex Morgan", role: null, avatar_color: "#6938EF" },
    start_ms: startMs,
    end_ms: startMs + 5000,
    text,
    created_at: "2026-12-11T16:30:00Z",
    updated_at: "2026-12-11T16:30:00Z",
  };
}

test.describe("Phase 16 Transcript Search, Highlighting & Result Navigation", () => {
  test("pure search utility handles case-insensitivity, phrases, special chars, multi-hits, and segment boundaries", () => {
    expect(normalizeTranscriptSearchQuery("   SQLite query   ")).toBe("SQLite query");
    expect(normalizeTranscriptSearchQuery("   ")).toBe("");

    const segments: TranscriptSegment[] = [
      makeSegment(1, 1000, "SQLite supports literal C++ and cost (USD) [v1.2]? *exact*."),
      makeSegment(2, 6000, "The SQLite team tested the SQLite index twice."),
      makeSegment(3, 12000, "First sentence ends with database"),
      makeSegment(4, 17000, "layer details in another segment."),
    ];

    // Case-insensitive literal match preserving slice indices
    const sqliteRes = searchTranscriptSegments(segments, "  sqlite ");
    expect(sqliteRes.isActiveQuery).toBe(true);
    expect(sqliteRes.matchingTurnCount).toBe(2);
    expect(sqliteRes.totalOccurrenceCount).toBe(3); // 1 in seg 1, 2 in seg 2
    expect(sqliteRes.matches[1].ranges).toHaveLength(2);
    expect(segments[1].text.slice(sqliteRes.matches[1].ranges[0].start, sqliteRes.matches[1].ranges[0].end)).toBe("SQLite");

    // Regex-special characters match literally without throwing
    expect(findTextMatchRanges(segments[0].text, "(USD) [v1.2]? *exact*")).toHaveLength(1);
    expect(findTextMatchRanges(segments[0].text, "C++")).toHaveLength(1);
    expect(findTextMatchRanges(segments[0].text, ".*?")).toEqual([]);

    // Multi-word phrase matches inside a segment, never spanning across separate segments
    expect(searchTranscriptSegments(segments, "literal C++").matchingTurnCount).toBe(1);
    expect(searchTranscriptSegments(segments, "database layer").matchingTurnCount).toBe(0);

    // Empty transcript & empty query safety
    expect(searchTranscriptSegments([], "sqlite").matchingTurnCount).toBe(0);
    expect(searchTranscriptSegments(segments, "   ").isActiveQuery).toBe(false);
  });

  test("verifies Fireflies transcript search UI, highlighting, keyboard nav, playback coexistence, and close resume on seeded SQLite data", async ({
    page,
    context,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    if (SCREENSHOT_DIR) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      await context.tracing.startChunk();
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/meetings/1");
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup", exact: true })
    ).toBeVisible();
    await expect(page.getByText("38 turns")).toBeVisible();

    const player = page.getByRole("contentinfo", { name: "Meeting media player" });
    const slider = page.getByRole("slider", { name: "Seek playback position" });
    const searchBtn = page.getByRole("button", { name: "Search transcript" });

    // 1. Open transcript search -> focuses input
    await searchBtn.click();
    const searchInput = page.getByRole("searchbox", {
      name: "Search transcript keywords or phrases",
    });
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toBeFocused();
    await saveSearchScreenshot(page, "search-open-empty.png");

    // 2. Case-insensitive live search preserves original capitalization in <mark>
    await searchInput.fill("sqlite");
    const resultsContainer = page.getByTestId("transcript-search-results");
    await expect(resultsContainer).toBeVisible();
    const countBadge = page.getByTestId("transcript-search-count");
    await expect(countBadge).toContainText(/^1\/\d+/);
    const marks = resultsContainer.locator("mark[data-search-match='true']");
    expect(await marks.count()).toBeGreaterThan(1);
    await expect(marks.first()).toHaveText("SQLite");
    await saveSearchScreenshot(page, "search-matches-dark.png");

    // 3. Multiple occurrences in the same segment & truthful total hits count
    await searchInput.fill("the");
    await expect(countBadge).toContainText(/hits\)/);
    await saveSearchScreenshot(page, "search-multiple-occurrences.png");

    // 4. Multi-word phrase search & Next/Prev keyboard navigation without starting playback
    await searchInput.fill("foreign key");
    await expect(countBadge).toHaveText("1/2");
    await searchInput.press("Enter");
    await expect(countBadge).toHaveText("2/2");
    await expect(
      resultsContainer.locator("article[data-search-selected='true']")
    ).toHaveCount(1);
    await expect(player).toHaveAttribute("data-playing", "false");
    await saveSearchScreenshot(page, "search-selected-result.png");

    await searchInput.press("Shift+Enter");
    await expect(countBadge).toHaveText("1/2");

    // 5. Special literal punctuation & no-results state without disrupting playback
    await searchInput.fill("today's");
    await expect(countBadge).toHaveText("1/1");

    await searchInput.fill("[unmatched.*+?()]");
    await expect(countBadge).toHaveText("0 matches");
    await expect(page.getByText("No matching transcript segments")).toBeVisible();
    await saveSearchScreenshot(page, "search-no-results.png");

    // 6. Clicking "Clear search" restores full chronological transcript
    await page
      .getByTestId("transcript-scroll-region")
      .getByRole("button", { name: "Clear search" })
      .click();
    await expect(page.getByTestId("transcript-full-list")).toBeVisible();

    // 7. Selecting text in a search result does NOT start unwanted playback
    await searchInput.fill("sqlite");
    const secondMatch = resultsContainer.locator("article[data-segment-id]").nth(1);
    const secondMatchStartMs = Number(await secondMatch.getAttribute("data-start-ms"));
    await secondMatch.locator("p[role='button']").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    });
    await secondMatch.locator("p[role='button']").click();
    expect(Number(await slider.inputValue())).toBe(0);
    await expect(player).toHaveAttribute("data-playing", "false");
    await page.evaluate(() => window.getSelection()?.removeAllRanges());

    // 8. Clicking an explicit search result seeks to its start_ms, starts playback, and coexists with highlights
    await secondMatch.locator("p[role='button']").click();
    expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(secondMatchStartMs);
    await expect(player).toHaveAttribute("data-playing", "true");
    await expect(secondMatch).toHaveAttribute("data-active", "true");
    await expect(secondMatch.locator("mark[data-search-match='true']").first()).toBeVisible();
    await saveSearchScreenshot(page, "search-while-playing.png");

    // 9. Pause playback briefly to inspect Dark/Light/Expanded/Mobile, then test Escape & resume
    await page.waitForTimeout(300);
    const timeBeforeTheme = Number(await slider.inputValue());
    expect(timeBeforeTheme).toBeGreaterThanOrEqual(secondMatchStartMs);

    // Light theme search coexistence
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "light");
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    });
    await saveSearchScreenshot(page, "search-light-1440x900.png");
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    // Expanded transcript keeps search results cleanly
    await page.getByRole("button", { name: "Expand transcript panel" }).click();
    await expect(resultsContainer).toBeVisible();
    await expect(countBadge).toHaveText(/^2\/\d+/);
    await saveSearchScreenshot(page, "search-expanded.png");
    await page.getByRole("button", { name: "Restore split view" }).click();

    // Escape closes search, restores focus to Search button, restores full transcript, preserves playback & position
    await searchInput.focus();
    await searchInput.press("Escape");
    await expect(page.getByRole("search", { name: "Search within meeting transcript" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Search transcript" })).toBeFocused();
    await expect(page.getByTestId("transcript-full-list")).toBeVisible();
    await expect(player).toHaveAttribute("data-playing", "true");
    expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(timeBeforeTheme);
    await expect(
      page.getByTestId("transcript-full-list").locator("article[data-active='true']")
    ).toHaveCount(1);
    await saveSearchScreenshot(page, "search-closed-resumed.png");

    // 10. Mobile viewport (390x844) with search open has zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Search transcript" }).click();
    await page.getByRole("searchbox", { name: "Search transcript keywords or phrases" }).fill("sqlite");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveSearchScreenshot(page, "search-mobile-390x844.png");

    // 11. Switching meetings clears previous search state & stops playback
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/meetings/2");
    await expect(page.getByRole("search", { name: "Search within meeting transcript" })).toHaveCount(0);
    await expect(player).toHaveAttribute("data-playing", "false");

    if (SCREENSHOT_DIR) {
      await context.tracing.stopChunk({
        path: path.join(SCREENSHOT_DIR, "playback-search-trace.zip"),
      });
    }

    expect(consoleErrors).toEqual([]);
  });

  test("handles empty transcript search safely without crashing", async ({ page }) => {
    await page.route("**/api/v1/meetings/99904", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: 99904,
          title: "Empty Transcript Search Check",
          description: null,
          meeting_date: "2026-12-11T10:00:00Z",
          duration_seconds: 15,
          media_url: null,
          media_type: null,
          source: "manual",
          participants: [],
          transcript_segments: [],
          summary: null,
          action_items: [],
          chapters: [],
          key_topics: [],
          created_at: "2026-12-11T10:00:00Z",
          updated_at: "2026-12-11T10:00:00Z",
        }),
      });
    });

    await page.goto("/meetings/99904");
    await expect(page.getByText("No transcript segments yet")).toBeVisible();
    await page.getByRole("button", { name: "Search transcript" }).click();
    await page
      .getByRole("searchbox", { name: "Search transcript keywords or phrases" })
      .fill("anything");
    await expect(page.getByTestId("transcript-search-count")).toHaveText("0 matches");
    await expect(page.getByText("No transcript segments yet")).toBeVisible();
  });
});
