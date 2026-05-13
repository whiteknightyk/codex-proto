export interface Task {
  id: string;
  name: string;
  frequency: Frequency;
  displayOrder: number;
  isEnabled: boolean;
  reminderEnabled: boolean;
  reminderTime: string | null;
  reminderText: string | null;
  createdAt: string;
  updatedAt: string;
}

export type Frequency =
  | { type: "daily" }
  | { type: "weekly"; daysOfWeek: number[] }
  | { type: "everyNDays"; interval: number; baseDate: string }
  | { type: "monthlyByDate"; days: number[] }
  | { type: "monthlyByWeekday"; weeks: number[]; weekday: number }
  | { type: "once"; date: string }
  | { type: "irregular" };

export interface DailyState {
  date: string;
  checkedTaskIds: string[];
  addedIrregularTaskIds: string[];
  messageSentAt: string | null;
}

export interface Template {
  id: string;
  name: string;
  header: string;
  taskLineFormat: string;
  footerAllDone: string;
  footerPartial: string;
  isActive: boolean;
}

export interface AppSettings {
  resetTime: string;
  sendReminderEnabled: boolean;
  sendReminderTime: string;
  irregularSectionDefaultOpen: boolean;
  activeTemplateId: string;
  theme: "light" | "dark" | "system";
}

export type StoredSettings = AppSettings & {
  key: "default";
};
