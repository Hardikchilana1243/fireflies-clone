"use client";

/**
 * Non-sensitive UI preference tracking whether the evaluator entered or exited
 * the demo view. Never treated as authentication or used to block workspace routes.
 */
export const DEMO_SESSION_STORAGE_KEY = "ff_demo_session_mode";

export type DemoSessionMode = "active" | "exited";

export function getDemoSessionMode(): DemoSessionMode {
  if (typeof window === "undefined") return "active";
  try {
    const val = window.localStorage.getItem(DEMO_SESSION_STORAGE_KEY);
    return val === "exited" ? "exited" : "active";
  } catch {
    return "active";
  }
}

export function enterDemoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_SESSION_STORAGE_KEY, "active");
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export function exitDemoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_SESSION_STORAGE_KEY, "exited");
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}
