import { format, subDays } from "date-fns";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function formatDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function getOperationalDate(
  resetTime: string,
  now: Date = new Date(),
): string {
  const [hours, minutes] = resetTime.split(":").map(Number);
  const resetBoundary = new Date(now);
  resetBoundary.setHours(hours, minutes, 0, 0);

  return formatDateKey(now < resetBoundary ? subDays(now, 1) : now);
}

export function formatJapaneseDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${format(date, "M月d日")}(${WEEKDAYS[date.getDay()]})`;
}
