import { isTaskOverdue, type TaskStatus } from "@/lib/tasks";

// Pure dashboard aggregation. Everything here is computed from real
// task rows the server already scoped to the active workspace; no
// sample numbers ever enter these functions.
//
// Day boundaries are UTC: due dates and completion stamps are stored
// as UTC instants, and the chart buckets them by UTC calendar day so
// the numbers are identical for every member of the workspace,
// wherever they open the dashboard from.

export type DashboardTaskLike = {
  status: TaskStatus;
  dueDate: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  assigneeId: string | null;
};

export type DashboardSummary = {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
  /** Whole percent of tasks done; 0 when there are no tasks yet. */
  completionPercent: number;
};

export function completionPercent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export function summarizeTasks(
  tasks: DashboardTaskLike[],
  now: Date = new Date(),
): DashboardSummary {
  const summary: DashboardSummary = {
    total: tasks.length,
    todo: 0,
    inProgress: 0,
    done: 0,
    overdue: 0,
    completionPercent: 0,
  };
  for (const task of tasks) {
    if (task.status === "DONE") summary.done += 1;
    else if (task.status === "IN_PROGRESS") summary.inProgress += 1;
    else summary.todo += 1;
    if (isTaskOverdue(task, now)) summary.overdue += 1;
  }
  summary.completionPercent = completionPercent(summary.done, summary.total);
  return summary;
}

export type ActivityBucket = {
  /** UTC calendar day, YYYY-MM-DD. */
  day: string;
  /** Tasks whose completed_at falls on this day. */
  completed: number;
  /** Tasks whose created_at falls on this day. */
  created: number;
  isToday: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDayStart(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * The last `days` UTC calendar days ending today, oldest first, with
 * completed/created counts per day. Timestamps outside the window
 * (older, or in the future) are not counted.
 */
export function activityBuckets(
  tasks: Pick<DashboardTaskLike, "completedAt" | "createdAt">[],
  now: Date = new Date(),
  days = 14,
): ActivityBucket[] {
  const todayStart = utcDayStart(now);
  const buckets: ActivityBucket[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const start = todayStart - offset * DAY_MS;
    buckets.push({
      day: new Date(start).toISOString().slice(0, 10),
      completed: 0,
      created: 0,
      isToday: offset === 0,
    });
  }
  const firstStart = todayStart - (days - 1) * DAY_MS;
  const indexFor = (date: Date): number =>
    Math.floor((utcDayStart(date) - firstStart) / DAY_MS);

  for (const task of tasks) {
    const createdIndex = indexFor(task.createdAt);
    if (createdIndex >= 0 && createdIndex < days) {
      buckets[createdIndex].created += 1;
    }
    if (task.completedAt) {
      const completedIndex = indexFor(task.completedAt);
      if (completedIndex >= 0 && completedIndex < days) {
        buckets[completedIndex].completed += 1;
      }
    }
  }
  return buckets;
}

/**
 * Unfinished tasks with a due date, soonest first (overdue tasks lead
 * the list naturally). Ties keep their arrival order.
 */
export function upcomingDeadlines<T extends DashboardTaskLike>(
  tasks: T[],
  limit = 6,
): T[] {
  return tasks
    .map((task, index) => ({ task, index }))
    .filter(({ task }) => task.status !== "DONE" && task.dueDate !== null)
    .sort(
      (a, b) =>
        (a.task.dueDate as Date).getTime() -
          (b.task.dueDate as Date).getTime() || a.index - b.index,
    )
    .slice(0, limit)
    .map(({ task }) => task);
}

/**
 * Unfinished tasks assigned to one user: dated tasks first by due
 * date, then undated ones, newest first within each group.
 */
export function assignedToUser<T extends DashboardTaskLike>(
  tasks: T[],
  userId: string,
  limit = 6,
): T[] {
  return tasks
    .filter((task) => task.assigneeId === userId && task.status !== "DONE")
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return a.dueDate.getTime() - b.dueDate.getTime();
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt.getTime() - a.createdAt.getTime();
    })
    .slice(0, limit);
}
