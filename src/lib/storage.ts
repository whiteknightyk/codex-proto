import Dexie, { type Table } from "dexie";
import type {
  AppSettings,
  DailyState,
  Frequency,
  StoredSettings,
  Task,
  Template,
} from "@/src/types";

const SETTINGS_KEY = "default";

class AppDB extends Dexie {
  tasks!: Table<Task, string>;
  dailyStates!: Table<DailyState, string>;
  templates!: Table<Template, string>;
  settings!: Table<StoredSettings, string>;

  constructor() {
    super("FamilyTaskReportDB");
    this.version(1).stores({
      tasks: "id, displayOrder",
      dailyStates: "date",
      templates: "id, isActive",
      settings: "key",
    });
  }
}

let dbInstance: AppDB | null = null;

function getDb(): AppDB {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB storage is only available in the browser.");
  }

  dbInstance ??= new AppDB();
  return dbInstance;
}

const DEFAULT_TEMPLATE_ID = "b2bdc5dc-40b0-46cc-8da9-73f4a7d7b5a4";

export const DEFAULT_SETTINGS: AppSettings = {
  resetTime: "04:00",
  sendReminderEnabled: false,
  sendReminderTime: "20:00",
  irregularSectionDefaultOpen: true,
  activeTemplateId: DEFAULT_TEMPLATE_ID,
  theme: "system",
};

const DEFAULT_TEMPLATE: Template = {
  id: DEFAULT_TEMPLATE_ID,
  name: "標準",
  header: "{日付}({曜日})の家事報告です",
  taskLineFormat: "・{タスク名} 完了",
  footerAllDone: "全部終わりました。",
  footerPartial: "{完了数}/{全タスク数}件終わりました。",
  isActive: true,
};

function buildDefaultTasks(nowIso: string): Task[] {
  return [
    {
      id: "4b5c7cd1-6e1c-4dfd-8a1d-80d1c5132d76",
      name: "食洗機を回す",
      frequency: { type: "daily" },
      displayOrder: 10,
      isEnabled: true,
      reminderEnabled: false,
      reminderTime: null,
      reminderText: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "a5f49194-28c8-4d9d-9ff4-9a5ebbe0b2f9",
      name: "タオル交換",
      frequency: { type: "daily" },
      displayOrder: 20,
      isEnabled: true,
      reminderEnabled: false,
      reminderTime: null,
      reminderText: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "7f59fa80-3251-4044-a0fc-1d154df9a6a8",
      name: "ゴミ出し",
      frequency: { type: "weekly", daysOfWeek: [1, 4] },
      displayOrder: 30,
      isEnabled: true,
      reminderEnabled: false,
      reminderTime: null,
      reminderText: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "6c7672a0-8a5c-409b-8503-777010861596",
      name: "玄関の段ボールまとめ",
      frequency: { type: "irregular" },
      displayOrder: 100,
      isEnabled: true,
      reminderEnabled: false,
      reminderTime: null,
      reminderText: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "09c3b2c1-37a9-4668-a7c2-b3408c5f7a76",
      name: "洗濯機フィルター掃除",
      frequency: { type: "irregular" },
      displayOrder: 110,
      isEnabled: true,
      reminderEnabled: false,
      reminderTime: null,
      reminderText: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export async function ensureSeedData(): Promise<void> {
  const db = getDb();
  const nowIso = new Date().toISOString();

  await db.transaction("rw", db.tasks, db.templates, db.settings, async () => {
    if ((await db.tasks.count()) === 0) {
      await db.tasks.bulkAdd(buildDefaultTasks(nowIso));
    }

    if ((await db.templates.count()) === 0) {
      await db.templates.add(DEFAULT_TEMPLATE);
    }

    if (!(await db.settings.get(SETTINGS_KEY))) {
      await db.settings.put({ key: SETTINGS_KEY, ...DEFAULT_SETTINGS });
    }
  });
}

export async function getTasks(): Promise<Task[]> {
  return getDb().tasks.orderBy("displayOrder").toArray();
}

export async function getTask(taskId: string): Promise<Task | undefined> {
  return getDb().tasks.get(taskId);
}

export type CreateTaskInput = {
  name: string;
  frequency: Frequency;
};

export type UpdateTaskInput = CreateTaskInput & {
  id: string;
};

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const lastTask = await db.tasks.orderBy("displayOrder").last();
  const nextDisplayOrder = (lastTask?.displayOrder ?? 0) + 10;
  const task: Task = {
    id: crypto.randomUUID(),
    name: input.name,
    frequency: input.frequency,
    displayOrder: nextDisplayOrder,
    isEnabled: true,
    reminderEnabled: false,
    reminderTime: null,
    reminderText: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db.tasks.add(task);
  return task;
}

export async function updateTask(input: UpdateTaskInput): Promise<Task> {
  const db = getDb();
  const existingTask = await db.tasks.get(input.id);
  if (!existingTask) {
    throw new Error("更新対象のタスクが見つかりません");
  }

  const updatedTask: Task = {
    ...existingTask,
    name: input.name,
    frequency: input.frequency,
    updatedAt: new Date().toISOString(),
  };

  await db.tasks.put(updatedTask);
  return updatedTask;
}

export async function deleteTask(taskId: string): Promise<void> {
  const db = getDb();

  await db.transaction("rw", db.tasks, db.dailyStates, async () => {
    await db.tasks.delete(taskId);
    const dailyStates = await db.dailyStates.toArray();
    await Promise.all(
      dailyStates.map((state) =>
        db.dailyStates.put({
          ...state,
          checkedTaskIds: state.checkedTaskIds.filter((id) => id !== taskId),
          addedIrregularTaskIds: state.addedIrregularTaskIds.filter((id) => id !== taskId),
        }),
      ),
    );
  });
}

export async function getSettings(): Promise<AppSettings> {
  const db = getDb();
  const settings = await db.settings.get(SETTINGS_KEY);
  if (settings) {
    return {
      resetTime: settings.resetTime,
      sendReminderEnabled: settings.sendReminderEnabled,
      sendReminderTime: settings.sendReminderTime,
      irregularSectionDefaultOpen: settings.irregularSectionDefaultOpen,
      activeTemplateId: settings.activeTemplateId,
      theme: settings.theme,
    };
  }

  await db.settings.put({ key: SETTINGS_KEY, ...DEFAULT_SETTINGS });
  return DEFAULT_SETTINGS;
}

export async function updateSettings(input: Partial<AppSettings>): Promise<AppSettings> {
  const db = getDb();
  const currentSettings = await getSettings();
  const nextSettings: AppSettings = {
    ...currentSettings,
    ...input,
  };

  await db.settings.put({ key: SETTINGS_KEY, ...nextSettings });
  return nextSettings;
}

export async function getActiveTemplate(activeTemplateId: string): Promise<Template> {
  const db = getDb();
  const activeTemplate = await db.templates.get(activeTemplateId);
  if (activeTemplate) return activeTemplate;

  const firstActiveTemplate = await db.templates.where("isActive").equals(1).first();
  return firstActiveTemplate ?? DEFAULT_TEMPLATE;
}

export async function getTemplate(templateId: string): Promise<Template | undefined> {
  return getDb().templates.get(templateId);
}

export async function updateTemplate(input: Template): Promise<Template> {
  const db = getDb();
  const existingTemplate = await db.templates.get(input.id);
  if (!existingTemplate) {
    throw new Error("更新対象のテンプレートが見つかりません");
  }

  const nextTemplate: Template = {
    ...existingTemplate,
    name: input.name,
    header: input.header,
    taskLineFormat: input.taskLineFormat,
    footerAllDone: input.footerAllDone,
    footerPartial: input.footerPartial,
    isActive: input.isActive,
  };

  await db.templates.put(nextTemplate);
  return nextTemplate;
}

export async function getDailyState(date: string): Promise<DailyState> {
  const db = getDb();
  const existing = await db.dailyStates.get(date);
  if (existing) return existing;

  const nextState: DailyState = {
    date,
    checkedTaskIds: [],
    addedIrregularTaskIds: [],
    messageSentAt: null,
  };
  await db.dailyStates.put(nextState);
  return nextState;
}

export async function saveDailyState(state: DailyState): Promise<void> {
  await getDb().dailyStates.put(state);
}
