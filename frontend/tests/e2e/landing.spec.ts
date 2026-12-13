import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const VERIFY_DIR =
  "/home/develpoer/.gemini/antigravity/brain/b3580c86-03a0-4783-91c5-6201f22028cc/scratch/verify/phase19a";

test.describe("Phase 19A — Fireflies-Inspired Landing Page", () => {
  test.beforeAll(() => {
    fs.mkdirSync(VERIFY_DIR, { recursive: true });
  });

  test("renders desktop & mobile breakpoints cleanly with interactive controls and zero errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Your AI Teammate For/i })
    ).toBeVisible();
    await expect(page.getByText("Meet Fred", { exact: true })).toBeVisible();

    // Verify local Inter font + zero horizontal overflow at 1440x900
    const metrics1440 = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        hasInter: document.fonts.check('14px "Inter Variable"'),
        overflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    });
    expect(metrics1440.hasInter).toBe(true);
    expect(metrics1440.overflow).toBe(false);

    await page.screenshot({ path: path.join(VERIFY_DIR, "landing-desktop-1440.png") });

    // Dismiss Announcement Banner
    await expect(page.getByRole("region", { name: "Workspace announcement" })).toBeVisible();
    await page.getByRole("button", { name: "Dismiss announcement" }).click();
    await expect(
      page.getByRole("region", { name: "Workspace announcement" })
    ).toHaveCount(0);

    // MegaMenu open & Escape close
    const productTrigger = page.getByRole("button", { name: "Product", exact: true });
    await productTrigger.click();
    await expect(page.getByRole("region", { name: "Product menu" })).toBeVisible();
    await page.screenshot({ path: path.join(VERIFY_DIR, "landing-megamenu.png") });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("region", { name: "Product menu" })).toHaveCount(0);

    // Showcase tab switching
    await page.getByRole("button", { name: "Transcript & Sync" }).click();
    await expect(
      page.getByText(/Click any transcript line to seek playback immediately/i)
    ).toBeVisible();
    await page.getByRole("button", { name: "Action Items", exact: true }).click();
    await expect(
      page.getByText(/Tracked Action Items \(SQLite\)/i)
    ).toBeVisible();

    // Scroll to reveal sections + sticky light header transition + footer disclosure
    await page.evaluate(() => window.scrollTo(0, 1400));
    await page.waitForTimeout(300);
    await expect(
      page.getByRole("heading", { name: /Fred Remembers\. Never Re-Explain\./i })
    ).toBeVisible();

    // Feature interactive selector
    await page.getByRole("button", { name: /AI Summary & Persistent Notes/i }).click();
    await expect(page.getByText("Summary & Key Decisions")).toBeVisible();

    // FAQ accordion toggle
    const faqBtn = page.getByRole("button", {
      name: "What transcript formats can I import?",
    });
    await faqBtn.scrollIntoViewIfNeeded();
    await faqBtn.click();
    await expect(
      page.getByText(/upload \.txt or \.vtt transcript files/i)
    ).toBeVisible();

    // Scroll to footer and verify assignment disclosure
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await expect(
      page.getByText(/Unofficial educational project for demonstration only/i)
    ).toBeVisible();
    await page.screenshot({ path: path.join(VERIFY_DIR, "landing-footer.png") });

    // Verify 1920x1080, 1280x800, 768x1024, and 390x844 mobile zero horizontal overflow
    for (const vp of [
      { width: 1920, height: 1080 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(150);
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      expect(hasOverflow, `overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    // Mobile drawer test at 390x844
    await page.screenshot({ path: path.join(VERIFY_DIR, "landing-mobile-390.png") });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
    await page.getByRole("button", { name: "Close navigation menu" }).click();

    expect(errors).toEqual([]);
  });

  test("primary hero CTAs navigate directly into seeded workspace without auth wall", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await page
      .getByRole("link", { name: /Open Demo Workspace/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    await page.goto("/");
    await page
      .getByRole("link", { name: "Explore Sample Meeting" })
      .first()
      .click();
    await expect(page).toHaveURL(/\/meetings\/1$/);
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();
  });

  test("reduced-motion renders sections immediately without hiding content", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const faqHeading = page.getByRole("heading", {
      name: "Frequently Asked Questions",
    });
    await faqHeading.scrollIntoViewIfNeeded();
    const opacity = await faqHeading.evaluate((el) =>
      getComputedStyle(el.closest(".ff-reveal") || el).opacity
    );
    expect(opacity).toBe("1");
  });
});
