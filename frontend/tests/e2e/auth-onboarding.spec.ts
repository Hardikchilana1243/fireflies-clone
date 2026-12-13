import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const VERIFY_DIR =
  "/home/develpoer/.gemini/antigravity/brain/b3580c86-03a0-4783-91c5-6201f22028cc/scratch/verify/phase19b";

test.describe("Phase 19B — Demo Login, Signup & Onboarding Flows", () => {
  test.beforeAll(() => {
    fs.mkdirSync(VERIFY_DIR, { recursive: true });
  });

  test("verifies /login, /signup, landing links, unavailable OAuth, and complete navigation journeys", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Landing -> Login -> Demo Workspace
    await page.goto("/");
    await page.getByRole("link", { name: "Login", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Welcome back" })
    ).toBeVisible();
    await expect(page.getByText("Alex Morgan", { exact: true })).toBeVisible();
    await expect(
      page.getByText("alex.morgan@fireflies-demo.local")
    ).toBeVisible();
    await expect(
      page.getByText("Unofficial Assignment Demo")
    ).toBeVisible();

    // Verify no password or real credential inputs exist
    await expect(page.locator('input[type="password"]')).toHaveCount(0);

    // Verify Google & Microsoft options are explicitly disabled / unavailable
    const googleBtn = page.getByRole("button", { name: /Continue with Google/i });
    const microsoftBtn = page.getByRole("button", {
      name: /Continue with Microsoft/i,
    });
    await expect(googleBtn).toBeDisabled();
    await expect(microsoftBtn).toBeDisabled();

    await page.screenshot({ path: path.join(VERIFY_DIR, "login-desktop.png") });

    // 2. Login -> Signup -> Login switch
    await page.getByRole("link", { name: "Create Demo Workspace" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByRole("heading", { name: "Get Started with Demo Workspace" })
    ).toBeVisible();
    await expect(
      page.getByText(/Instant access to 8 realistic meetings/i)
    ).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await page.screenshot({ path: path.join(VERIFY_DIR, "signup-desktop.png") });

    await page.getByRole("link", { name: "Back to Sign In" }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 3. Continue with Demo Account -> Workspace
    await page.getByRole("button", { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();
    await page.screenshot({
      path: path.join(VERIFY_DIR, "demo-workspace-entry.png"),
    });

    const activePref = await page.evaluate(() =>
      window.localStorage.getItem("ff_demo_session_mode")
    );
    expect(activePref).toBe("active");

    // 4. Exit Demo Session from ProfileMenu without losing SQLite meetings, then re-enter via direct URL
    await page
      .getByRole("button", { name: "Open workspace and profile menu" })
      .click();
    await page.getByRole("menuitem", { name: "Exit Demo Session" }).click();
    await expect(page).toHaveURL(/\/login$/);

    const exitedPref = await page.evaluate(() =>
      window.localStorage.getItem("ff_demo_session_mode")
    );
    expect(exitedPref).toBe("exited");

    // Direct workspace & Notepad URLs still work immediately without registration gate
    await page.goto("/meetings/1");
    await expect(
      page.getByRole("heading", { name: "Engineering Weekly Standup" })
    ).toBeVisible();

    // Workspace -> ProfileMenu -> Return to Homepage -> Landing Get Started -> Signup -> Create Demo Workspace
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();
    await page
      .getByRole("button", { name: "Open workspace and profile menu" })
      .click();
    await page.getByRole("menuitem", { name: "Return to Homepage" }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole("link", { name: "Get Started", exact: true }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await page
      .getByRole("button", { name: "Create Demo Workspace" })
      .click();
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("verifies mobile responsiveness, keyboard navigation, and reduced-motion on /login and /signup", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ["/login", "/signup"] as const) {
      await page.goto(route);
      const metrics = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
          hasInter: document.fonts.check('14px "Inter Variable"'),
          overflow:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        };
      });
      expect(metrics.hasInter).toBe(true);
      expect(metrics.overflow, `overflow on ${route}`).toBe(false);

      await page.screenshot({
        path: path.join(
          VERIFY_DIR,
          route === "/login" ? "login-mobile.png" : "signup-mobile.png"
        ),
      });
    }

    // Keyboard activation of Back to homepage link
    await page.goto("/login");
    const backLink = page.getByRole("link", { name: "Back to homepage" });
    await backLink.focus();
    await expect(backLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
  });
});
