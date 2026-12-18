// Pure project/task/label rules: validation, permissions, completion
// transitions, ordering, and search/filter semantics. Nothing here
// touches the database, so every rule is unit-testable. Server actions
// in src/lib/project-actions.ts enforce these rules against the
// signed-in user's real workspace membership on every request.

import type { WorkspaceRole } from "@/lib/workspaces";

export type ProjectStatus = "ACTIVE" | "ARCHIVED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export const PROJECT_NAME_MAX_LENGTH = 100;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 1000;
export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 5000;
export const LABEL_NAME_MAX_LENGTH = 40;

export const TASK_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
export const TASK_PRIORITIES: TaskPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

export function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as string[]).includes(value);
}

export function isTaskPriority(value: string): value is TaskPriority {
  return (TASK_PRIORITIES as string[]).includes(value);
}

export function taskStatusLabel(status: TaskStatus): string {
  return status === "TODO"
    ? "To Do"
    : status === "IN_PROGRESS"
      ? "In Progress"
      : "Done";
}

export function taskPriorityLabel(priority: TaskPriority): string {
  return priority === "LOW"
    ? "Low"
    : priority === "MEDIUM"
      ? "Medium"
      : priority === "HIGH"
        ? "High"
        : "Urgent";
}

export function validateProjectName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Please enter a project name.";
  if (trimmed.length > PROJECT_NAME_MAX_LENGTH) {
    return `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

export function validateProjectDescription(
  description: string,
): string | undefined {
  if (description.trim().length > PROJECT_DESCRIPTION_MAX_LENGTH) {
    return `Project description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

/** URL-friendly slug from a project name; never empty. */
export function slugifyProjectName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "project";
}

export function validateTaskTitle(title: string): string | undefined {
  const trimmed = title.trim();
  if (!trimmed) return "Please enter a task title.";
  if (trimmed.length > TASK_TITLE_MAX_LENGTH) {
    return `Task title must be ${TASK_TITLE_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

export function validateTaskDescription(
  description: string,
): string | undefined {
  if (description.trim().length > TASK_DESCRIPTION_MAX_LENGTH) {
    return `Task description must be ${TASK_DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

/**
 * Parse a `YYYY-MM-DD` due date from a date input. Stored at UTC noon
 * so the calendar day never shifts across time zones. Returns null for
 * an empty value and undefined for an invalid one.
 */
export function parseDueDate(value: string): Date | null | undefined {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return undefined;
  const [, year, month, day] = match;
  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), 12),
  );
  // Reject overflow dates like 2026-02-31 that Date.UTC rolls over.
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return undefined;
  }
  return date;
}

/** Format a stored due date back to `YYYY-MM-DD` for a date input. */
export function formatDueDateInput(date: Date | null): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

/**
 * Label colors: a small fixed palette so labels stay readable in both
 * themes. No green — the approved TaskFlow palette has none.
 */
export const LABEL_COLORS = [
  { value: "#2563eb", label: "Blue" },
  { value: "#7c3aed", label: "Violet" },
  { value: "#db2777", label: "Pink" },
  { value: "#dc2626", label: "Red" },
  { value: "#ea580c", label: "Orange" },
  { value: "#d97706", label: "Amber" },
  { value: "#0891b2", label: "Cyan" },
  { value: "#52525b", label: "Zinc" },
] as const;

export function isLabelColor(value: string): boolean {
  return LABEL_COLORS.some((color) => color.value === value);
}

export function validateLabelName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Please enter a label name.";
  if (trimmed.length > LABEL_NAME_MAX_LENGTH) {
    return `Label name must be ${LABEL_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

/**
 * Project permissions: every member can create and edit projects and
 * tasks; deleting a whole project (and all its tasks) is reserved for
 * the Owner and Admins.
 */
export function canDeleteProject(role: WorkspaceRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

/**
 * completed_at follows the status: entering Done stamps it, staying
 * Done keeps the original stamp, and reopening clears it.
 */
export function nextCompletedAt(
  previousStatus: TaskStatus,
  nextStatus: TaskStatus,
  previousCompletedAt: Date | null,
  now: Date = new Date(),
): Date | null {
  if (nextStatus !== "DONE") return null;
  if (previousStatus === "DONE" && previousCompletedAt) {
    return previousCompletedAt;
  }
  return now;
}

/**
 * Position for a new card at the end of a Kanban column. A wide step
 * leaves room for fractional positions when drag-and-drop arrives.
 */
export const POSITION_STEP = 1024;

export function nextPosition(maxPosition: number | null): number {
  return (maxPosition ?? 0) + POSITION_STEP;
}

export type TaskFilter = {
  query?: string;
  status?: string;
  priority?: string;
  /** A user ID, or "unassigned" for tasks with no assignee. */
  assigneeId?: string;
};

export type FilterableTask = {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
};

/**
 * Search + filter semantics for the project task list: title contains
 * the query (case-insensitive), and status/priority/assignee match
 * exactly when set. Unknown status/priority values match nothing
 * rather than silently showing everything.
 */
export function filterTasks<T extends FilterableTask>(
  tasks: T[],
  filter: TaskFilter,
): T[] {
  const query = filter.query?.trim().toLowerCase() ?? "";
  return tasks.filter((task) => {
    if (query && !task.title.toLowerCase().includes(query)) return false;
    if (filter.status && task.status !== filter.status) return false;
    if (filter.priority && task.priority !== filter.priority) return false;
    if (filter.assigneeId === "unassigned") {
      if (task.assigneeId !== null) return false;
    } else if (filter.assigneeId && task.assigneeId !== filter.assigneeId) {
      return false;
    }
    return true;
  });
}
