import { create } from "zustand";
import { STORAGE_NOTICE_KEY, STORAGE_NOTICE_VERSION } from "@/lib/browser-storage";

type StorageNoticeState = {
  acknowledged: boolean;
  detailsOpen: boolean;
  acknowledge: () => void;
  openDetails: () => void;
  closeDetails: () => void;
  syncFromStorage: () => void;
};

// Read and written by hand instead of with zustand's persist middleware: persist
// writes on every state change, but this key must only be written when the user
// dismisses the notice.
const readAcknowledged = () => {
  try {
    return window.localStorage.getItem(STORAGE_NOTICE_KEY) === STORAGE_NOTICE_VERSION;
  } catch {
    return false;
  }
};

export const useStorageNotice = create<StorageNoticeState>()((set) => ({
  acknowledged: readAcknowledged(),
  detailsOpen: false,
  acknowledge: () => {
    try {
      window.localStorage.setItem(STORAGE_NOTICE_KEY, STORAGE_NOTICE_VERSION);
    } catch {
      // Storage can be blocked by the browser; hide the notice for this visit anyway.
    }
    set({ acknowledged: true, detailsOpen: false });
  },
  openDetails: () => set({ detailsOpen: true }),
  closeDetails: () => set({ detailsOpen: false }),
  syncFromStorage: () => set({ acknowledged: readAcknowledged() }),
}));
