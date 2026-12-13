import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const API_BASE = "http://127.0.0.1:8000/api/v1";
const SCREENSHOT_DIR = process.env.FF_VERIFY_SCREENSHOT_DIR;

async function savePhase17Screenshot(page: Page, filename: string) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.waitForTimeout(220);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
    caret: "initial",
  });
}

test.describe("Phase 17 Persistent Summary Editing, Regeneration & Action Item Management", () => {
  test("verifies persistent summary editing, heuristic regeneration, Notepad tasks CRUD, and cross-meeting Task Manager against real SQLite API without altering seeded data", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // Create an isolated temporary meeting via real backend API so the 8 original seeded meetings & 42 tasks stay untouched
    const importResp = await request.post(`${API_BASE}/meetings/import/text`, {
      data: {
        title: "Phase 17 E2E Verification Sync",
        meeting_date: "2026-12-13T09:00:00Z",
        transcript_text:
          "[00:01] Alex Morgan: Today we need to finalize the quarterly security checklist.\n" +
          "[00:12] Jordan Taylor: I will send the updated vendor questionnaire by Friday.\n" +
          "[00:25] Alex Morgan: Action item: verify backup restoration logs before release.\n",
      },
    });
    expect(importResp.status()).toBe(201);
    const tempMeeting = (await importResp.json()) as {
      id: number;
      title: string;
      participants: Array<{ id: number; name: string }>;
      action_items: Array<{ id: number; description: string }>;
    };
    const tempMeetingId = tempMeeting.id;

    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/meetings/${tempMeetingId}`);
      await expect(
        page.getByRole("heading", { name: "Phase 17 E2E Verification Sync", exact: true })
      ).toBeVisible();

      // Advance playback slightly to prove summary & task mutations do NOT reset playback position
      const slider = page.getByRole("slider", { name: "Seek playback position" });
      await slider.fill("12000");
      expect(Number(await slider.inputValue())).toBe(12000);

      // 1. Summary Editing: open edit, dirty guard on Cancel, validation, Save -> source="manual", persist across reload
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await expect(page.getByTestId("summary-edit-form")).toBeVisible();
      await savePhase17Screenshot(page, "summary-edit-mode.png");

      const overviewBox = page.getByRole("textbox", { name: "Overview" });
      const notesBox = page.getByRole("textbox", { name: "Notes" });
      await overviewBox.fill("Temporary unsaved draft");
      await page.getByRole("button", { name: "Cancel" }).click();
      await expect(
        page.getByRole("heading", { name: "Discard unsaved summary edits?" })
      ).toBeVisible();
      await page.getByRole("button", { name: "Keep editing" }).click();

      // Empty validation guard
      await overviewBox.fill("   ");
      await notesBox.fill("   ");
      await page.getByRole("button", { name: "Save summary" }).click();
      await expect(
        page.getByText("Provide a non-empty overview or structured notes before saving.")
      ).toBeVisible();

      // Save real manual summary & notes (verifying safe rendering without raw HTML)
      const manualOverview =
        "Team aligned on quarterly security checklist and vendor questionnaire delivery.";
      const manualNotes =
        "## Manual Decisions\n- **Security:** Verify backup logs before release\n- Owner: `Jordan Taylor`";
      await overviewBox.fill(manualOverview);
      await notesBox.fill(manualNotes);
      await page.getByRole("button", { name: "Save summary" }).click();

      await expect(page.getByTestId("summary-edit-form")).toHaveCount(0);
      await expect(page.getByTestId("summary-source-badge")).toHaveText("Edited manually");
      await expect(page.getByText(manualOverview)).toBeVisible();
      // Confirm playback position was NOT reset by summary edit!
      expect(Number(await slider.inputValue())).toBe(12000);
      await savePhase17Screenshot(page, "summary-edited-manual.png");

      // Create & customize a meeting task BEFORE regeneration to verify regeneration preserves existing action items!
      await page.getByRole("button", { name: "Add task" }).click();
      await expect(page.getByRole("heading", { name: "New task" })).toBeVisible();
      await savePhase17Screenshot(page, "notepad-new-task-modal.png");

      await page.getByLabel(/Description/).fill("Verify staging database snapshot restore");
      await page.getByLabel("Due date").fill("2026-12-22");
      const assigneeSelect = page.getByLabel("Assignee");
      const jordanParticipant = tempMeeting.participants.find(
        (p) => p.name === "Jordan Taylor"
      );
      expect(jordanParticipant).toBeTruthy();
      await assigneeSelect.selectOption(String(jordanParticipant!.id));
      await page.getByRole("button", { name: "Create task" }).click();

      const actionSection = page.getByTestId("notepad-action-items");
      await expect(
        actionSection.getByText("Verify staging database snapshot restore")
      ).toBeVisible();

      // Reload & confirm manual summary AND created task persisted in SQLite
      await page.reload();
      await expect(page.getByTestId("summary-source-badge")).toHaveText("Edited manually");
      await expect(page.getByText(manualOverview)).toBeVisible();
      await expect(
        page.getByTestId("notepad-action-items").getByText("Verify staging database snapshot restore")
      ).toBeVisible();

      // Complete the created task inside Notepad, then verify Regeneration preserves completion, due date, and assignee!
      const createdTaskRow = page
        .getByTestId("notepad-action-items")
        .locator("li", { hasText: "Verify staging database snapshot restore" });
      await createdTaskRow.getByRole("checkbox").click();
      await expect(createdTaskRow).toHaveAttribute("data-completed", "true");
      await savePhase17Screenshot(page, "notepad-tasks-completed-reopened.png");

      // 2. Intelligence Regeneration via Header 3-dot menu -> explicit confirmation dialog -> replaces summary while keeping task!
      await page.getByRole("button", { name: "Open meeting title menu" }).click();
      await page.getByRole("menuitem", { name: "Regenerate summary" }).click();
      await expect(
        page.getByRole("heading", { name: "Regenerate summary, topics, and chapters?" })
      ).toBeVisible();
      await savePhase17Screenshot(page, "regenerate-confirm-dialog.png");

      await page.getByRole("button", { name: "Regenerate", exact: true }).click();
      await expect(page.getByTestId("summary-source-badge")).toHaveText(
        "Generated locally (heuristic)"
      );
      await expect(page.getByText(manualOverview)).toHaveCount(0);
      await expect(createdTaskRow).toHaveAttribute("data-completed", "true");
      await expect(createdTaskRow.getByText("Jordan Taylor")).toBeVisible();
      await expect(createdTaskRow.getByText("Due 2026-12-22")).toBeVisible();

      // Edit Task in Notepad: reopen (`To do`), clear due date -> null, unassign -> null, update text
      await createdTaskRow
        .getByRole("button", { name: /Edit task/ })
        .click({ force: true });
      await expect(page.getByRole("heading", { name: "Edit task" })).toBeVisible();
      await savePhase17Screenshot(page, "notepad-edit-task-modal.png");

      await page.getByLabel(/Description/).fill("Verify production backup restore logs");
      await page.getByLabel("Status").selectOption("todo");
      await page.getByRole("button", { name: "Clear", exact: true }).click();
      await page.getByLabel("Assignee").selectOption("");
      await page.getByRole("button", { name: "Save changes" }).click();

      const updatedRow = page
        .getByTestId("notepad-action-items")
        .locator("li", { hasText: "Verify production backup restore logs" });
      await expect(updatedRow).toHaveAttribute("data-completed", "false");
      await expect(updatedRow.getByText("Unassigned")).toBeVisible();
      await expect(updatedRow.getByText(/Due /)).toHaveCount(0);

      // 3. Cross-Meeting Task Manager (`/tasks`) synchronization & grouping
      await page.goto("/tasks");
      await expect(page.getByTestId("tasks-grouped-feed")).toBeVisible();
      // Shows tasks across seeded meetings + our temporary task (>= 43 total)
      const totalBadgeText = await page.getByTestId("tasks-total-count").textContent();
      const totalTasksCount = Number.parseInt(totalBadgeText ?? "0", 10);
      expect(totalTasksCount).toBeGreaterThanOrEqual(43);

      // Verify our newly edited Notepad task appears at the top of Task Manager
      const feedTaskRow = page
        .getByTestId("tasks-grouped-feed")
        .locator("li", { hasText: "Verify production backup restore logs" });
      await expect(feedTaskRow).toBeVisible();
      await expect(feedTaskRow.getByRole("link", { name: "Phase 17 E2E Verification Sync" })).toBeVisible();
      await savePhase17Screenshot(page, "tasks-manager-all-dark.png");

      // My Tasks tab honestly explains demo workspace identity without faking cross-meeting IDs
      await page.getByRole("tab", { name: "My Tasks" }).click();
      await expect(page.getByTestId("my-tasks-unavailable")).toBeVisible();
      await page.getByRole("button", { name: "View All Tasks" }).click();
      await expect(page.getByTestId("tasks-grouped-feed")).toBeVisible();

      // Group by Status & Group by Source (`26-task-grouping.webp`)
      await page.getByRole("button", { name: /Group by/ }).click();
      await page.getByRole("menuitem", { name: "Status" }).click();
      await expect(page.getByRole("heading", { name: "To do" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
      await savePhase17Screenshot(page, "tasks-manager-grouped-status.png");

      await page.getByRole("button", { name: /Group by/ }).click();
      await page.getByRole("menuitem", { name: "Source" }).click();
      await expect(page.getByRole("heading", { name: "Seeded meeting" })).toBeVisible();
      await savePhase17Screenshot(page, "tasks-manager-grouped-source.png");

      // Create new task directly from Task Manager targeting tempMeetingId
      await page.getByRole("button", { name: "New task" }).click();
      await expect(page.getByRole("heading", { name: "New task" })).toBeVisible();
      const newTaskDialog = page.getByRole("dialog");
      await newTaskDialog.getByLabel(/Meeting/).selectOption(String(tempMeetingId));
      await newTaskDialog
        .getByLabel(/Description/)
        .fill("Task created from global Task Manager");
      await savePhase17Screenshot(page, "tasks-manager-new-task-modal.png");
      await page.getByRole("button", { name: "Create task" }).click();

      const globalTaskRow = page
        .getByTestId("tasks-grouped-feed")
        .locator("li", { hasText: "Task created from global Task Manager" });
      await expect(globalTaskRow).toBeVisible();

      // Toggle completion in Task Manager & verify it stays synchronized when returning to Notepad
      await globalTaskRow.getByRole("checkbox").click();
      await expect(globalTaskRow).toHaveAttribute("data-completed", "true");

      // Light theme & Mobile 390x844 captures of Task Manager
      await page.evaluate(() => {
        localStorage.setItem("ff-theme", "light");
        document.documentElement.dataset.theme = "light";
        document.documentElement.style.colorScheme = "light";
      });
      await savePhase17Screenshot(page, "tasks-manager-light-1440x900.png");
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
      await savePhase17Screenshot(page, "tasks-manager-mobile-390x844.png");
      await page.setViewportSize({ width: 1440, height: 900 });

      // Delete the global task with ConfirmDialog
      await globalTaskRow.getByRole("button", { name: /Delete task/ }).click({ force: true });
      await expect(page.getByRole("heading", { name: "Delete action item?" })).toBeVisible();
      await page.getByRole("button", { name: "Delete task" }).click();
      await expect(globalTaskRow).toHaveCount(0);

      // Navigate back to Notepad via parent meeting link & verify task deletion + edit synced
      await page
        .getByTestId("tasks-grouped-feed")
        .locator("li", { hasText: "Verify production backup restore logs" })
        .getByRole("link", { name: "Phase 17 E2E Verification Sync" })
        .click();
      await expect(page).toHaveURL(new RegExp(`/meetings/${tempMeetingId}$`));
      await expect(
        page.getByTestId("notepad-action-items").getByText("Verify production backup restore logs")
      ).toBeVisible();
      await expect(
        page.getByTestId("notepad-action-items").getByText("Task created from global Task Manager")
      ).toHaveCount(0);

      expect(consoleErrors).toEqual([]);
    } finally {
      // Clean up temporary meeting cleanly so original 8 seeded meetings & 42 tasks stay intact
      await request.delete(`${API_BASE}/meetings/${tempMeetingId}`);
    }
  });

  test("preserves user draft edits and surfaces error message when summary update API fails", async ({
    page,
  }) => {
    await page.route("**/api/v1/meetings/1/summary", async (route) => {
      if (route.request().method() === "PATCH") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Simulated database write error" }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/meetings/1");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    const overviewBox = page.getByRole("textbox", { name: "Overview" });
    await overviewBox.fill("Draft that must stay preserved on error");
    await page.getByRole("button", { name: "Save summary" }).click();

    await expect(
      page.getByTestId("summary-edit-form").getByRole("alert")
    ).toContainText("Simulated database write error");
    await expect(page.getByTestId("summary-edit-form")).toBeVisible();
    await expect(overviewBox).toHaveValue("Draft that must stay preserved on error");
  });
});
