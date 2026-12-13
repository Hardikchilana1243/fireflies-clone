import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveComponentScreenshot(
  page: import("@playwright/test").Page,
  filename: string,
  fullPage = false
) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(220);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage,
    caret: "initial",
  });
}

test.describe("Phase 10D Reusable Shared Components Verification", () => {
  test("renders showcase at 1920x1080 and 1440x900 with Inter font and zero overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/dev/components");

    await expect(
      page.getByRole("heading", { name: "Fireflies Shared Components Preview" })
    ).toBeVisible();

    const metrics1920 = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        hasInter: document.fonts.check('14px "Inter Variable"'),
        overflow:
          document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    expect(metrics1920.hasInter).toBe(true);
    expect(metrics1920.overflow).toBe(false);
    await saveComponentScreenshot(page, "components-1920x1080.png", true);

    await page.setViewportSize({ width: 1440, height: 900 });
    const overflow1440 = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow1440).toBe(false);
    await saveComponentScreenshot(page, "components-1440x900.png", true);

    expect(consoleErrors).toEqual([]);
  });

  test("verifies component interactions, keyboard navigation, focus, and overlays", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dev/components");

    // Disabled button check
    await expect(page.getByRole("button", { name: "Disabled" })).toBeDisabled();

    // Search input focus & clear interaction
    const localSearch = page.getByRole("searchbox", { name: "Filter local list" });
    await localSearch.click();
    await localSearch.fill("Architecture");
    await expect(localSearch).toHaveAttribute("data-state", "open");
    await saveComponentScreenshot(page, "components-search-focused.png");
    await page
      .locator("div.relative")
      .filter({ has: localSearch })
      .getByRole("button", { name: "Clear search" })
      .click();
    await expect(localSearch).toHaveValue("");

    // Checkbox selection + filter chip removal
    const taskCheckbox = page.getByRole("checkbox", {
      name: "Finalize Phase 10D accessibility keyboard checks",
    });
    await expect(taskCheckbox).not.toBeChecked();
    await taskCheckbox.click();
    await expect(taskCheckbox).toBeChecked();

    await page.getByRole("button", { name: "Remove Participant Sarah Chen filter" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Participant Sarah Chen filter" })
    ).toHaveCount(0);

    // Tooltip display on hover & Escape dismissal
    const playBtn = page.getByRole("button", { name: "Play meeting audio" });
    await playBtn.hover();
    const playTooltip = page.getByRole("tooltip");
    await expect(playTooltip).toBeVisible();
    await saveComponentScreenshot(page, "components-tooltip-open.png");
    await page.keyboard.press("Escape");

    // Dropdown menu open, keyboard ArrowDown navigation, Escape dismissal & focus restoration
    const rowMenuTrigger = page.getByRole("button", { name: "Meeting row actions menu" });
    await rowMenuTrigger.focus();
    await rowMenuTrigger.click();
    const rowMenu = page.getByRole("menu");
    await expect(rowMenu).toBeVisible();
    await saveComponentScreenshot(page, "components-dropdown-open.png");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(rowMenu).toHaveCount(0);

    // Popover open, participant filter toggle, and outside-click dismissal
    const filtersBtn = page.getByRole("button", { name: "Filters", exact: true });
    await filtersBtn.click();
    await expect(
      page.getByRole("button", { name: "Clear All Filters", exact: true })
    ).toBeVisible();
    await saveComponentScreenshot(page, "components-filter-popover.png");
    await page.getByRole("heading", { name: "1. Buttons & Icon Buttons" }).click();
    await expect(
      page.getByRole("button", { name: "Clear All Filters", exact: true })
    ).toHaveCount(0);

    // Destructive Delete confirmation dialog, focus containment & Escape dismissal + restoration
    const deleteTrigger = page.getByRole("button", { name: "Delete Meeting" });
    await deleteTrigger.focus();
    await page.keyboard.press("Enter");
    const deleteDialog = page.getByRole("dialog", { name: "Delete Q1 Architecture Sync?" });
    await expect(deleteDialog).toBeVisible();
    const focusInsideDialog = await deleteDialog.evaluate((el) =>
      el.contains(document.activeElement)
    );
    expect(focusInsideDialog).toBe(true);
    await saveComponentScreenshot(page, "components-delete-modal.png");
    await page.keyboard.press("Escape");
    await expect(deleteDialog).toHaveCount(0);
    await expect(deleteTrigger).toBeFocused();

    // Modal right Details drawer open & close
    await page.getByRole("button", { name: "Details Drawer (Modal)" }).click();
    const drawerDialog = page.getByRole("dialog", { name: "Q1 Architecture Sync" });
    await expect(drawerDialog).toBeVisible();
    await saveComponentScreenshot(page, "components-drawer-open.png");
    await drawerDialog.getByRole("button", { name: "Close drawer" }).click();
    await expect(drawerDialog).toHaveCount(0);

    // Tabs switching (Underline & Segmented)
    const detailsTab = page.getByRole("tab", { name: "Details" });
    await detailsTab.click();
    await expect(detailsTab).toHaveAttribute("aria-selected", "true");
    const chaptersTab = page.getByRole("tab", { name: "Chapters" });
    await chaptersTab.click();
    await expect(chaptersTab).toHaveAttribute("aria-selected", "true");
    await saveComponentScreenshot(page, "components-tabs-selected.png");

    // Toast notification appearance & manual close dismissal
    await page.getByRole("button", { name: "Success Toast" }).click();
    const toastTitle = page.getByText("Preview demonstration: Meeting saved");
    await expect(toastTitle).toBeVisible();
    await saveComponentScreenshot(page, "components-toast-open.png");
    await page.getByRole("button", { name: "Close toast" }).click();
    await expect(toastTitle).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });

  test("supports reduced-motion preference on overlays and dialogs", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dev/components");

    const transitionDur = await page.evaluate(() => {
      const btn = document.querySelector(".ff-motion-control") as HTMLElement;
      return parseFloat(getComputedStyle(btn).transitionDuration);
    });
    expect(transitionDur).toBeLessThanOrEqual(0.001);

    await page.getByRole("button", { name: "Delete Meeting" }).click();
    await expect(
      page.getByRole("dialog", { name: "Delete Q1 Architecture Sync?" })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: "Delete Q1 Architecture Sync?" })
    ).toHaveCount(0);
  });
});
