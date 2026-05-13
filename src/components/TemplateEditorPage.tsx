"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { generateMessage } from "@/src/lib/message";
import { useTemplateEditor } from "@/src/hooks/useAppSettings";
import type { Task, Template } from "@/src/types";

const SAMPLE_TASKS: Task[] = [
  {
    id: "sample-dishwasher",
    name: "食洗機を回す",
    frequency: { type: "daily" },
    displayOrder: 10,
    isEnabled: true,
    reminderEnabled: false,
    reminderTime: null,
    reminderText: null,
    createdAt: new Date(2026, 4, 13, 20, 0).toISOString(),
    updatedAt: new Date(2026, 4, 13, 20, 0).toISOString(),
  },
  {
    id: "sample-trash",
    name: "ゴミ出し",
    frequency: { type: "weekly", daysOfWeek: [1, 4] },
    displayOrder: 20,
    isEnabled: true,
    reminderEnabled: false,
    reminderTime: null,
    reminderText: null,
    createdAt: new Date(2026, 4, 13, 20, 0).toISOString(),
    updatedAt: new Date(2026, 4, 13, 20, 0).toISOString(),
  },
];

type TemplateFormState = Pick<
  Template,
  "name" | "header" | "taskLineFormat" | "footerAllDone" | "footerPartial"
>;

function createTemplateFormState(template: Template): TemplateFormState {
  return {
    name: template.name,
    header: template.header,
    taskLineFormat: template.taskLineFormat,
    footerAllDone: template.footerAllDone,
    footerPartial: template.footerPartial,
  };
}

export function TemplateEditorPage() {
  const router = useRouter();
  const { template, error, isLoading, isSaving, save } = useTemplateEditor();
  const [formState, setFormState] = useState<TemplateFormState>({
    name: "",
    header: "",
    taskLineFormat: "",
    footerAllDone: "",
    footerPartial: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!template) return;

    const timeoutId = window.setTimeout(() => {
      setFormState(createTemplateFormState(template));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [template]);

  const previewTemplate = useMemo<Template | null>(() => {
    if (!template) return null;

    return {
      ...template,
      ...formState,
    };
  }, [formState, template]);

  const previewMessage = previewTemplate
    ? generateMessage(SAMPLE_TASKS, SAMPLE_TASKS, previewTemplate, new Date(2026, 4, 13, 20, 0))
    : "";

  function updateFormState(nextState: Partial<TemplateFormState>) {
    setFormState((current) => ({ ...current, ...nextState }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!template) {
      setFormError("テンプレートが読み込まれていません");
      return;
    }
    if (!formState.name.trim()) {
      setFormError("テンプレート名を入力してください");
      return;
    }
    if (!formState.taskLineFormat.includes("{タスク名}")) {
      setFormError("タスク行には{タスク名}を含めてください");
      return;
    }

    const saved = await save({
      ...template,
      name: formState.name.trim(),
      header: formState.header,
      taskLineFormat: formState.taskLineFormat,
      footerAllDone: formState.footerAllDone,
      footerPartial: formState.footerPartial,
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
            <h1 className="text-xl font-semibold leading-7">文面テンプレート</h1>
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
              <label htmlFor="template-name" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                テンプレート名
              </label>
              <input
                id="template-name"
                value={formState.name}
                onChange={(event) => updateFormState({ name: event.target.value })}
                maxLength={30}
                className="mt-2 min-h-12 w-full rounded-md border border-zinc-300 bg-white px-3 text-base outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="grid grid-cols-2 gap-2 text-xs text-zinc-500">
                <span>{"{タスク名}"}</span>
                <span>{"{日付}"}</span>
                <span>{"{曜日}"}</span>
                <span>{"{完了数}/{全タスク数}"}</span>
                <span>{"{時刻}"}</span>
              </div>

              <label htmlFor="template-header" className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                ヘッダー
              </label>
              <textarea
                id="template-header"
                value={formState.header}
                onChange={(event) => updateFormState({ header: event.target.value })}
                rows={3}
                className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base leading-6 outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <label htmlFor="template-task-line" className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                タスク行
              </label>
              <textarea
                id="template-task-line"
                value={formState.taskLineFormat}
                onChange={(event) => updateFormState({ taskLineFormat: event.target.value })}
                rows={2}
                className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base leading-6 outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <label htmlFor="template-footer-all" className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                全完了フッター
              </label>
              <textarea
                id="template-footer-all"
                value={formState.footerAllDone}
                onChange={(event) => updateFormState({ footerAllDone: event.target.value })}
                rows={2}
                className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base leading-6 outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <label htmlFor="template-footer-partial" className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                一部完了フッター
              </label>
              <textarea
                id="template-footer-partial"
                value={formState.footerPartial}
                onChange={(event) => updateFormState({ footerPartial: event.target.value })}
                rows={2}
                className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base leading-6 outline-none transition focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">プレビュー</h2>
              <pre className="whitespace-pre-wrap break-words font-sans text-base leading-7 text-zinc-900 dark:text-zinc-100">
                {previewMessage}
              </pre>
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
