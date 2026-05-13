import { differenceInCalendarDays, lastDayOfMonth, parseISO } from "date-fns";
import { formatDateKey } from "@/src/lib/date";
import type { Frequency } from "@/src/types";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function shouldDisplayOnDate(
  frequency: Frequency,
  targetDate: Date,
): boolean {
  switch (frequency.type) {
    case "daily":
      return true;
    case "weekly":
      return frequency.daysOfWeek.includes(targetDate.getDay());
    case "everyNDays": {
      if (frequency.interval <= 0) return false;
      const baseDate = parseISO(frequency.baseDate);
      const elapsedDays = differenceInCalendarDays(targetDate, baseDate);
      return elapsedDays >= 0 && elapsedDays % frequency.interval === 0;
    }
    case "monthlyByDate": {
      const lastDay = lastDayOfMonth(targetDate).getDate();
      const targetDay = targetDate.getDate();
      return frequency.days.some((day) => Math.min(day, lastDay) === targetDay);
    }
    case "monthlyByWeekday": {
      if (targetDate.getDay() !== frequency.weekday) return false;
      const weekOfMonth = Math.floor((targetDate.getDate() - 1) / 7) + 1;
      return frequency.weeks.includes(weekOfMonth);
    }
    case "once":
      return formatDateKey(targetDate) === frequency.date;
    case "irregular":
      return false;
  }
}

export function describeFrequency(frequency: Frequency): string {
  switch (frequency.type) {
    case "daily":
      return "毎日";
    case "weekly":
      return `毎週 ${frequency.daysOfWeek
        .map((day) => WEEKDAYS[day])
        .join("・")}`;
    case "everyNDays":
      return `${frequency.interval}日ごと`;
    case "monthlyByDate":
      return `毎月 ${frequency.days.map((day) => `${day}日`).join("・")}`;
    case "monthlyByWeekday":
      return `毎月 ${frequency.weeks
        .map((week) => `第${week}`)
        .join("・")}${WEEKDAYS[frequency.weekday]}曜`;
    case "once":
      return `${frequency.date}のみ`;
    case "irregular":
      return "不定期";
  }
}
