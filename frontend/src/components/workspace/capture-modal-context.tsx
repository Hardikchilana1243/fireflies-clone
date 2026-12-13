"use client";

import * as React from "react";
import {
  CreateManualMeetingDialog,
  PasteTranscriptDialog,
  UploadTranscriptDialog,
} from "@/features/meetings/components/capture-dialogs";
import { toLocalDateTimeInput } from "@/features/meetings/utils/datetime-local";
import type { CaptureActionType } from "./capture-menu";

interface CaptureModalContextValue {
  openCaptureModal: (action: CaptureActionType) => void;
}

const CaptureModalContext = React.createContext<CaptureModalContextValue>({
  openCaptureModal: () => {},
});

/** Allows empty states (`MeetingsLibrary`, `Uploads`, `CaptureMenu`) across the workspace to open Capture dialogs cleanly. */
export function useCaptureModal() {
  return React.useContext(CaptureModalContext);
}

/** Provides Upload Transcript, Paste Transcript, and Create Manual Meeting dialogs across the workspace shell. */
export function CaptureModalProvider({ children }: { children: React.ReactNode }) {
  const [modalState, setModalState] = React.useState<{
    action: CaptureActionType | null;
    sessionKey: number;
    defaultDateLocal: string;
  }>({ action: null, sessionKey: 0, defaultDateLocal: "" });

  const openCaptureModal = React.useCallback((action: CaptureActionType) => {
    setModalState((prev) => ({
      action,
      sessionKey: prev.sessionKey + 1,
      defaultDateLocal: toLocalDateTimeInput(),
    }));
  }, []);

  const closeModal = () =>
    setModalState((prev) => ({ ...prev, action: null }));

  return (
    <CaptureModalContext.Provider value={{ openCaptureModal }}>
      {children}

      <UploadTranscriptDialog
        open={modalState.action === "upload"}
        sessionKey={modalState.sessionKey}
        defaultDateLocal={modalState.defaultDateLocal}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      />
      <PasteTranscriptDialog
        open={modalState.action === "paste"}
        sessionKey={modalState.sessionKey}
        defaultDateLocal={modalState.defaultDateLocal}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      />
      <CreateManualMeetingDialog
        open={modalState.action === "manual"}
        sessionKey={modalState.sessionKey}
        defaultDateLocal={modalState.defaultDateLocal}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      />
    </CaptureModalContext.Provider>
  );
}
