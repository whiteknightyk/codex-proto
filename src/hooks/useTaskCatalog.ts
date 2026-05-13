"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createTask,
  deleteTask,
  ensureSeedData,
  getTask,
  getTasks,
  updateTask,
  type CreateTaskInput,
  type UpdateTaskInput,
} from "@/src/lib/storage";
import type { Task } from "@/src/types";

export function useTaskCatalog() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    await Promise.resolve();
    setIsLoading(true);
    setError(null);

    try {
      await ensureSeedData();
      setTasks(await getTasks());
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "タスクの読み込みに失敗しました");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [load]);

  return {
    tasks,
    error,
    isLoading,
    reload: load,
  };
}

export function useTaskDetail(taskId: string | null) {
  const [task, setTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(taskId));

  const load = useCallback(async () => {
    if (!taskId) {
      setTask(null);
      setIsLoading(false);
      return;
    }

    await Promise.resolve();
    setIsLoading(true);
    setError(null);

    try {
      await ensureSeedData();
      const loadedTask = await getTask(taskId);
      if (!loadedTask) {
        setError("タスクが見つかりません");
        setTask(null);
        return;
      }
      setTask(loadedTask);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "タスクの読み込みに失敗しました");
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [load]);

  return {
    task,
    error,
    isLoading,
    reload: load,
  };
}

export function useCreateTask() {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(async (input: CreateTaskInput): Promise<Task | null> => {
    setIsSaving(true);
    setError(null);

    try {
      await ensureSeedData();
      return await createTask(input);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "タスクの保存に失敗しました");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    error,
    isSaving,
    save,
  };
}

export function useUpdateTask() {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(async (input: UpdateTaskInput): Promise<Task | null> => {
    setIsSaving(true);
    setError(null);

    try {
      await ensureSeedData();
      return await updateTask(input);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "タスクの保存に失敗しました");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    error,
    isSaving,
    save,
  };
}

export function useDeleteTask() {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const remove = useCallback(async (taskId: string): Promise<boolean> => {
    setIsDeleting(true);
    setError(null);

    try {
      await deleteTask(taskId);
      return true;
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "タスクの削除に失敗しました");
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, []);

  return {
    error,
    isDeleting,
    remove,
  };
}
