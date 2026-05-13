"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { describeFrequency } from "@/src/lib/frequency";
import { useDeleteTask, useTaskCatalog } from "@/src/hooks/useTaskCatalog";
import type { Task } from "@/src/types";

export function TaskListPage() {
  const { tasks, error, isLoading, reload } = useTaskCatalog();
  const deleteTask = useDeleteTask();

  async function handleDelete(task: Task) {
    const shouldDelete = window.confirm(`「${task.name}」を削除しますか？`);
    if (!shouldDelete) return;

    const deleted = await deleteTask.remove(task.id);
    if (deleted) {
      await reload();
    }
  }

  const visibleError = error ?? deleteTask.error;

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
          <div className="min-w-0 flex-1">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">設定</p>
            <h1 className="truncate text-xl font-semibold leading-7">タスク一覧</h1>
          </div>
          <Link
            href="/settings/tasks/new"
            aria-label="新しいタスク"
            title="新しいタスク"
            className="grid h-11 w-11 place-items-center rounded-md bg-emerald-600 text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus aria-hidden="true" className="h-5 w-5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-4">
        {visibleError ? (
          <section className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
            <div className="flex items-start justify-between gap-3">
              <p>{visibleError}</p>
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
        ) : tasks.length > 0 ? (
          <section className="flex flex-col gap-2">
            {tasks.map((task) => (
              <article
                key={task.id}
                className="rounded-md border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-medium leading-6">{task.name}</h2>
                    <p className="mt-1 text-sm text-zinc-500">{describeFrequency(task.frequency)}</p>
                  </div>
                  <span className="shrink-0 rounded-sm bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {task.isEnabled ? "有効" : "停止"}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    href={`/settings/tasks/${task.id}`}
                    className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                    <span>編集</span>
                  </Link>
                  <button
                    type="button"
                    disabled={deleteTask.isDeleting}
                    onClick={() => void handleDelete(task)}
                    className="grid h-10 w-10 place-items-center rounded-md border border-red-200 bg-white text-red-700 transition hover:bg-red-50 disabled:border-zinc-200 disabled:text-zinc-400 dark:border-red-900 dark:bg-zinc-950 dark:text-red-300 dark:hover:bg-red-950"
                    aria-label={`${task.name}を削除`}
                    title="削除"
                  >
                    {deleteTask.isDeleting ? (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-md border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            タスクはまだありません
          </section>
        )}
      </main>
    </div>
  );
}
