import { expect, test } from "@playwright/test";
import { findTextMatchRanges } from "../../src/features/notepad/utils/transcript-search";

test.describe("Phase 22 — Release Audit Regression Guardrails", () => {
  test("verifies Unicode case-folding highlight offsets cleanly without drift", () => {
    // 10 Turkish uppercase 'İ' characters shift folded length by +10 code units
    const input = "İİİİİİİİİİ Sprint Review";
    const ranges = findTextMatchRanges(input, "sprint");
    expect(ranges).toHaveLength(1);
    expect(input.slice(ranges[0].start, ranges[0].end)).toBe("Sprint");
  });

  test("verifies shared-demo import warning and strict deep-link timestamp validation", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Shared public demo warning appears in Upload and Paste import dialogs
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    await page.getByRole("button", { name: "Open Capture menu" }).click();
    await page.getByRole("menuitem", { name: "Upload transcript" }).click();
    const uploadDialog = page.getByRole("dialog");
    await expect(uploadDialog).toBeVisible();
    await expect(
      uploadDialog.getByText(/Do not upload confidential transcripts/i)
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(uploadDialog).toHaveCount(0);

    await page.getByRole("button", { name: "Open Capture menu" }).click();
    await page.getByRole("menuitem", { name: "Paste transcript" }).click();
    const pasteDialog = page.getByRole("dialog");
    await expect(pasteDialog).toBeVisible();
    await expect(
      pasteDialog.getByText(/Do not upload confidential transcripts/i)
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // 2. Malformed deep-link ?t=12abc does not seek
    await page.goto("/meetings/1?t=12abc");
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();
    await expect(page.getByTestId("player-current-time")).toHaveText("00:00");

    // 3. Out-of-bounds deep-link ?t=99999999 safely clamps to total meeting duration (04:49)
    await page.goto("/meetings/1?t=99999999");
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();
    await expect(page.getByTestId("player-current-time")).toHaveText("04:49");

    expect(errors).toEqual([]);
  });
});
