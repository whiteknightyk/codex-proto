"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Loader2, Save } from "lucide-react";
import { useSettingsEditor } from "@/src/hooks/useAppSettings";

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function NotificationSettingsPage() {
  const router = useRouter();
  const { settings, error, isLoading, isSaving, save } = useSettingsEditor();
  const [sendReminderEnabled, setSendReminderEnabled] = useState(false);
  const [sendReminderTime, setSendReminderTime] = useState("20:00");
  const [resetTime, setResetTime] = useState("04:00");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;

    const timeoutId = window.setTimeout(() => {
      setSendReminderEnabled(settings.sendReminderEnabled);
      setSendReminderTime(settings.sendReminderTime);
      setResetTime(settings.resetTime);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [settings]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!isValidTime(sendReminderTime)) {
      setFormError("リマインダー時刻はHH:MM形式で入力してください");
      return;
    }
    if (!isValidTime(resetTime)) {
      setFormError("日付リセット時刻はHH:MM形式で入力してください");
      return;
    }

    const saved = await save({
      sendReminderEnabled,
      sendReminderTime,
      resetTime,
    });
    if (saved) {
      router.push("/settings");
    }
  }

  const visibleError = formError ?? error;

  return (
    <div className="min-h-dvh bg-[#f6f7f2] text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-[#f6f7f2]/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3">
          <Link
            href="/settings"
            aria-label="設定へ戻る"
            title="設定へ戻る"
            className="grid h-11 w-11 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">設定</p>
            <h1 className="text-xl font-semibold leading-7">通知</h1>
          </div>
        </div>
      </header>

      {isLoading ? (
        <main className="mx-auto flex min-h-48 w-full max-w-md items-center justify-center px-4 py-4 text-zinc-500">
          <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
        </main>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)}>
          <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-28 pt-4">
            {visibleError ? (
              <section className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                {visibleError}
              </section>
            ) : null}

            <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <label className="flex min-h-12 items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-base font-medium">
                  <Bell aria-hidden="true" className="h-5 w-5 text-emerald-700" />
                  報告リマインダー
                </span>
                <input
                  type="checkbox"
                  checked={sendReminderEnabled}
                  onChange={(event) => setSendReminderEnabled(event.target.checked)}
                  className="h-6 w-6 accent-emerald-600"
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                リマインダー時刻
                <input
                  type="time"
                  value={sendReminderTime}
                  onChange={(event) => setSendReminderTime(event.target.value)}
                  disabled={!sendReminderEnabled}
                  className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none transition focus:border-emerald-500 disabled:bg-zinc-100 disabled:text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:disabled:bg-zinc-900"
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                日付リセット時刻
                <input
                  type="time"
                  value={resetTime}
                  onChange={(event) => setResetTime(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
            </section>
          </main>

          <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
            <div className="mx-auto flex w-full max-w-md items-center gap-2">
              <Link
                href="/settings"
                className="flex min-h-12 w-28 items-center justify-center rounded-md border border-zinc-200 bg-white px-4 text-base font-medium text-zinc-700 transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                キャンセル
              </Link>
              <button
                type="submit"
                disabled={isSaving}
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
