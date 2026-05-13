"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDateKey, getOperationalDate, parseDateKey } from "@/src/lib/date";
import { shouldDisplayOnDate } from "@/src/lib/frequency";
import { generateMessage } from "@/src/lib/message";
import {
  ensureSeedData,
  getActiveTemplate,
  getDailyState,
  getSettings,
  getTasks,
  saveDailyState,
} from "@/src/lib/storage";
import type { AppSettings, DailyState, Task, Template } from "@/src/types";

type AppSnapshot = {
  tasks: Task[];
  settings: AppSettings;
  template: Template;
  dailyState: DailyState;
  operationalDate: string;
  selectedDate: string;
};

function sortByDisplayOrder(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function useTaskReportApp() {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setIsLoading(true);
    setError(null);

    try {
      await ensureSeedData();
      const settings = await getSettings();
      const operationalDate = getOperationalDate(settings.resetTime);
      const targetDate = selectedDate ?? operationalDate;
      const [tasks, template, dailyState] = await Promise.all([
        getTasks(),
        getActiveTemplate(settings.activeTemplateId),
        getDailyState(targetDate),
      ]);

      setSnapshot({
        tasks,
        settings,
        template,
        dailyState,
        operationalDate,
        selectedDate: targetDate,
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "読み込みに失敗しました");
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [load]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void load();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [load]);

  const derived = useMemo(() => {
    if (!snapshot) {
      return {
        visibleTasks: [],
        checkedTasks: [],
        todayTasks: [],
        irregularTasks: [],
        message: "",
      };
    }

    const targetDate = parseDateKey(snapshot.selectedDate);
    const enabledTasks = snapshot.tasks.filter((task) => task.isEnabled);
    const scheduledTasks = enabledTasks.filter(
      (task) =>
        task.frequency.type !== "irregular" &&
        shouldDisplayOnDate(task.frequency, targetDate),
    );
    const addedIrregularTasks = enabledTasks.filter(
      (task) =>
        task.frequency.type === "irregular" &&
        snapshot.dailyState.addedIrregularTaskIds.includes(task.id),
    );
    const todayTasks = sortByDisplayOrder([...scheduledTasks, ...addedIrregularTasks]);
    const checkedTasks = todayTasks.filter((task) =>
      snapshot.dailyState.checkedTaskIds.includes(task.id),
    );
    const uncheckedTasks = todayTasks.filter(
      (task) => !snapshot.dailyState.checkedTaskIds.includes(task.id),
    );
    const irregularTasks = sortByDisplayOrder(
      enabledTasks.filter(
        (task) =>
          task.frequency.type === "irregular" &&
          !snapshot.dailyState.addedIrregularTaskIds.includes(task.id),
      ),
    );

    const messageDate = parseDateKey(snapshot.selectedDate);
    const currentTime = new Date();
    messageDate.setHours(
      currentTime.getHours(),
      currentTime.getMinutes(),
      currentTime.getSeconds(),
      currentTime.getMilliseconds(),
    );

    return {
      visibleTasks: [...uncheckedTasks, ...checkedTasks],
      checkedTasks,
      todayTasks,
      irregularTasks,
      message: generateMessage(checkedTasks, todayTasks, snapshot.template, messageDate),
    };
  }, [snapshot]);

  const updateDailyState = useCallback(
    async (createNextState: (current: DailyState) => DailyState) => {
      if (!snapshot) return;

      const nextState = createNextState(snapshot.dailyState);
      setSnapshot({ ...snapshot, dailyState: nextState });

      try {
        await saveDailyState(nextState);
      } catch (caughtError) {
        setError(caughtError instanceof Error ? caughtError.message : "保存に失敗しました");
        void load();
      }
    },
    [load, snapshot],
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      await updateDailyState((current) => {
        const checkedTaskIds = current.checkedTaskIds.includes(taskId)
          ? current.checkedTaskIds.filter((id) => id !== taskId)
          : [...current.checkedTaskIds, taskId];

        return { ...current, checkedTaskIds };
      });
    },
    [updateDailyState],
  );

  const addIrregularTask = useCallback(
    async (taskId: string) => {
      await updateDailyState((current) => ({
        ...current,
        addedIrregularTaskIds: current.addedIrregularTaskIds.includes(taskId)
          ? current.addedIrregularTaskIds
          : [...current.addedIrregularTaskIds, taskId],
        checkedTaskIds: current.checkedTaskIds.includes(taskId)
          ? current.checkedTaskIds
          : [...current.checkedTaskIds, taskId],
      }));
    },
    [updateDailyState],
  );

  const markMessageSent = useCallback(async () => {
    await updateDailyState((current) => ({
      ...current,
      messageSentAt: new Date().toISOString(),
    }));
  }, [updateDailyState]);

  const selectDate = useCallback((date: Date | string) => {
    setSelectedDate(typeof date === "string" ? date : formatDateKey(date));
  }, []);

  const selectToday = useCallback(() => {
    setSelectedDate(null);
  }, []);

  return {
    ...derived,
    error,
    isLoading,
    selectedDate: snapshot?.selectedDate ?? selectedDate,
    operationalDate: snapshot?.operationalDate ?? null,
    messageSentAt: snapshot?.dailyState.messageSentAt ?? null,
    settings: snapshot?.settings ?? null,
    reload: load,
    selectDate,
    selectToday,
    toggleTask,
    addIrregularTask,
    markMessageSent,
  };
}
