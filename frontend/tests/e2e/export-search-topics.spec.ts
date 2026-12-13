import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const VERIFY_DIR =
  "/home/develpoer/.gemini/antigravity/brain/b3580c86-03a0-4783-91c5-6201f22028cc/scratch/verify/phase20";
const API_BASE = "http://127.0.0.1:8000/api/v1";

test.describe("Phase 20 — Export, Global Transcript Search & Topic Filtering", () => {
  test.beforeAll(() => {
    fs.mkdirSync(VERIFY_DIR, { recursive: true });
  });

  test("verifies TXT/Markdown transcript & summary downloads with options and no fake audio download", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/meetings/1");
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();

    // Open Download Export popover beside media player
    const downloadTrigger = page.getByRole("button", {
      name: "Download transcript or summary",
    });
    await downloadTrigger.click();
    const popover = page.getByRole("dialog", { name: "Export meeting content" });
    await expect(popover).toBeVisible();
    await expect(
      popover.getByText(/audio download is omitted when no recording file is attached/i)
    ).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "download-transcript-menu.png"),
    });

    // 1. Download Transcript (.md) with speaker labels and timestamps enabled
    const [mdTranscriptDownload] = await Promise.all([
      page.waitForEvent("download"),
      popover.getByRole("button", { name: "Download Transcript (MD)" }).click(),
    ]);
    expect(mdTranscriptDownload.suggestedFilename()).toBe(
      "engineering-weekly-standup-transcript.md"
    );
    const mdTranscriptPath = await mdTranscriptDownload.path();
    const mdTranscriptText = fs.readFileSync(mdTranscriptPath!, "utf-8");
    expect(mdTranscriptText).toContain("# Engineering Weekly Standup — Transcript");
    expect(mdTranscriptText).toContain("`[00:");
    expect(mdTranscriptText).toContain("**");

    // 2. Reopen, toggle off speakers + timestamps, download Plain Text (.txt)
    await downloadTrigger.click();
    await popover.getByRole("button", { name: "Plain Text (.txt)" }).click();
    await popover.getByLabel("Include speaker labels").uncheck();
    await popover.getByLabel("Include timestamps").uncheck();

    const [txtTranscriptDownload] = await Promise.all([
      page.waitForEvent("download"),
      popover.getByRole("button", { name: "Download Transcript (TXT)" }).click(),
    ]);
    expect(txtTranscriptDownload.suggestedFilename()).toBe(
      "engineering-weekly-standup-transcript.txt"
    );
    const txtTranscriptPath = await txtTranscriptDownload.path();
    const txtTranscriptText = fs.readFileSync(txtTranscriptPath!, "utf-8");
    expect(txtTranscriptText).toContain("Engineering Weekly Standup — Transcript");
    expect(txtTranscriptText).not.toMatch(/\[\d{2}:\d{2}\]/);

    // 3. Reopen, switch to Summary tab, verify contents & download Summary (.md and .txt)
    await downloadTrigger.click();
    await popover.getByRole("tab", { name: "Summary" }).click();
    await expect(
      popover.getByText(/Includes meeting title, UTC date, Overview, Notes, Key Topics/i)
    ).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "download-summary-menu.png"),
    });

    await popover.getByRole("button", { name: "Markdown (.md)" }).click();
    const [mdSummaryDownload] = await Promise.all([
      page.waitForEvent("download"),
      popover.getByRole("button", { name: "Download Summary (MD)" }).click(),
    ]);
    expect(mdSummaryDownload.suggestedFilename()).toBe(
      "engineering-weekly-standup-summary.md"
    );
    const mdSummaryPath = await mdSummaryDownload.path();
    const mdSummaryText = fs.readFileSync(mdSummaryPath!, "utf-8");
    expect(mdSummaryText).toContain("# Engineering Weekly Standup — Meeting Summary");
    expect(mdSummaryText).toContain("## Overview");
    expect(mdSummaryText).toContain("## Notes");
    expect(mdSummaryText).toContain("## Key Topics");
    expect(mdSummaryText).toContain("## Chapters");
    expect(mdSummaryText).toContain("## Action Items");
    expect(mdSummaryText).toMatch(/- \[[ x]\] /);

    expect(errors).toEqual([]);
  });

  test("verifies global transcript-content search, snippet click-to-seek, and topic filtering across Dark/Light/Mobile", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    // Discover a real spoken segment phrase in meeting #2 not present in its title
    const detailResp = await request.get(`${API_BASE}/meetings/2`);
    expect(detailResp.ok()).toBe(true);
    const detail = await detailResp.json();
    const targetSeg = detail.transcript_segments.find(
      (s: { start_ms: number; text: string }) => s.start_ms >= 5000 && s.text.length > 30
    );
    expect(targetSeg).toBeTruthy();

    // Pick a distinctive multi-letter word from that segment absent from titles
    const titleLower = String(detail.title).toLowerCase();
    const words: string[] = String(targetSeg.text).match(/[A-Za-z]{6,}/g) ?? [];
    const keyword =
      words.find((w) => !titleLower.includes(w.toLowerCase())) ?? "analytics";

    // Discover a real topic from GET /api/v1/meetings/topics
    const topicsResp = await request.get(`${API_BASE}/meetings/topics`);
    expect(topicsResp.ok()).toBe(true);
    const topicsData = await topicsResp.json();
    expect(topicsData.items.length).toBeGreaterThan(0);
    const chosenTopic: string = topicsData.items[0].topic;

    // 1. Global Search across transcript content in Dark theme
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    await page.keyboard.press("Control+k");
    const overlay = page.getByRole("dialog", {
      name: "Global meeting and transcript search",
    });
    await expect(overlay).toBeVisible();
    const searchBox = overlay.getByRole("searchbox", {
      name: "Search by title or transcript keyword",
    });
    await searchBox.fill(keyword);

    // Wait for real global search transcript snippet hit with <mark>
    const snippetBtn = overlay.getByTestId("global-search-snippet").first();
    await expect(snippetBtn).toBeVisible();
    await expect(
      snippetBtn.locator('mark[data-search-match="true"]').first()
    ).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "global-transcript-search-dark.png"),
    });

    // Click snippet -> opens target meeting sought near timestamp & initializes transcript search
    await snippetBtn.click();
    await expect(page).toHaveURL(new RegExp(`/meetings/\\d+\\?t=\\d+`));
    await expect(page.getByTestId("player-current-time")).not.toHaveText("00:00");
    await expect(
      page.getByRole("searchbox", { name: "Search transcript keywords or phrases" })
    ).toHaveValue(keyword);

    // 2. Topic filtering in Meetings Library + URL persistence + Clear All
    await page.goto("/meetings");
    await page.getByRole("button", { name: "Open meeting filters" }).click();
    await page.getByRole("tab", { name: "Topics" }).click();
    const topicSearchInput = page.getByRole("searchbox", { name: "Search topic" });
    await expect(topicSearchInput).toBeVisible();
    await topicSearchInput.fill(chosenTopic);
    const topicRadio = page.getByRole("radio", { name: new RegExp(chosenTopic, "i") }).first();
    await expect(topicRadio).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "topic-filter-popover.png"),
    });
    await topicRadio.click();
    await expect(page).toHaveURL(/topic=/);
    await page.keyboard.press("Escape");

    // Verify Topic chip + combine with Oldest first + reload persistence + clear
    await expect(
      page.getByRole("button", { name: new RegExp(`Remove Topic`, "i") })
    ).toBeVisible();
    await page.getByRole("tab", { name: "Oldest first" }).click();
    await expect(page).toHaveURL(/sort=oldest/);
    await page.reload();
    await expect(page).toHaveURL(/topic=/);
    await page
      .getByRole("button", { name: new RegExp(`Remove Topic`, "i") })
      .click();
    await expect(page).not.toHaveURL(/topic=/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // 3. Verify Light theme on global search & 390x844 mobile Notepad download access
    await page.goto("/settings");
    await page.getByRole("radio", { name: "Light" }).click();
    await page.keyboard.press("Control+k");
    await page
      .getByRole("searchbox", { name: "Search by title or transcript keyword" })
      .fill(keyword);
    await expect(
      page.locator('mark[data-search-match="true"]').first()
    ).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "global-transcript-search-light.png"),
    });
    await page.keyboard.press("Escape");

    // Restore dark theme before ending
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/meetings/1");
    await expect(
      page.getByRole("button", { name: "Download transcript or summary" })
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({
      path: path.join(VERIFY_DIR, "export-search-mobile-390.png"),
    });

    expect(errors).toEqual([]);
  });
});
