"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ensureSeedData,
  getActiveTemplate,
  getSettings,
  updateSettings,
  updateTemplate,
} from "@/src/lib/storage";
import type { AppSettings, Template } from "@/src/types";

export function useSettingsEditor() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    await Promise.resolve();
    setIsLoading(true);
    setError(null);

    try {
      await ensureSeedData();
      setSettings(await getSettings());
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "設定の読み込みに失敗しました");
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

  const save = useCallback(async (input: Partial<AppSettings>): Promise<AppSettings | null> => {
    setIsSaving(true);
    setError(null);

    try {
      await ensureSeedData();
      const nextSettings = await updateSettings(input);
      setSettings(nextSettings);
      return nextSettings;
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "設定の保存に失敗しました");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    settings,
    error,
    isLoading,
    isSaving,
    reload: load,
    save,
  };
}

export function useTemplateEditor() {
  const [template, setTemplate] = useState<Template | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    await Promise.resolve();
    setIsLoading(true);
    setError(null);

    try {
      await ensureSeedData();
      const settings = await getSettings();
      setTemplate(await getActiveTemplate(settings.activeTemplateId));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "テンプレートの読み込みに失敗しました");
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

  const save = useCallback(async (input: Template): Promise<Template | null> => {
    setIsSaving(true);
    setError(null);

    try {
      await ensureSeedData();
      const nextTemplate = await updateTemplate(input);
      setTemplate(nextTemplate);
      return nextTemplate;
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "テンプレートの保存に失敗しました");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    template,
    error,
    isLoading,
    isSaving,
    reload: load,
    save,
  };
}
