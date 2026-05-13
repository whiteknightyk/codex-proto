import { format } from "date-fns";
import type { Task, Template } from "@/src/types";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

type CommonValues = {
  date: string;
  weekday: string;
  completedCount: string;
  totalCount: string;
  time: string;
};

function replaceCommonVariables(text: string, values: CommonValues): string {
  const replacements: Record<string, string> = {
    "{日付}": values.date,
    "{曜日}": values.weekday,
    "{完了数}": values.completedCount,
    "{全タスク数}": values.totalCount,
    "{時刻}": values.time,
  };

  return text.replace(
    /\{日付\}|\{曜日\}|\{完了数\}|\{全タスク数\}|\{時刻\}/g,
    (match) => replacements[match] ?? match,
  );
}

export function generateMessage(
  checkedTasks: Task[],
  todayTasks: Task[],
  template: Template,
  now: Date,
): string {
  const commonValues: CommonValues = {
    date: format(now, "M/d"),
    weekday: WEEKDAYS[now.getDay()],
    completedCount: String(checkedTasks.length),
    totalCount: String(todayTasks.length),
    time: format(now, "H:mm"),
  };

  const header = replaceCommonVariables(template.header, commonValues);
  const taskLines = checkedTasks
    .map((task) =>
      replaceCommonVariables(template.taskLineFormat, commonValues).replace(
        /\{タスク名\}/g,
        task.name,
      ),
    )
    .join("\n");
  const footerTemplate =
    checkedTasks.length === todayTasks.length
      ? template.footerAllDone
      : template.footerPartial;
  const footer = replaceCommonVariables(footerTemplate, commonValues);

  return [header, taskLines, footer]
    .map((block) => block.trim())
    .filter(Boolean)
    .join("\n\n");
}
