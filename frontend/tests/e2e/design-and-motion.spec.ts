import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveVerifyScreenshot(
  page: import("@playwright/test").Page,
  filename: string
) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  // Wait one brief settle beat so restrained 120-200ms CSS transitions finish before capture.
  await page.waitForTimeout(220);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: true,
    caret: "initial",
  });
}

test.describe("Phase 10C Design System, Font & Motion Verification", () => {
  test("design system preview loads Inter Variable font cleanly at 1920x1080 and 1440x900", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/dev/design-system");

    await expect(
      page.getByRole("heading", { name: "Fireflies Design System Preview" })
    ).toBeVisible();

    // Verify local Inter Variable font actually loaded via FontFaceSet API (not only computed CSS string)
    const fontVerification = await page.evaluate(async () => {
      await document.fonts.ready;
      const loadedFaces = Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => ({ family: f.family, weight: f.weight, status: f.status }));
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector("h1");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const primaryBtn = document.querySelector("button.bg-ff-brand");
      const primaryBtnStyle = primaryBtn ? getComputedStyle(primaryBtn) : null;
      return {
        checkInterVariable: document.fonts.check('14px "Inter Variable"'),
        loadedFaces,
        bodyFontFamily: bodyStyle.fontFamily,
        bodyFontSize: bodyStyle.fontSize,
        h1FontSize: h1Style?.fontSize,
        primaryBg: primaryBtnStyle?.backgroundColor,
        overflow1920:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    });

    expect(fontVerification.checkInterVariable).toBe(true);
    expect(fontVerification.loadedFaces.some((f) => f.family.includes("Inter"))).toBe(true);
    expect(fontVerification.bodyFontFamily).toContain("Inter Variable");
    expect(fontVerification.bodyFontSize).toBe("14px");
    expect(fontVerification.h1FontSize).toBe("20px");
    expect(fontVerification.primaryBg).toBe("rgb(105, 56, 239)");
    expect(fontVerification.overflow1920).toBe(false);

    await saveVerifyScreenshot(page, "design-system-1920x1080.png");

    await page.setViewportSize({ width: 1440, height: 900 });
    const overflow1440 = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(overflow1440).toBe(false);
    await saveVerifyScreenshot(page, "design-system-1440x900.png");

    expect(consoleErrors).toEqual([]);
  });

  test("motion preview interactions work with restrained CSS transitions", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dev/motion");

    await expect(
      page.getByRole("heading", { name: "Fireflies Motion System Preview" })
    ).toBeVisible();
    await saveVerifyScreenshot(page, "motion-default.png");

    // Verify computed transition properties never use `all`
    const transitionAudit = await page.evaluate(() => {
      const btn = document.querySelector(".ff-motion-control") as HTMLElement;
      const menu = document.querySelector(".ff-motion-menu") as HTMLElement;
      return {
        btnProp: getComputedStyle(btn).transitionProperty,
        btnDur: getComputedStyle(btn).transitionDuration,
        menuProp: getComputedStyle(menu).transitionProperty,
      };
    });
    expect(transitionAudit.btnProp).not.toContain("all");
    expect(transitionAudit.menuProp).not.toContain("all");

    // Dropdown open & close
    const menuTrigger = page.getByRole("button", { name: "Meeting actions menu" });
    const menu = page.getByRole("menu", {
      name: "Meeting quick actions",
      includeHidden: true,
    });
    await expect(menu).toHaveAttribute("data-state", "closed");
    await expect(menu).not.toBeVisible();
    await menuTrigger.click();
    await expect(menu).toHaveAttribute("data-state", "open");
    await expect(menu).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
    await saveVerifyScreenshot(page, "motion-dropdown-open.png");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("data-state", "closed");
    await expect(menu).not.toBeVisible();

    // Tooltip hover reveal & hide
    const playButton = page.getByRole("button", { name: "Play simulated meeting" });
    const tooltip = page.getByRole("tooltip", { includeHidden: true });
    await expect(tooltip).toHaveAttribute("data-state", "closed");
    await playButton.hover();
    await expect(tooltip).toHaveAttribute("data-state", "open");
    await expect(tooltip).toBeVisible();
    await menuTrigger.hover();
    await expect(tooltip).toHaveAttribute("data-state", "closed");

    // Modal open & close
    const dialog = page.getByRole("dialog", {
      name: "Confirm Intelligence Regeneration",
      includeHidden: true,
    });
    await expect(dialog).toHaveAttribute("data-state", "closed");
    await expect(dialog).not.toBeVisible();
    await page.getByRole("button", { name: "Open Modal" }).click();
    await expect(dialog).toHaveAttribute("data-state", "open");
    await expect(dialog).toBeVisible();
    await saveVerifyScreenshot(page, "motion-modal-open.png");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveAttribute("data-state", "closed");
    await expect(dialog).not.toBeVisible();

    // Sidebar collapse & expand
    const sidebar = page.getByLabel("Sample workspace sidebar");
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
    await saveVerifyScreenshot(page, "motion-sidebar-expanded.png");
    await page.getByRole("button", { name: "Collapse Sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await saveVerifyScreenshot(page, "motion-sidebar-collapsed.png");
    await page.getByRole("button", { name: "Expand Sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "expanded");

    // Right drawer open & close
    const drawer = page.getByLabel("Meeting details drawer", { exact: true });
    // Note: getByLabel ignores aria-hidden by default when queried via role, let's check both attribute and visibility
    const drawerLoc = page.locator('aside[aria-label="Meeting details drawer"]');
    await expect(drawerLoc).toHaveAttribute("data-state", "closed");
    await expect(drawerLoc).not.toBeVisible();
    await page.getByRole("button", { name: "Details >" }).click();
    await expect(drawer).toHaveAttribute("data-state", "open");
    await expect(drawer).toBeVisible();
    await saveVerifyScreenshot(page, "motion-drawer-open.png");
    await page.getByRole("button", { name: "Close details drawer", exact: true }).click();
    await expect(drawerLoc).toHaveAttribute("data-state", "closed");
    await expect(drawerLoc).not.toBeVisible();

    // Search expansion + clear button
    const searchInput = page.getByLabel("Local meeting search");
    await expect(searchInput).toHaveAttribute("data-state", "closed");
    await page.getByRole("button", { name: "Expand Search" }).click();
    await expect(searchInput).toHaveAttribute("data-state", "open");
    await searchInput.fill("Roadmap");
    const clearBtn = page.getByRole("button", { name: "Clear search", includeHidden: true });
    await expect(clearBtn).toHaveAttribute("data-state", "open");
    await clearBtn.click();
    await expect(searchInput).toHaveValue("");

    // Active transcript turn highlight switch
    await page.getByRole("button", { name: "Switch Active Turn" }).click();
    const secondTurn = page.locator("button.ff-motion-transcript-row").nth(1);
    await expect(secondTurn).toHaveAttribute("data-active", "true");
    await expect(secondTurn.locator(".ff-transcript-text")).toHaveCSS(
      "color",
      "rgb(244, 114, 182)"
    );
    await saveVerifyScreenshot(page, "motion-transcript-active.png");

    // Toast appear & dismiss
    const toast = page.getByRole("status", { includeHidden: true });
    await expect(toast).toHaveAttribute("data-state", "closed");
    await expect(toast).not.toBeVisible();
    await page.getByRole("button", { name: "Trigger Toast" }).click();
    await expect(toast).toHaveAttribute("data-state", "open");
    await expect(toast).toBeVisible();
    await saveVerifyScreenshot(page, "motion-toast-open.png");
    await page.getByRole("button", { name: "Close notification" }).click();
    await expect(toast).toHaveAttribute("data-state", "closed");
    await expect(toast).not.toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("reduced motion preference shortens transitions while preserving functionality", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dev/motion");

    const durations = await page.evaluate(() => {
      const btn = document.querySelector(".ff-motion-control") as HTMLElement;
      const drawer = document.querySelector(".ff-motion-drawer") as HTMLElement;
      return {
        btnDur: getComputedStyle(btn).transitionDuration,
        drawerDur: getComputedStyle(drawer).transitionDuration,
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      };
    });

    expect(parseFloat(durations.btnDur)).toBeLessThanOrEqual(0.001);
    expect(parseFloat(durations.drawerDur)).toBeLessThanOrEqual(0.001);
    expect(durations.scrollBehavior).toBe("auto");

    // Functionality remains fully operable under reduced motion
    const reducedDialog = page.getByRole("dialog", {
      name: "Confirm Intelligence Regeneration",
      includeHidden: true,
    });
    await page.getByRole("button", { name: "Open Modal" }).click();
    await expect(reducedDialog).toHaveAttribute("data-state", "open");
    await expect(reducedDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(reducedDialog).toHaveAttribute("data-state", "closed");
    await expect(reducedDialog).not.toBeVisible();
  });
});
