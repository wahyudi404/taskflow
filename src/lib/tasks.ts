export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export interface TaskLike {
  status: TaskStatus;
  dueDate?: Date | null;
  position: number;
}

/**
 * Percentage of tasks that are done, rounded to a whole number.
 * An empty list is 0% — there is nothing to complete yet.
 */
export function taskProgress(tasks: Pick<TaskLike, "status">[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((task) => task.status === "DONE").length;
  return Math.round((done / tasks.length) * 100);
}

/**
 * A task is overdue when its due date has passed and it is not done.
 * `now` is injectable so the rule is testable without mocking the clock.
 */
export function isTaskOverdue(
  task: Pick<TaskLike, "status" | "dueDate">,
  now: Date = new Date(),
): boolean {
  if (task.status === "DONE" || !task.dueDate) return false;
  return task.dueDate.getTime() < now.getTime();
}

/**
 * Kanban column order: ascending `position`, stable for equal positions
 * so equal-ranked tasks keep the order they arrived in.
 */
export function sortByPosition<T extends Pick<TaskLike, "position">>(tasks: T[]): T[] {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => a.task.position - b.task.position || a.index - b.index)
    .map(({ task }) => task);
}
