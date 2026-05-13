"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save, Trash2 } from "lucide-react";
import { formatDateKey } from "@/src/lib/date";
import {
  useCreateTask,
  useDeleteTask,
  useTaskDetail,
  useUpdateTask,
} from "@/src/hooks/useTaskCatalog";
import type { Frequency, Task } from "@/src/types";

type FrequencyType = Frequency["type"];

type TaskEditorPageProps = {
  taskId?: string;
};

type TaskFormState = {
  name: string;
  frequencyType: FrequencyType;
  weeklyDays: number[];
  interval: number;
  baseDate: string;
  monthlyDays: number[];
  monthlyWeeks: number[];
  monthlyWeekday: number;
  onceDate: string;
};

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;
const FREQUENCY_OPTIONS: Array<{ type: FrequencyType; label: string }> = [
  { type: "daily", label: "毎日" },
  { type: "weekly", label: "曜日" },
  { type: "everyNDays", label: "N日ごと" },
  { type: "monthlyByDate", label: "毎月日付" },
  { type: "monthlyByWeekday", label: "第N曜日" },
  { type: "once", label: "特定日" },
  { type: "irregular", label: "不定期" },
];
const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => index + 1);
const MONTH_WEEKS = [1, 2, 3, 4, 5];

function createDefaultFormState(): TaskFormState {
  const today = new Date();

  return {
    name: "",
    frequencyType: "daily",
    weeklyDays: [today.getDay()],
    interval: 2,
    baseDate: formatDateKey(today),
    monthlyDays: [today.getDate()],
    monthlyWeeks: [Math.min(5, Math.floor((today.getDate() - 1) / 7) + 1)],
    monthlyWeekday: today.getDay(),
    onceDate: formatDateKey(today),
  };
}

function createFormStateFromTask(task: Task): TaskFormState {
  const defaultState = createDefaultFormState();

  switch (task.frequency.type) {
    case "daily":
      return { ...defaultState, name: task.name, frequencyType: "daily" };
    case "weekly":
      return {
        ...defaultState,
        name: task.name,
        frequencyType: "weekly",
        weeklyDays: task.frequency.daysOfWeek,
      };
    case "everyNDays":
      return {
        ...defaultState,
        name: task.name,
        frequencyType: "everyNDays",
        interval: task.frequency.interval,
        baseDate: task.frequency.baseDate,
      };
    case "monthlyByDate":
      return {
        ...defaultState,
        name: task.name,
        frequencyType: "monthlyByDate",
        monthlyDays: task.frequency.days,
      };
    case "monthlyByWeekday":
      return {
        ...defaultState,
        name: task.name,
        frequencyType: "monthlyByWeekday",
        monthlyWeeks: task.frequency.weeks,
        monthlyWeekday: task.frequency.weekday,
      };
    case "once":
      return {
        ...defaultState,
        name: task.name,
        frequencyType: "once",
        onceDate: task.frequency.date,
      };
    case "irregular":
      return { ...defaultState, name: task.name, frequencyType: "irregular" };
  }
}

function toggleNumber(values: number[], value: number): number[] {
  return values.includes(value)
    ? values.filter((current) => current !== value)
    : [...values, value].sort((a, b) => a - b);
}

function buildFrequency(formState: TaskFormState): {
  frequency: Frequency | null;
  error: string | null;
} {
  switch (formState.frequencyType) {
    case "daily":
      return { frequency: { type: "daily" }, error: null };
    case "weekly":
      if (formState.weeklyDays.length === 0) {
        return { frequency: null, error: "表示する曜日を1つ以上選んでください" };
      }
      return { frequency: { type: "weekly", daysOfWeek: formState.weeklyDays }, error: null };
    case "everyNDays":
      if (!Number.isInteger(formState.interval) || formState.interval < 1 || formState.interval > 30) {
        return { frequency: null, error: "間隔は1〜30日の範囲で入力してください" };
      }
      return {
        frequency: {
          type: "everyNDays",
          interval: formState.interval,
          baseDate: formState.baseDate || formatDateKey(new Date()),
        },
        error: null,
      };
    case "monthlyByDate":
      if (formState.monthlyDays.length === 0) {
        return { frequency: null, error: "日付を1つ以上選んでください" };
      }
      return { frequency: { type: "monthlyByDate", days: formState.monthlyDays }, error: null };
    case "monthlyByWeekday":
      if (formState.monthlyWeeks.length === 0) {
        return { frequency: null, error: "第何週かを1つ以上選んでください" };
      }
      return {
        frequency: {
          type: "monthlyByWeekday",
          weeks: formState.monthlyWeeks,
          weekday: formState.monthlyWeekday,
        },
        error: null,
      };
    case "once":
      if (!formState.onceDate) {
        return { frequency: null, error: "表示する日付を選んでください" };
      }
      return { frequency: { type: "once", date: formState.onceDate }, error: null };
    case "irregular":
      return { frequency: { type: "irregular" }, error: null };
  }
}

export function TaskEditorPage({ taskId }: TaskEditorPageProps) {
  const router = useRouter();
  const isEditing = Boolean(taskId);
  const taskDetail = useTaskDetail(taskId ?? null);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [formState, setFormState] = useState<TaskFormState>(() => createDefaultFormState());
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const loadedTask = taskDetail.task;
    if (!loadedTask) return;

    const timeoutId = window.setTimeout(() => {
      setFormState(createFormStateFromTask(loadedTask));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [taskDetail.task]);

  function updateFormState(nextState: Partial<TaskFormState>) {
    setFormState((current) => ({ ...current, ...nextState }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = formState.name.trim();
    if (!trimmedName) {
      setFormError("タスク名を入力してください");
      return;
    }

    const { frequency, error } = buildFrequency(formState);
    if (!frequency) {
      setFormError(error);
      return;
    }

    if (taskId) {
      const updatedTask = await updateTask.save({ id: taskId, name: trimmedName, frequency });
      if (updatedTask) {
        router.push("/settings/tasks");
      }
      return;
    }

    const createdTask = await createTask.save({ name: trimmedName, frequency });
    if (createdTask) {
      router.push("/settings/tasks");
    }
  }

  async function handleDelete() {
    if (!taskId || !taskDetail.task) return;

    const shouldDelete = window.confirm(`「${taskDetail.task.name}」を削除しますか？`);
    if (!shouldDelete) return;

    const deleted = await deleteTask.remove(taskId);
    if (deleted) {
      router.push("/settings/tasks");
    }
  }

  const visibleError =
    formError ?? taskDetail.error ?? createTask.error ?? updateTask.error ?? deleteTask.error;
  const isSaving = createTask.isSaving || updateTask.isSaving;
  const isBusy = isSaving || deleteTask.isDeleting;

  return (
    <div className="min-h-dvh bg-[#f6f7f2] text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-[#f6f7f2]/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3">
          <Link
            href="/settings/tasks"
            aria-label="タスク一覧へ戻る"
            title="タスク一覧へ戻る"
            className="grid h-11 w-11 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">タスク設定</p>
            <h1 className="text-xl font-semibold leading-7">
              {isEditing ? "タスクを編集" : "新しいタスク"}
            </h1>
          </div>
        </div>
      </header>

      {taskDetail.isLoading ? (
        <main className="mx-auto flex min-h-48 w-full max-w-md items-center justify-center px-4 py-4 text-zinc-500">
          <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
        </main>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)}>
          <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-36 pt-4">
            {visibleError ? (
              <section className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                {visibleError}
              </section>
            ) : null}

            <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <label htmlFor="task-name" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                タスク名
              </label>
              <input
                id="task-name"
                value={formState.name}
                onChange={(event) => updateFormState({ name: event.target.value })}
                maxLength={40}
                placeholder="例: ゴミ出し"
                className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base text-zinc-950 outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">頻度</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {FREQUENCY_OPTIONS.map((option) => (
                  <button
                    key={option.type}
                    type="button"
                    aria-pressed={formState.frequencyType === option.type}
                    onClick={() => updateFormState({ frequencyType: option.type })}
                    className={[
                      "min-h-11 rounded-md border px-3 text-sm font-medium transition",
                      formState.frequencyType === option.type
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200",
                    ].join(" ")}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {formState.frequencyType === "weekly" ? (
                <div className="mt-4">
                  <p className="text-sm text-zinc-500">表示する曜日</p>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {WEEKDAYS.map((weekday, index) => (
                      <button
                        key={weekday}
                        type="button"
                        aria-pressed={formState.weeklyDays.includes(index)}
                        onClick={() =>
                          updateFormState({
                            weeklyDays: toggleNumber(formState.weeklyDays, index),
                          })
                        }
                        className={[
                          "min-h-10 rounded-md border text-sm font-medium transition",
                          formState.weeklyDays.includes(index)
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200",
                        ].join(" ")}
                      >
                        {weekday}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {formState.frequencyType === "everyNDays" ? (
                <div className="mt-4 grid grid-cols-1 gap-4">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    間隔
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={formState.interval}
                        onChange={(event) => updateFormState({ interval: Number(event.target.value) })}
                        className="min-h-12 w-24 rounded-md border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <span className="text-base text-zinc-600 dark:text-zinc-300">日ごと</span>
                    </div>
                  </label>
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    基準日
                    <input
                      type="date"
                      value={formState.baseDate}
                      onChange={(event) => updateFormState({ baseDate: event.target.value })}
                      className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                </div>
              ) : null}

              {formState.frequencyType === "monthlyByDate" ? (
                <div className="mt-4">
                  <p className="text-sm text-zinc-500">表示する日付</p>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {MONTH_DAYS.map((day) => (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={formState.monthlyDays.includes(day)}
                        onClick={() =>
                          updateFormState({
                            monthlyDays: toggleNumber(formState.monthlyDays, day),
                          })
                        }
                        className={[
                          "min-h-10 rounded-md border text-sm font-medium transition",
                          formState.monthlyDays.includes(day)
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200",
                        ].join(" ")}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {formState.frequencyType === "monthlyByWeekday" ? (
                <div className="mt-4 grid grid-cols-1 gap-4">
                  <div>
                    <p className="text-sm text-zinc-500">第何週</p>
                    <div className="mt-2 grid grid-cols-5 gap-1">
                      {MONTH_WEEKS.map((week) => (
                        <button
                          key={week}
                          type="button"
                          aria-pressed={formState.monthlyWeeks.includes(week)}
                          onClick={() =>
                            updateFormState({
                              monthlyWeeks: toggleNumber(formState.monthlyWeeks, week),
                            })
                          }
                          className={[
                            "min-h-10 rounded-md border text-sm font-medium transition",
                            formState.monthlyWeeks.includes(week)
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200",
                          ].join(" ")}
                        >
                          第{week}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    曜日
                    <select
                      value={formState.monthlyWeekday}
                      onChange={(event) => updateFormState({ monthlyWeekday: Number(event.target.value) })}
                      className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
                    >
                      {WEEKDAYS.map((weekday, index) => (
                        <option key={weekday} value={index}>
                          {weekday}曜日
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : null}

              {formState.frequencyType === "once" ? (
                <div className="mt-4">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    表示する日付
                    <input
                      type="date"
                      value={formState.onceDate}
                      onChange={(event) => updateFormState({ onceDate: event.target.value })}
                      className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                </div>
              ) : null}

              {formState.frequencyType === "irregular" ? (
                <p className="mt-4 rounded-md bg-zinc-100 px-3 py-3 text-sm leading-6 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  ホームの「他のタスク」から必要な日にだけ追加できます。追加した時点でチェック済みになります。
                </p>
              ) : null}
            </section>

            {isEditing ? (
              <section className="rounded-md border border-red-200 bg-white p-4 dark:border-red-900 dark:bg-zinc-900">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDelete()}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-4 text-base font-semibold text-red-700 transition hover:bg-red-50 disabled:border-zinc-200 disabled:text-zinc-400 dark:border-red-800 dark:bg-zinc-950 dark:text-red-300 dark:hover:bg-red-950"
                >
                  {deleteTask.isDeleting ? (
                    <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
                  ) : (
                    <Trash2 aria-hidden="true" className="h-5 w-5" />
                  )}
                  <span>削除</span>
                </button>
              </section>
            ) : null}
          </main>

          <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
            <div className="mx-auto flex w-full max-w-md items-center gap-2">
              <Link
                href="/settings/tasks"
                className="flex min-h-12 w-28 items-center justify-center rounded-md border border-zinc-200 bg-white px-4 text-base font-medium text-zinc-700 transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                キャンセル
              </Link>
              <button
                type="submit"
                disabled={isBusy}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-800"
              >
                {isSaving ? (
                  <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
                ) : (
                  <Save aria-hidden="true" className="h-5 w-5" />
                )}
                <span>保存</span>
              </button>
            </div>
          </footer>
        </form>
      )}
    </div>
  );
}
