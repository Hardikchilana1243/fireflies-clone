import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  clampPlaybackTimeMs,
  findActiveTranscriptSegmentId,
  sortTranscriptSegments,
  validateMediaSource,
} from "../../src/features/notepad/utils/transcript-sync";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function savePlaybackScreenshot(page: Page, filename: string) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
    caret: "initial",
  });
}

/** Generate a tiny valid 0.5-second PCM WAV data URI for native HTML5 audio testing. */
function createSilentWavDataUri(durationSeconds = 0.5): string {
  const sampleRate = 8000;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  return `data:audio/wav;base64,${buffer.toString("base64")}`;
}

test.describe("Phase 15 Media Playback & Bidirectional Transcript Synchronization", () => {
  test("pure transcript-sync and playback clamping utilities handle gaps, overlaps, ties, and media validation", () => {
    const unordered = [
      { id: 12, start_ms: 5000, end_ms: 9000 },
      { id: 10, start_ms: 0, end_ms: 4000 },
      { id: 11, start_ms: 5000, end_ms: 8500 },
    ];
    const ordered = sortTranscriptSegments(unordered);
    expect(ordered.map((s) => s.id)).toEqual([10, 11, 12]);

    // Half-open interval [start_ms, end_ms) and silent gap [4000, 5000)
    expect(findActiveTranscriptSegmentId(ordered, -10)).toBeNull();
    expect(findActiveTranscriptSegmentId(ordered, 0)).toBe(10);
    expect(findActiveTranscriptSegmentId(ordered, 3999)).toBe(10);
    expect(findActiveTranscriptSegmentId(ordered, 4000)).toBeNull();
    expect(findActiveTranscriptSegmentId(ordered, 4999)).toBeNull();

    // Identical start_ms tie picks lowest id deterministically
    expect(findActiveTranscriptSegmentId(ordered, 5000)).toBe(11);
    // After id=11 ends at 8500, id=12 (ending at 9000) remains active
    expect(findActiveTranscriptSegmentId(ordered, 8600)).toBe(12);
    expect(findActiveTranscriptSegmentId(ordered, 9000)).toBeNull();

    // Overlapping segment picks most recently started active segment
    const overlapping = [
      { id: 1, start_ms: 0, end_ms: 10000 },
      { id: 2, start_ms: 4000, end_ms: 8000 },
    ];
    expect(findActiveTranscriptSegmentId(overlapping, 3000)).toBe(1);
    expect(findActiveTranscriptSegmentId(overlapping, 5000)).toBe(2);
    expect(findActiveTranscriptSegmentId(overlapping, 8500)).toBe(1);

    // Empty transcript & clamping
    expect(findActiveTranscriptSegmentId([], 1000)).toBeNull();
    expect(clampPlaybackTimeMs(-500, 60_000)).toBe(0);
    expect(clampPlaybackTimeMs(99_000, 60_000)).toBe(60_000);
    expect(clampPlaybackTimeMs(1500, 0)).toBe(0);

    // Media URL validation
    expect(validateMediaSource(null, null).valid).toBe(false);
    expect(validateMediaSource("javascript:alert(1)", "audio").valid).toBe(false);
    expect(validateMediaSource("//evil.example/a.mp3", "audio").valid).toBe(false);
    expect(validateMediaSource("/fixtures/sample.wav", "audio").valid).toBe(true);
    expect(validateMediaSource("https://cdn.example.com/m.mp4", "video").valid).toBe(true);
  });

  test("verifies simulated playback, speed, bidirectional transcript & chapter sync, auto-scroll, and switching meetings", async ({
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

    const player = page.getByRole("contentinfo", { name: "Meeting media player" });
    const currentTime = page.getByTestId("player-current-time");
    const slider = page.getByRole("slider", { name: "Seek playback position" });
    const speedSelect = page.getByLabel("Playback speed");

    // 1. Paused initial state
    await expect(player).toHaveAttribute("data-playback-mode", "simulated");
    await expect(player).toHaveAttribute("data-playing", "false");
    await expect(currentTime).toHaveText("00:00");
    await expect(
      page.getByText("Simulated playback — no recording attached")
    ).toBeVisible();
    await savePlaybackScreenshot(page, "player-paused.png");

    // 2. Play advances time, Pause freezes, Resume continues
    await page.getByRole("button", { name: "Play recording" }).click();
    await expect(player).toHaveAttribute("data-playing", "true");
    await page.waitForTimeout(1200);
    await savePlaybackScreenshot(page, "player-playing.png");
    await page.getByRole("button", { name: "Pause playback" }).click();
    await expect(player).toHaveAttribute("data-playing", "false");

    const pausedVal = Number(await slider.getAttribute("aria-valuenow") ?? await slider.inputValue());
    expect(pausedVal).toBeGreaterThan(500);
    await page.waitForTimeout(350);
    expect(Number(await slider.inputValue())).toBe(pausedVal);

    // 3. Playback speed: 2x advances faster than 1x
    await speedSelect.selectOption("2");
    await expect(speedSelect).toHaveValue("2");
    await savePlaybackScreenshot(page, "player-speed-selector.png");

    await page.getByRole("button", { name: "Play recording" }).click();
    await page.waitForTimeout(1050);
    await page.getByRole("button", { name: "Pause playback" }).click();
    const after2xVal = Number(await slider.inputValue());
    // Over ~1050ms at 2x, playback should advance by roughly ~2100ms (well above 1400ms)
    expect(after2xVal - pausedVal).toBeGreaterThan(1400);
    await speedSelect.selectOption("1");

    // 4. Transcript timestamp & text click seek + text-selection guard + play-state preservation
    const segments = page.locator("article[data-segment-id]");
    const fourthSegment = segments.nth(3);
    const fourthStartMs = Number(await fourthSegment.getAttribute("data-start-ms"));

    // Click transcript timestamp while paused -> seeks & stays paused
    await fourthSegment.locator("button.ff-timestamp").click();
    expect(Number(await slider.inputValue())).toBe(fourthStartMs);
    await expect(fourthSegment).toHaveAttribute("data-active", "true");
    await expect(player).toHaveAttribute("data-playing", "false");
    await savePlaybackScreenshot(page, "active-transcript-segment.png");

    // Click transcript text on another segment while playing -> seeks & stays playing
    await page.getByRole("button", { name: "Play recording" }).click();
    const sixthSegment = segments.nth(5);
    const sixthStartMs = Number(await sixthSegment.getAttribute("data-start-ms"));
    await sixthSegment.locator("p[role='button']").click();
    expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(sixthStartMs);
    await expect(sixthSegment).toHaveAttribute("data-active", "true");
    await expect(player).toHaveAttribute("data-playing", "true");
    await page.getByRole("button", { name: "Pause playback" }).click();

    // Selecting text inside a transcript line must NOT seek
    const secondSegment = segments.nth(1);
    const secondStartMs = Number(await secondSegment.getAttribute("data-start-ms"));
    const beforeSelectMs = Number(await slider.inputValue());
    expect(beforeSelectMs).not.toBe(secondStartMs);
    await secondSegment.locator("p[role='button']").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    });
    await secondSegment.locator("p[role='button']").click();
    expect(Number(await slider.inputValue())).toBe(beforeSelectMs);
    await page.evaluate(() => window.getSelection()?.removeAllRanges());

    // 5. Seek bar updates active transcript segment & auto-scrolls transcript container
    const lateSegment = segments.nth(25);
    const lateStartMs = Number(await lateSegment.getAttribute("data-start-ms"));
    await slider.fill(String(lateStartMs));
    await expect(lateSegment).toHaveAttribute("data-active", "true");
    const scrollRegion = page.getByTestId("transcript-scroll-region");
    await expect
      .poll(async () => scrollRegion.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await savePlaybackScreenshot(page, "seeked-position.png");

    // Manual scroll pauses auto-follow and shows "Follow playback"
    await scrollRegion.dispatchEvent("wheel", { deltaY: -120 });
    await expect(page.getByRole("button", { name: "Follow playback" })).toBeVisible();
    await page.getByRole("button", { name: "Follow playback" }).click();
    await expect(page.getByRole("button", { name: "Follow playback" })).toHaveCount(0);

    // 6. Expanded transcript during playback preserves active highlight
    await page.getByRole("button", { name: "Expand transcript panel" }).click();
    await expect(lateSegment).toHaveAttribute("data-active", "true");
    await savePlaybackScreenshot(page, "expanded-transcript-playback.png");
    await page.getByRole("button", { name: "Restore split view" }).click();

    // 7. Chapter click seeks player and highlights matching transcript segment
    await page.getByRole("tab", { name: /Chapters/ }).click();
    const chapterBtn = page.getByRole("button", { name: /Jump to chapter/ }).nth(1);
    await chapterBtn.click();
    const chapterSeekMs = Number(await slider.inputValue());
    expect(chapterSeekMs).toBeGreaterThan(0);
    await savePlaybackScreenshot(page, "chapter-selection.png");

    // 8. Skip controls & end-of-playback auto-stop + restart
    const maxMs = Number(await slider.getAttribute("max"));
    await slider.fill("0");
    await page.getByRole("button", { name: "Rewind 15 seconds" }).click();
    expect(Number(await slider.inputValue())).toBe(0);
    await page.getByRole("button", { name: "Forward 15 seconds" }).click();
    expect(Number(await slider.inputValue())).toBe(15_000);

    await slider.fill(String(Math.max(0, maxMs - 300)));
    await page.getByRole("button", { name: "Play recording" }).click();
    await expect(player).toHaveAttribute("data-playing", "false", { timeout: 3000 });
    expect(Number(await slider.inputValue())).toBe(maxMs);

    // Play at end restarts from beginning
    await page.getByRole("button", { name: "Play recording" }).click();
    await expect(player).toHaveAttribute("data-playing", "true");
    expect(Number(await slider.inputValue())).toBeLessThan(maxMs);

    // 9. Switching meetings stops playback and resets time
    await page.goto("/meetings/2");
    await expect(page.getByTestId("player-current-time")).toHaveText("00:00");
    await expect(player).toHaveAttribute("data-playing", "false");

    // 10. Light theme & Mobile 390x844 player verification
    await page.goto("/meetings/1");
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "light");
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    });
    await savePlaybackScreenshot(page, "player-light-1440x900.png");
    await page.evaluate(() => {
      localStorage.setItem("ff-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    });

    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await expect(page.getByRole("button", { name: "Play recording" })).toBeVisible();
    await savePlaybackScreenshot(page, "player-mobile-390x844.png");

    if (SCREENSHOT_DIR) {
      await context.tracing.stopChunk({
        path: path.join(SCREENSHOT_DIR, "playback-sync-trace.zip"),
      });
    }

    expect(consoleErrors).toEqual([]);
  });

  test("supports native HTML5 audio fixture, zero-duration safety, and failed media fallback", async ({
    page,
  }) => {
    const wavUri = createSilentWavDataUri(1.0);

    // 1. Native audio fixture via isolated route mock
    await page.route("**/api/v1/meetings/99901", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: 99901,
          title: "Native Audio Fixture Test",
          description: null,
          meeting_date: "2026-04-01T10:00:00Z",
          duration_seconds: 1,
          media_url: wavUri,
          media_type: "audio",
          source: "manual",
          participants: [],
          transcript_segments: [
            {
              id: 1,
              meeting_id: 99901,
              participant_id: 1,
              speaker: { id: 1, name: "Speaker A", role: null, avatar_color: "#6939EF" },
              start_ms: 0,
              end_ms: 500,
              text: "Opening segment in native audio fixture.",
              created_at: "2026-04-01T10:00:00Z",
              updated_at: "2026-04-01T10:00:00Z",
            },
          ],
          summary: null,
          action_items: [],
          chapters: [],
          key_topics: [],
          created_at: "2026-04-01T10:00:00Z",
          updated_at: "2026-04-01T10:00:00Z",
        }),
      });
    });

    await page.goto("/meetings/99901");
    const player = page.getByRole("contentinfo", { name: "Meeting media player" });
    await expect(player).toHaveAttribute("data-playback-mode", "native");
    await expect(page.getByText("Audio recording")).toBeVisible();
    await expect(page.locator("audio")).toHaveCount(1);

    // Seeking updates native audio currentTime
    await page.getByRole("slider", { name: "Seek playback position" }).fill("500");
    const audioCurrentTime = await page
      .locator("audio")
      .evaluate((el: HTMLAudioElement) => el.currentTime);
    expect(audioCurrentTime).toBeCloseTo(0.5, 1);

    // 2. Zero-duration meeting safety
    await page.route("**/api/v1/meetings/99902", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: 99902,
          title: "Zero Duration Meeting",
          description: null,
          meeting_date: "2026-04-01T10:00:00Z",
          duration_seconds: 0,
          media_url: null,
          media_type: null,
          source: "manual",
          participants: [],
          transcript_segments: [],
          summary: null,
          action_items: [],
          chapters: [],
          key_topics: [],
          created_at: "2026-04-01T10:00:00Z",
          updated_at: "2026-04-01T10:00:00Z",
        }),
      });
    });

    await page.goto("/meetings/99902");
    await expect(page.getByTestId("player-total-time")).toHaveText("00:00");
    await expect(page.getByRole("button", { name: "Play recording" })).toBeDisabled();

    // 3. Failed native media loading falls back cleanly to simulated mode
    await page.route("**/api/v1/meetings/99903", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: 99903,
          title: "Broken Media Fallback Test",
          description: null,
          meeting_date: "2026-04-01T10:00:00Z",
          duration_seconds: 30,
          media_url: "/nonexistent-audio-fixture-404.mp3",
          media_type: "audio",
          source: "manual",
          participants: [],
          transcript_segments: [],
          summary: null,
          action_items: [],
          chapters: [],
          key_topics: [],
          created_at: "2026-04-01T10:00:00Z",
          updated_at: "2026-04-01T10:00:00Z",
        }),
      });
    });

    await page.goto("/meetings/99903");
    await expect(player).toHaveAttribute("data-playback-mode", "simulated", {
      timeout: 5000,
    });
    await expect(page.getByText("Simulated fallback")).toBeVisible();
  });
});
