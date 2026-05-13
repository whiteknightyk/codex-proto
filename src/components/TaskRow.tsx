"use client";

import { CheckCircle2, Circle } from "lucide-react";
import type { Task } from "@/src/types";

type TaskRowProps = {
  task: Task;
  isChecked: boolean;
  onToggle: (taskId: string) => void;
};

export function TaskRow({ task, isChecked, onToggle }: TaskRowProps) {
  const Icon = isChecked ? CheckCircle2 : Circle;

  return (
    <button
      type="button"
      aria-pressed={isChecked}
      onClick={() => onToggle(task.id)}
      className={[
        "flex min-h-14 w-full items-center gap-3 rounded-md border px-4 py-3 text-left transition",
        isChecked
          ? "border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500"
          : "border-white bg-white text-zinc-950 shadow-sm hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:border-emerald-700",
      ].join(" ")}
    >
      <Icon
        aria-hidden="true"
        className={[
          "h-6 w-6 shrink-0",
          isChecked ? "text-emerald-600" : "text-zinc-400",
        ].join(" ")}
      />
      <span
        className={[
          "min-w-0 text-base leading-6",
          isChecked ? "line-through decoration-zinc-400" : "",
        ].join(" ")}
      >
        {task.name}
      </span>
    </button>
  );
}
