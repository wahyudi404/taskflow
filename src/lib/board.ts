// Pure Kanban board rules: column grouping, insertion positions,
// renumbering, board search/filter, and the optimistic move the UI
// applies before the server confirms. Nothing here touches the
// database; src/lib/board-server.ts enforces the same rules against
// the signed-in user's real workspace membership on every move.

import {
  POSITION_STEP,
  TASK_STATUSES,
  filterTasks,
  type TaskFilter,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/projects";
import { sortByPosition } from "@/lib/tasks";

export type BoardTaskLike = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  position: number;
  labels: { id: string }[];
};

/** Tasks grouped into the three columns, each in position order. */
export function groupTasksByStatus<T extends Pick<BoardTaskLike, "status" | "position">>(
  tasks: T[],
): Record<TaskStatus, T[]> {
  const columns: Record<TaskStatus, T[]> = {
    TODO: [],
    IN_PROGRESS: [],
    DONE: [],
  };
  for (const task of tasks) columns[task.status].push(task);
  for (const status of TASK_STATUSES) {
    columns[status] = sortByPosition(columns[status]);
  }
  return columns;
}

/**
 * Smallest gap we still split. Positions are Float (double), so this
 * is far above float noise but far below anything a user can see;
 * below it the column is renumbered instead of splitting further.
 */
export const MIN_POSITION_GAP = 1e-6;

/**
 * Position for a card dropped between two neighbours. Either neighbour
 * may be null (start/end of the column); both null means an empty
 * column. Returns null when the neighbours are too close together and
 * the column must be renumbered first.
 */
export function insertionPosition(
  before: number | null,
  after: number | null,
): number | null {
  if (before === null && after === null) return POSITION_STEP;
  if (before === null) return (after as number) - POSITION_STEP;
  if (after === null) return before + POSITION_STEP;
  if (after - before <= MIN_POSITION_GAP) return null;
  return before + (after - before) / 2;
}

/** Fresh evenly-spaced positions for a whole column, in order. */
export function renumberedPositions(count: number): number[] {
  return Array.from({ length: count }, (_, index) => (index + 1) * POSITION_STEP);
}

export type BoardFilter = Omit<TaskFilter, "status"> & {
  /** A label ID; only tasks carrying that label match. */
  labelId?: string;
};

/**
 * Board search/filter semantics: same title/priority/assignee rules as
 * the project task list, plus an exact label match. Status is not a
 * board filter — the columns already are the statuses.
 */
export function filterBoardTasks<T extends BoardTaskLike>(
  tasks: T[],
  filter: BoardFilter,
): T[] {
  const filtered = filterTasks(tasks, {
    query: filter.query,
    priority: filter.priority,
    assigneeId: filter.assigneeId,
  });
  if (!filter.labelId) return filtered;
  return filtered.filter((task) =>
    task.labels.some((label) => label.id === filter.labelId),
  );
}

export type MoveTarget = {
  status: TaskStatus;
  /** Card the moved card should land after, or null for column start. */
  beforeTaskId: string | null;
  /** Card the moved card should land before, or null for column end. */
  afterTaskId: string | null;
};

/**
 * Apply a move to a task list (the UI's optimistic update, and the
 * shape the server persists): the card takes the target status and a
 * position between its new neighbours, renumbering the target column
 * when the gap is exhausted. Returns a new list; unknown task or
 * neighbour IDs return the list unchanged.
 */
export function moveTaskInList<T extends BoardTaskLike>(
  tasks: T[],
  taskId: string,
  target: MoveTarget,
): T[] {
  const moved = tasks.find((task) => task.id === taskId);
  if (!moved) return tasks;

  const column = sortByPosition(
    tasks.filter((task) => task.status === target.status && task.id !== taskId),
  );
  const before = target.beforeTaskId
    ? column.find((task) => task.id === target.beforeTaskId)
    : undefined;
  const after = target.afterTaskId
    ? column.find((task) => task.id === target.afterTaskId)
    : undefined;
  if (target.beforeTaskId && !before) return tasks;
  if (target.afterTaskId && !after) return tasks;

  const position = insertionPosition(
    before?.position ?? null,
    after?.position ?? null,
  );

  if (position !== null) {
    return tasks.map((task) =>
      task.id === taskId ? { ...task, status: target.status, position } : task,
    );
  }

  // Gap exhausted: renumber the whole target column with the moved
  // card inserted at its target index.
  const insertIndex = before
    ? column.findIndex((task) => task.id === before.id) + 1
    : after
      ? column.findIndex((task) => task.id === after.id)
      : column.length;
  const ordered = [
    ...column.slice(0, insertIndex),
    moved,
    ...column.slice(insertIndex),
  ];
  const positions = renumberedPositions(ordered.length);
  const byId = new Map(ordered.map((task, index) => [task.id, positions[index]]));
  return tasks.map((task) => {
    const next = byId.get(task.id);
    if (next === undefined) return task;
    return task.id === taskId
      ? { ...task, status: target.status, position: next }
      : { ...task, position: next };
  });
}

/**
 * Neighbours for dropping at `index` in a column list that does not
 * contain the dragged card (index 0 = top, length = bottom).
 */
export function neighboursAtIndex<T extends Pick<BoardTaskLike, "id">>(
  columnWithoutDragged: T[],
  index: number,
): { beforeTaskId: string | null; afterTaskId: string | null } {
  const clamped = Math.max(0, Math.min(index, columnWithoutDragged.length));
  return {
    beforeTaskId: clamped > 0 ? columnWithoutDragged[clamped - 1].id : null,
    afterTaskId:
      clamped < columnWithoutDragged.length
        ? columnWithoutDragged[clamped].id
        : null,
  };
}
