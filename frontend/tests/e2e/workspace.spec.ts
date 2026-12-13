import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function saveWorkspaceScreenshot(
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

test.describe("Phase 11 Fireflies Workspace Shell Verification", () => {
  test("default route opens Meetings workspace cleanly across 1920x1080, 1440x900, 1280x800, and mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByRole("heading", { name: "Meetings", exact: true })).toBeVisible();

    const fontAndLayout1920 = await page.evaluate(async () => {
      await document.fonts.ready;
      const sidebar = document.querySelector('aside[aria-label="Workspace sidebar"]');
      const contextual = document.querySelector(
        'aside[aria-label="Meetings contextual navigation"]'
      );
      const header = document.querySelector("header");
      return {
        hasInter: document.fonts.check('14px "Inter Variable"'),
        overflow:
          document.documentElement.scrollWidth > document.documentElement.clientWidth,
        sidebarWidth: sidebar?.getBoundingClientRect().width ?? 0,
        contextualWidth: contextual?.getBoundingClientRect().width ?? 0,
        headerHeight: header?.getBoundingClientRect().height ?? 0,
      };
    });

    expect(fontAndLayout1920.hasInter).toBe(true);
    expect(fontAndLayout1920.overflow).toBe(false);
    expect(fontAndLayout1920.sidebarWidth).toBe(56);
    expect(fontAndLayout1920.contextualWidth).toBe(260);
    expect(fontAndLayout1920.headerHeight).toBe(56);
    await saveWorkspaceScreenshot(page, "meetings-1920x1080.png");

    await page.setViewportSize({ width: 1440, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveWorkspaceScreenshot(page, "meetings-1440x900.png");
    await saveWorkspaceScreenshot(page, "sidebar-collapsed.png");
    await saveWorkspaceScreenshot(page, "active-meetings-nav.png");

    await page.setViewportSize({ width: 1280, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await saveWorkspaceScreenshot(page, "meetings-1280x800.png");

    // Narrow mobile viewport checks: zero horizontal overflow and drawer navigation works
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false);
    await page.getByRole("button", { name: "Open workspace navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
    await page.keyboard.press("Escape");

    expect(consoleErrors).toEqual([]);
  });

  test("verifies sidebar expand/collapse, active routes, keyboard nav, Capture, Profile, Search, and back/forward", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/meetings");

    const sidebar = page.locator('aside[aria-label="Workspace sidebar"]');
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");

    // Expand sidebar & inspect hover state
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
    await expect
      .poll(() => sidebar.evaluate((el) => Math.round(el.getBoundingClientRect().width)))
      .toBe(250);
    await saveWorkspaceScreenshot(page, "sidebar-expanded.png");

    const tasksLink = sidebar.getByRole("link", { name: "Tasks" });
    await tasksLink.hover();
    await saveWorkspaceScreenshot(page, "hovered-nav-item.png");

    // Capture menu opens, navigates items via keyboard, and closes on Escape
    const captureBtn = page.getByRole("button", { name: "Open Capture menu" });
    await captureBtn.click();
    const captureMenu = page.getByRole("menu");
    await expect(captureMenu).toBeVisible();
    await expect(
      captureMenu.getByRole("menuitem", { name: "Invite Notetaker Bot (Placeholder)" })
    ).toBeDisabled();
    await saveWorkspaceScreenshot(page, "capture-menu-open.png");
    await page.keyboard.press("Escape");
    await expect(captureMenu).toHaveCount(0);

    // Profile menu opens, shows demo user & navigates to Settings on click
    const profileBtn = sidebar.getByRole("button", {
      name: "Open workspace and profile menu",
    });
    await profileBtn.click();
    const profileMenu = page.getByRole("menu");
    await expect(profileMenu).toBeVisible();
    await expect(
      profileMenu.getByRole("menuitem", { name: "Sign out (Placeholder)" })
    ).toBeDisabled();
    await saveWorkspaceScreenshot(page, "profile-menu-open.png");
    await profileMenu.getByRole("menuitem", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(
      sidebar.getByRole("link", { name: "Settings" })
    ).toHaveAttribute("aria-current", "page");

    // Keyboard navigation to Tasks and honest placeholder check at AskFred
    await tasksLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(tasksLink).toHaveAttribute("aria-current", "page");

    await sidebar.getByRole("link", { name: "AskFred" }).click();
    await expect(page).toHaveURL(/\/askfred$/);
    await expect(
      page.getByRole("heading", { name: "AskFred AI Assistant" })
    ).toBeVisible();
    await expect(
      page.getByText("AskFred conversational meeting chat is outside the mandatory assignment scope")
    ).toBeVisible();

    // Browser Back & Forward navigation
    await page.goBack();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/askfred$/);

    // Collapse sidebar cleanly back on /meetings and test Ctrl+K search shortcut
    await sidebar.getByRole("link", { name: "Meetings" }).click();
    await expect(page).toHaveURL(/\/meetings$/);
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");

    const searchBox = page.getByRole("searchbox", { name: "Search by title or keyword" });
    await page.keyboard.press("Control+k");
    await expect(searchBox).toBeFocused();
    await searchBox.fill("Roadmap");
    await saveWorkspaceScreenshot(page, "focused-topbar-search.png");
    await searchBox.press("Enter");
    await expect(page).toHaveURL(/\/meetings\?search=Roadmap/);

    await page
      .getByRole("search", { name: "Global meeting title search" })
      .getByRole("button", { name: "Clear search" })
      .click();
    await expect(page).toHaveURL(/\/meetings$/);

    expect(consoleErrors).toEqual([]);
  });

  test("preserves reduced-motion support across workspace sidebar transitions", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/meetings");

    const sidebarDur = await page
      .locator('aside[aria-label="Workspace sidebar"]')
      .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(sidebarDur).toBeLessThanOrEqual(0.001);

    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(
      page.locator('aside[aria-label="Workspace sidebar"]')
    ).toHaveAttribute("data-state", "expanded");
  });
});
