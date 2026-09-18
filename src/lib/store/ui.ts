import { create } from "zustand";

type MobileTab = "matrix" | "calendar";

export type CalendarView = "day" | "week" | "month";

interface UIState {
  /** Which pane is visible below the lg breakpoint. */
  mobileTab: MobileTab;
  setMobileTab: (tab: MobileTab) => void;
  /** Task currently shown in the slide-over panel (null = closed). */
  selectedTaskId: string | null;
  openTask: (id: string) => void;
  closeTask: () => void;
  /** Bumped by "+ New task" to focus the inbox quick-add input. */
  quickAddFocusToken: number;
  requestQuickAddFocus: () => void;
  /** Calendar state. Anchor is epoch ms (keeps the store serializable). */
  calendarView: CalendarView;
  /** False until the user picks a view — phones default to Day (FR-B1). */
  calendarViewTouched: boolean;
  setCalendarView: (view: CalendarView) => void;
  calendarAnchorMs: number;
  setCalendarAnchor: (ms: number) => void;
  /** Task currently shown in the mobile schedule picker (FR-B4). */
  schedulePickerTaskId: string | null;
  openSchedulePicker: (taskId: string) => void;
  closeSchedulePicker: () => void;
  /** ⌘K command palette (FR-P3). */
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  mobileTab: "matrix",
  setMobileTab: (mobileTab) => set({ mobileTab }),
  selectedTaskId: null,
  openTask: (selectedTaskId) => set({ selectedTaskId }),
  closeTask: () => set({ selectedTaskId: null }),
  quickAddFocusToken: 0,
  requestQuickAddFocus: () =>
    set((state) => ({
      mobileTab: "matrix",
      quickAddFocusToken: state.quickAddFocusToken + 1,
    })),
  calendarView: "week",
  calendarViewTouched: false,
  setCalendarView: (calendarView) =>
    set({ calendarView, calendarViewTouched: true }),
  calendarAnchorMs: Date.now(),
  setCalendarAnchor: (calendarAnchorMs) => set({ calendarAnchorMs }),
  schedulePickerTaskId: null,
  openSchedulePicker: (schedulePickerTaskId) => set({ schedulePickerTaskId }),
  closeSchedulePicker: () => set({ schedulePickerTaskId: null }),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
}));
