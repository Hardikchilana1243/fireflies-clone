import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const API_BASE = "http://127.0.0.1:8000/api/v1";
const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function savePhase18Screenshot(page: Page, filename: string) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(220);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
    caret: "initial",
  });
}

async function cleanupMeetings(ids: number[]) {
  for (const id of ids) {
    try {
      await fetch(`${API_BASE}/meetings/${id}`, { method: "DELETE" });
    } catch {
      // Best-effort cleanup if already deleted
    }
  }
}

test.describe("Phase 18 Complete Meeting CRUD, Transcript Import & Persistent Segment Management", () => {
  test("verifies Capture menu, TXT/VTT validation & upload, Paste import, mobile upload, and Library deletion", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const createdIds: number[] = [];

    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/meetings");
      await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

      // 1. Capture Dropdown -> Upload Transcript (.txt / .vtt validation + valid TXT)
      await page.getByRole("button", { name: "Open Capture menu" }).click();
      await savePhase18Screenshot(page, "capture-dropdown.png");
      await page.getByRole("menuitem", { name: /Upload transcript/ }).click();
      const uploadDialog = page.getByRole("dialog", { name: "Upload transcript" });
      await expect(uploadDialog).toBeVisible();

      // Reject unsupported file (.pdf) and oversized file (> 2 MB)
      const fileInput = uploadDialog.locator("input[type='file']");
      await fileInput.setInputFiles({
        name: "bad.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4 fake"),
      });
      await expect(uploadDialog.getByText(/Unsupported file format/)).toBeVisible();

      await fileInput.setInputFiles({
        name: "too_large.txt",
        mimeType: "text/plain",
        buffer: Buffer.alloc(2 * 1024 * 1024 + 64, "a"),
      });
      await expect(
        uploadDialog.getByText(/File exceeds the 2 MB upload limit/)
      ).toBeVisible();

      // Attach valid .txt transcript
      await fileInput.setInputFiles({
        name: "phase18_txt_import.txt",
        mimeType: "text/plain",
        buffer: Buffer.from(
          "[00:02] Priya Nair: Welcome to the Phase 18 upload verification sync.\n" +
            "[00:14] Liam Scott: We validated multipart FormData boundary handling cleanly.\n",
          "utf-8"
        ),
      });
      await expect(uploadDialog.getByText("phase18_txt_import.txt")).toBeVisible();
      await uploadDialog.getByLabel(/Meeting title/).fill("Phase 18 Uploaded TXT Sync");
      await savePhase18Screenshot(page, "upload-transcript-dialog.png");

      await uploadDialog.getByRole("button", { name: /Upload & create meeting/ }).click();
      await page.waitForURL(/\/meetings\/\d+$/);
      createdIds.push(Number(page.url().split("/").pop()));

      await expect(
        page.getByRole("heading", { name: "Phase 18 Uploaded TXT Sync", exact: true })
      ).toBeVisible();
      await expect(page.getByText("2 turns", { exact: true })).toBeVisible();
      await expect(page.getByTestId("summary-source-badge")).toHaveText(
        "Generated locally (heuristic)"
      );
      await savePhase18Screenshot(page, "imported-txt-meeting.png");

      // Verify Uploaded meeting shows inside `/meetings?scope=uploads`
      await page.goto("/meetings?scope=uploads");
      await expect(page.getByText("Phase 18 Uploaded TXT Sync")).toBeVisible();

      // 2. Upload valid .vtt transcript via Capture menu
      await page.getByRole("button", { name: "Open Capture menu" }).click();
      await page.getByRole("menuitem", { name: /Upload transcript/ }).click();
      const vttDialog = page.getByRole("dialog", { name: "Upload transcript" });
      await vttDialog.locator("input[type='file']").setInputFiles({
        name: "webvtt_sample.vtt",
        mimeType: "text/vtt",
        buffer: Buffer.from(
          "WEBVTT\n\n00:00:01.000 --> 00:00:07.000\n<v Maya Lin>WebVTT import preserves speaker labels cleanly.</v>\n",
          "utf-8"
        ),
      });
      await vttDialog.getByLabel(/Meeting title/).fill("Phase 18 VTT Cue Meeting");
      await vttDialog.getByRole("button", { name: /Upload & create meeting/ }).click();
      await page.waitForURL(/\/meetings\/\d+$/);
      createdIds.push(Number(page.url().split("/").pop()));
      await expect(
        page.getByRole("heading", { name: "Phase 18 VTT Cue Meeting", exact: true })
      ).toBeVisible();
      await expect(page.getByText("Maya Lin")).toBeVisible();

      // 3. Paste Transcript Workflow
      await page.goto("/meetings");
      await page.getByRole("button", { name: "Open Capture menu" }).click();
      await page.getByRole("menuitem", { name: "Paste transcript" }).click();
      const pasteDialog = page.getByRole("dialog", { name: "Paste transcript" });
      await expect(pasteDialog).toBeVisible();
      await pasteDialog.getByLabel(/Meeting title/).fill("Phase 18 Pasted Transcript Sync");
      await pasteDialog
        .getByLabel(/Transcript text/)
        .fill(
          "[00:01] Dana Fox: Let's finalize the deployment checklist.\n" +
            "[00:11] Omar Ali: Action item: Dana will verify SQLite backup persistence.\n"
        );
      await savePhase18Screenshot(page, "paste-transcript-dialog.png");
      await pasteDialog.getByRole("button", { name: "Create meeting" }).click();
      await page.waitForURL(/\/meetings\/\d+$/);
      createdIds.push(Number(page.url().split("/").pop()));
      await expect(page.getByText("2 turns", { exact: true })).toBeVisible();
      await expect(
        page.getByTestId("notepad-action-items").getByText(/SQLite backup persistence/i)
      ).toBeVisible();

      // 4. Delete all 3 temporary meetings from Library ellipsis menu & verify count returns cleanly to 8
      await page.goto("/meetings");
      for (const tempTitle of [
        "Phase 18 Pasted Transcript Sync",
        "Phase 18 VTT Cue Meeting",
        "Phase 18 Uploaded TXT Sync",
      ]) {
        const card = page.getByRole("article", { name: tempTitle });
        await card
          .getByRole("button", { name: `More actions for ${tempTitle}` })
          .click({ force: true });
        await page.getByRole("menuitem", { name: "Delete meeting" }).click();
        await page.getByRole("button", { name: "Delete meeting" }).click();
        await expect(card).toHaveCount(0);
      }

      await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

      // 5. Mobile Upload dialog check (zero horizontal overflow)
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Open Capture menu" }).click();
      await page.getByRole("menuitem", { name: /Upload transcript/ }).click();
      await expect(page.getByRole("dialog", { name: "Upload transcript" })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        )
      ).toBe(false);
      await savePhase18Screenshot(page, "upload-dialog-mobile-390x844.png");

      expect(consoleErrors).toEqual([]);
    } finally {
      await cleanupMeetings(createdIds);
    }
  });

  test("verifies Manual creation, Metadata & Participant editing, Transcript segment CRUD, Search/Playback/Regen, Cancel & Cascade Delete", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const createdIds: number[] = [];

    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/meetings");

      // 1. Create Manual Meeting -> Empty States
      await page.getByRole("button", { name: "Open Capture menu" }).click();
      await page.getByRole("menuitem", { name: "Create manual meeting" }).click();
      const manualDialog = page.getByRole("dialog", { name: "Create manual meeting" });
      await expect(manualDialog).toBeVisible();
      await manualDialog.getByLabel(/Meeting title/).fill("Phase 18 Manual Architecture Sync");
      await manualDialog.getByLabel("Duration (seconds)").fill("120");
      await manualDialog.getByLabel("Participant 1 name").fill("Elena Vance");
      await manualDialog.getByRole("button", { name: "Add participant" }).click();
      await manualDialog.getByLabel("Participant 2 name").fill("Marcus Cole");
      await savePhase18Screenshot(page, "create-manual-meeting-dialog.png");
      await manualDialog.getByRole("button", { name: "Create meeting" }).click();
      await page.waitForURL(/\/meetings\/\d+$/);
      const manualId = Number(page.url().split("/").pop());
      createdIds.push(manualId);

      await expect(page.getByText("No transcript segments yet")).toBeVisible();
      await expect(
        page.getByText("No summary overview recorded for this meeting.")
      ).toBeVisible();

      // 2. Edit Meeting Metadata & Participants
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Edit meeting & participants" }).click();
      const editDialog = page.getByRole("dialog", { name: /Edit meeting/ });
      await expect(editDialog).toBeVisible();
      await editDialog.getByLabel(/Meeting title/).fill("Phase 18 Renamed Manual Sync");
      await editDialog.getByRole("button", { name: "Add participant" }).click();
      await editDialog.getByLabel("Participant 3 name").fill("Temp Guest");
      await savePhase18Screenshot(page, "edit-meeting-participants-dialog.png");
      await editDialog.getByRole("button", { name: "Save changes" }).click();

      await expect(
        page.getByRole("heading", { name: "Phase 18 Renamed Manual Sync", exact: true })
      ).toBeVisible();

      // 3. Transcript Segment Add, Edit, Reload Persistence
      await page.getByRole("button", { name: "Add first transcript turn" }).click();
      await expect(page.getByTestId("transcript-segment-form")).toBeVisible();
      await page.getByLabel(/Start/).fill("00:05");
      await page.getByLabel(/End/).fill("00:25");
      await page
        .getByLabel(/Dialogue text/)
        .fill("Initial persisted manual transcript turn with searchable keyword zephyr.");
      await page.getByRole("button", { name: "Add segment" }).click();
      await expect(page.getByText("1 turn", { exact: true })).toBeVisible();
      await savePhase18Screenshot(page, "transcript-edit-mode.png");

      await page.getByRole("button", { name: /Edit transcript segment/ }).click();
      await page
        .getByLabel(/Dialogue text/)
        .fill("Updated manual turn mentioning aurora endpoint verification.");
      await page.getByRole("button", { name: "Save segment" }).click();
      await expect(
        page.getByText("Updated manual turn mentioning aurora endpoint verification.")
      ).toBeVisible();

      await page.getByRole("button", { name: "Add turn" }).click();
      await page.getByLabel(/Start/).fill("00:30");
      await page.getByLabel(/End/).fill("00:45");
      await page.getByLabel(/Dialogue text/).fill("Second manual turn for playback sync.");
      await page.getByRole("button", { name: "Add segment" }).click();
      await page.getByRole("button", { name: "Done editing transcript" }).click();

      await page.reload();
      await expect(page.getByText("2 turns", { exact: true })).toBeVisible();
      await expect(
        page.getByText("Updated manual turn mentioning aurora endpoint verification.")
      ).toBeVisible();

      // 4. Phase 15 & Phase 16 consistency on mutated transcript
      await page.getByRole("button", { name: "Search transcript" }).click();
      await page
        .getByRole("searchbox", { name: "Search transcript keywords or phrases" })
        .fill("aurora");
      await expect(page.getByTestId("transcript-search-count")).toHaveText("1/1");
      const matchedTurn = page
        .getByTestId("transcript-search-results")
        .locator("article")
        .first();
      await matchedTurn.locator("p[role='button']").click();
      await expect(
        page.getByRole("contentinfo", { name: "Meeting media player" })
      ).toHaveAttribute("data-playing", "true");
      await expect(matchedTurn).toHaveAttribute("data-active", "true");
      await page.getByRole("button", { name: "Pause playback" }).click();
      await page
        .getByRole("search", { name: "Search within meeting transcript" })
        .getByRole("button", { name: "Close transcript search" })
        .click();

      // 5. Regenerate intelligence after transcript edit & Delete one segment
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Regenerate summary" }).click();
      await page.getByRole("button", { name: "Regenerate", exact: true }).click();
      await expect(page.getByTestId("summary-source-badge")).toHaveText(
        "Generated locally (heuristic)"
      );

      await page.getByRole("button", { name: "Edit transcript" }).click();
      await page.getByRole("button", { name: /Delete transcript segment/ }).last().click();
      await expect(
        page.getByRole("heading", { name: "Delete transcript turn?" })
      ).toBeVisible();
      await page.getByRole("button", { name: "Delete turn" }).click();
      await expect(page.getByText("1 turn", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Done editing transcript" }).click();

      // 6. Verify transcript-referenced speaker lock & eligible participant removal
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Edit meeting & participants" }).click();
      const lockedSpeakerBtn = page
        .getByRole("dialog", { name: /Edit meeting/ })
        .getByRole("button", { name: /locked by transcript/ });
      await expect(lockedSpeakerBtn).toBeDisabled();
      await page
        .getByRole("dialog", { name: /Edit meeting/ })
        .getByRole("button", { name: "Remove participant Temp Guest" })
        .click();
      await page
        .getByRole("dialog", { name: /Edit meeting/ })
        .getByRole("button", { name: "Save changes" })
        .click();

      // 7. Delete Cancel (Light) + Confirmed Cascade Delete (Dark) -> 404 verification
      await page.evaluate(() => {
        localStorage.setItem("ff-theme", "light");
        document.documentElement.dataset.theme = "light";
        document.documentElement.style.colorScheme = "light";
      });
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Delete meeting" }).click();
      await expect(
        page.getByRole("heading", { name: /Delete "Phase 18 Renamed Manual Sync"\?/ })
      ).toBeVisible();
      await savePhase18Screenshot(page, "delete-confirm-light.png");
      await page.getByRole("button", { name: "Cancel" }).click();

      await page.evaluate(() => {
        localStorage.setItem("ff-theme", "dark");
        document.documentElement.dataset.theme = "dark";
        document.documentElement.style.colorScheme = "dark";
      });
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Delete meeting" }).click();
      await savePhase18Screenshot(page, "delete-confirm-dark.png");
      await page.getByRole("button", { name: "Delete meeting" }).click();
      await page.waitForURL(/\/meetings$/);
      await expect(page.getByText("Phase 18 Renamed Manual Sync")).toHaveCount(0);

      expect(consoleErrors).toEqual([]);

      // Intentional 404 verification on deleted meeting URL (expected HTTP 404 console log)
      await page.goto(`/meetings/${manualId}`);
      await expect(page.getByText("Meeting not found")).toBeVisible();
    } finally {
      await cleanupMeetings(createdIds);
    }
  });

  test("handles API failure on meeting edit without falsely closing or reporting success", async ({
    page,
  }) => {
    await page.route("**/api/v1/meetings/1", async (route) => {
      if (route.request().method() === "PATCH") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Simulated edit persistence failure" }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/meetings/1");
    await page.getByRole("button", { name: "Open meeting title menu" }).click();
    await page.getByRole("menuitem", { name: "Edit meeting & participants" }).click();
    const dialog = page.getByRole("dialog", { name: /Edit meeting/ });
    await dialog.getByLabel(/Meeting title/).fill("Unsaved Failure Title");
    await dialog.getByRole("button", { name: "Save changes" }).click();

    await expect(dialog.getByRole("alert")).toContainText(
      "Simulated edit persistence failure"
    );
    await expect(dialog).toBeVisible();
  });
});
