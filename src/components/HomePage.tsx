"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Share2,
  X,
} from "lucide-react";
import { TaskRow } from "@/src/components/TaskRow";
import { formatDateKey, formatJapaneseDate, parseDateKey } from "@/src/lib/date";
import { useTaskReportApp } from "@/src/hooks/useTaskReportApp";

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 古い環境向けのフォールバックへ進む。
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

function getMinutesOfDay(time: string): number | null {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;

  return hours * 60 + minutes;
}

function isReminderDue(
  now: Date,
  operationalDate: string | null,
  reminderTime: string,
  resetTime: string,
): boolean {
  if (!operationalDate) return false;

  const reminderMinutes = getMinutesOfDay(reminderTime);
  const resetMinutes = getMinutesOfDay(resetTime);
  if (reminderMinutes === null || resetMinutes === null) return false;

  const dueAt = parseDateKey(operationalDate);
  if (reminderMinutes < resetMinutes) {
    dueAt.setDate(dueAt.getDate() + 1);
  }
  dueAt.setHours(Math.floor(reminderMinutes / 60), reminderMinutes % 60, 0, 0);

  return now >= dueAt;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

type CalendarPickerProps = {
  selectedDate: string | null;
  operationalDate: string | null;
  onSelectDate: (date: Date) => void;
  onSelectToday: () => void;
};

function CalendarPicker({
  selectedDate,
  operationalDate,
  onSelectDate,
  onSelectToday,
}: CalendarPickerProps) {
  const selectedDateObject = selectedDate ? parseDateKey(selectedDate) : new Date();
  const operationalDateObject = operationalDate ? parseDateKey(operationalDate) : new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(selectedDateObject));
  const monthStart = startOfMonth(visibleMonth);
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 0 }),
    end: endOfWeek(endOfMonth(monthStart), { weekStartsOn: 0 }),
  });

  useEffect(() => {
    if (!selectedDate) return;

    const timeoutId = window.setTimeout(() => {
      setVisibleMonth(startOfMonth(parseDateKey(selectedDate)));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [selectedDate]);

  return (
    <section className="rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="前の月"
          title="前の月"
          onClick={() => setVisibleMonth((current) => subMonths(current, 1))}
          className="grid h-10 w-10 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-lg font-semibold">{format(monthStart, "yyyy年M月")}</p>
          <button
            type="button"
            onClick={onSelectToday}
            className="mt-1 min-h-8 rounded-md border border-zinc-200 px-3 text-sm text-zinc-600 transition hover:border-emerald-300 dark:border-zinc-800 dark:text-zinc-300"
          >
            今日へ
          </button>
        </div>
        <button
          type="button"
          aria-label="次の月"
          title="次の月"
          onClick={() => setVisibleMonth((current) => addMonths(current, 1))}
          className="grid h-10 w-10 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-medium text-zinc-500">
        {WEEKDAYS.map((weekday) => (
          <div key={weekday} className="py-1">
            {weekday}
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {calendarDays.map((date) => {
          const dateKey = formatDateKey(date);
          const isSelected = selectedDate ? dateKey === selectedDate : false;
          const isOperationalToday = operationalDate
            ? dateKey === formatDateKey(operationalDateObject)
            : false;
          const isCurrentMonth = isSameMonth(date, monthStart);

          return (
            <button
              key={dateKey}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDate(date)}
              className={[
                "aspect-square min-h-11 rounded-md border text-sm font-semibold transition",
                isSelected
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-zinc-100 bg-white text-zinc-800 hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100",
                !isCurrentMonth && !isSelected ? "text-zinc-300 dark:text-zinc-600" : "",
                isOperationalToday && !isSelected ? "ring-2 ring-emerald-300" : "",
              ].join(" ")}
            >
              {format(date, "d")}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HomePage() {
  const {
    visibleTasks,
    checkedTasks,
    todayTasks,
    irregularTasks,
    message,
    error,
    isLoading,
    selectedDate,
    operationalDate,
    messageSentAt,
    settings,
    reload,
    selectDate,
    selectToday,
    toggleTask,
    addIrregularTask,
    markMessageSent,
  } = useTaskReportApp();
  const [notice, setNotice] = useState<string | null>(null);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [isReminderDismissed, setIsReminderDismissed] = useState(false);

  useEffect(() => {
    if (!notice) return;

    const timeoutId = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, []);

  const checkedCount = checkedTasks.length;
  const canCreateMessage = checkedCount > 0 && message.length > 0;
  const dateLabel = selectedDate ? formatJapaneseDate(selectedDate) : "";
  const remainingCount = todayTasks.length - checkedCount;
  const shouldShowReminder =
    Boolean(settings?.sendReminderEnabled) &&
    selectedDate === operationalDate &&
    !messageSentAt &&
    remainingCount > 0 &&
    !isReminderDismissed &&
    isReminderDue(
      now,
      operationalDate,
      settings?.sendReminderTime ?? "20:00",
      settings?.resetTime ?? "04:00",
    );

  async function handleCopy() {
    if (!canCreateMessage) return;

    const copied = await copyTextToClipboard(message);
    if (copied) {
      await markMessageSent();
      setManualCopyText(null);
      setNotice("コピーしました");
      return;
    }

    setManualCopyText(message);
    setNotice("下の文面を選択してコピーしてください");
  }

  async function handleShare() {
    if (!canCreateMessage || isSending) return;

    setIsSending(true);
    try {
      if (navigator.share) {
        try {
          await navigator.share({ text: message });
          await markMessageSent();
          setNotice("共有しました");
          return;
        } catch (caughtError) {
          if (caughtError instanceof Error && caughtError.name === "AbortError") {
            return;
          }
          throw caughtError;
        }
      }

      await handleCopy();
    } catch {
      setManualCopyText(message);
      setNotice("共有できませんでした。文面をコピーしてください");
    } finally {
      setIsSending(false);
    }
  }

  function handleToggleTask(taskId: string) {
    void toggleTask(taskId);
    if ("vibrate" in navigator) {
      navigator.vibrate(10);
    }
  }

  function handleAddIrregularTask(taskId: string) {
    void addIrregularTask(taskId);
    if ("vibrate" in navigator) {
      navigator.vibrate(10);
    }
  }

  return (
    <div className="min-h-dvh bg-[#f6f7f2] text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-[#f6f7f2]/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 py-3">
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">選択中の日付</p>
            <h1 className="text-xl font-semibold leading-7">{dateLabel || "読み込み中"}</h1>
          </div>
          <Link
            href="/settings"
            aria-label="設定"
            title="設定"
            className="grid h-11 w-11 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <Settings aria-hidden="true" className="h-5 w-5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-36 pt-4">
        <CalendarPicker
          selectedDate={selectedDate}
          operationalDate={operationalDate}
          onSelectDate={selectDate}
          onSelectToday={selectToday}
        />

        {shouldShowReminder ? (
          <section className="rounded-md border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <div className="flex items-start gap-3">
              <Bell aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">報告リマインダー</p>
                <p className="mt-1 text-sm leading-6">未完了のタスクが{remainingCount}件あります</p>
              </div>
              <button
                type="button"
                aria-label="閉じる"
                title="閉じる"
                onClick={() => setIsReminderDismissed(true)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-amber-200 bg-white text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </section>
        ) : null}

        {error ? (
          <section className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
            <div className="flex items-start justify-between gap-3">
              <p>{error}</p>
              <button
                type="button"
                aria-label="再読み込み"
                title="再読み込み"
                onClick={() => void reload()}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-red-200 bg-white text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
              >
                <RefreshCw aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </section>
        ) : null}

        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center text-zinc-500">
            <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-2">
              {visibleTasks.length > 0 ? (
                visibleTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    isChecked={checkedTasks.some((checkedTask) => checkedTask.id === task.id)}
                    onToggle={handleToggleTask}
                  />
                ))
              ) : (
                <div className="rounded-md border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                  この日のタスクはありません
                </div>
              )}
            </section>

            <details
              open={settings?.irregularSectionDefaultOpen}
              className="group rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-base font-medium">
                <span>他のタスク</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-5 w-5 text-zinc-500 transition group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-zinc-100 px-3 py-3 dark:border-zinc-800">
                {irregularTasks.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {irregularTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleAddIrregularTask(task.id)}
                        className="flex min-h-12 items-center gap-3 rounded-md border border-zinc-200 bg-[#fbfcf8] px-3 py-2 text-left text-base transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-emerald-700"
                      >
                        <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
                        <span>{task.name}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="px-1 py-2 text-sm text-zinc-500">追加できるタスクはありません</p>
                )}
              </div>
            </details>

            {canCreateMessage ? (
              <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                  <span>文面プレビュー</span>
                </div>
                <pre className="whitespace-pre-wrap break-words font-sans text-base leading-7 text-zinc-900 dark:text-zinc-100">
                  {message}
                </pre>
              </section>
            ) : null}

            {manualCopyText ? (
              <textarea
                readOnly
                value={manualCopyText}
                className="min-h-36 rounded-md border border-amber-300 bg-amber-50 p-3 text-base leading-7 text-zinc-950 outline-none focus:border-amber-500 dark:border-amber-700 dark:bg-amber-950 dark:text-zinc-50"
              />
            ) : null}
          </>
        )}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-md items-center gap-2">
          <button
            type="button"
            disabled={!canCreateMessage || isSending}
            onClick={() => void handleShare()}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-800"
          >
            {isSending ? (
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="h-5 w-5" />
            )}
            <span>文面を作成</span>
          </button>
          <button
            type="button"
            aria-label="コピー"
            title="コピー"
            disabled={!canCreateMessage}
            onClick={() => void handleCopy()}
            className="grid h-12 w-12 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition hover:border-emerald-300 disabled:bg-zinc-100 disabled:text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:disabled:bg-zinc-900 dark:disabled:text-zinc-700"
          >
            <Copy aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="共有"
            title="共有"
            disabled={!canCreateMessage || isSending}
            onClick={() => void handleShare()}
            className="grid h-12 w-12 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition hover:border-emerald-300 disabled:bg-zinc-100 disabled:text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:disabled:bg-zinc-900 dark:disabled:text-zinc-700"
          >
            <Share2 aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="mx-auto mt-2 flex w-full max-w-md items-center justify-between text-xs text-zinc-500">
          <span>
            {checkedCount}/{todayTasks.length} 完了
          </span>
          <span>{messageSentAt ? "送信済み" : "未送信"}</span>
        </div>
      </footer>

      {notice ? (
        <div className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-md rounded-md border border-zinc-200 bg-zinc-950 px-4 py-3 text-center text-sm text-white shadow-lg dark:border-zinc-700">
          {notice}
        </div>
      ) : null}
    </div>
  );
}
