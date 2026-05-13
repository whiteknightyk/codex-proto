import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  FileText,
  ListTodo,
  Plus,
} from "lucide-react";

export function SettingsPage() {
  return (
    <div className="min-h-dvh bg-[#f6f7f2] text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-[#f6f7f2]/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3">
          <Link
            href="/"
            aria-label="ホームへ戻る"
            title="ホームへ戻る"
            className="grid h-11 w-11 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">設定</p>
            <h1 className="text-xl font-semibold leading-7">家族タスク報告</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-4">
        <section className="overflow-hidden rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Link
            href="/settings/tasks"
            className="flex min-h-16 items-center gap-3 border-b border-zinc-100 px-4 py-3 transition hover:bg-[#fbfcf8] dark:border-zinc-800 dark:hover:bg-zinc-950"
          >
            <ListTodo aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-medium">タスク一覧</p>
              <p className="text-sm text-zinc-500">登録済みタスクを確認します</p>
            </div>
            <ChevronRight aria-hidden="true" className="h-5 w-5 text-zinc-400" />
          </Link>
          <Link
            href="/settings/tasks/new"
            className="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-[#fbfcf8] dark:hover:bg-zinc-950"
          >
            <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-medium">新しいタスク</p>
              <p className="text-sm text-zinc-500">名前と頻度を設定して追加します</p>
            </div>
            <ChevronRight aria-hidden="true" className="h-5 w-5 text-zinc-400" />
          </Link>
        </section>

        <section className="overflow-hidden rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <Link
            href="/settings/notifications"
            className="flex min-h-16 items-center gap-3 border-b border-zinc-100 px-4 py-3 transition hover:bg-[#fbfcf8] dark:border-zinc-800 dark:hover:bg-zinc-950"
          >
            <Bell aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-medium">通知</p>
              <p className="text-sm text-zinc-500">報告忘れのリマインダーを設定します</p>
            </div>
            <ChevronRight aria-hidden="true" className="h-5 w-5 text-zinc-400" />
          </Link>
          <Link
            href="/settings/template"
            className="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-[#fbfcf8] dark:hover:bg-zinc-950"
          >
            <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-medium">文面テンプレート</p>
              <p className="text-sm text-zinc-500">報告文の形式を編集します</p>
            </div>
            <ChevronRight aria-hidden="true" className="h-5 w-5 text-zinc-400" />
          </Link>
        </section>
      </main>
    </div>
  );
}
