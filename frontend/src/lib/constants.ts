export const APP_NAME = "Fireflies.ai Clone";
export const APP_TAGLINE = "Meeting Notes & Transcription Platform (Unofficial Clone)";
export const CURRENT_PHASE = "Phase 2 — Backend Configuration & Database Foundation";

const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");
