"use client";

import { useMemo, useState } from "react";
import {
  filterBoardTasks,
  groupTasksByStatus,
  moveTaskInList,
  neighboursAtIndex,
  type MoveTarget,
} from "@/lib/board";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskPriorityLabel,
  taskStatusLabel,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/projects";

export type BoardTask = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  position: number;
  completedAt: string | null;
  labels: { id: string; name: string; color: string }[];
};

type MemberOption = { userId: string; name: string };
type LabelOption = { id: string; name: string; color: string };

const priorityPillClass: Record<TaskPriority, string> = {
  LOW: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  MEDIUM: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
  HIGH: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  URGENT: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200",
};

const inputClassName =
  "w-full rounded-2xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-950 transition outline-none placeholder:text-zinc-500 focus:border-accent focus:ring-2 focus:ring-accent/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDue(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function isOverdue(task: BoardTask): boolean {
  return (
    task.status !== "DONE" &&
    task.dueDate !== null &&
    new Date(task.dueDate).getTime() < Date.now()
  );
}

type DropSpot = { status: TaskStatus; index: number };

export function KanbanBoard({
  projectId,
  initialTasks,
  members,
  labels,
  initialFilter,
}: {
  projectId: string;
  initialTasks: BoardTask[];
  members: MemberOption[];
  labels: LabelOption[];
  initialFilter: {
    query: string;
    priority: string;
    assigneeId: string;
    labelId: string;
  };
}) {
  const [tasks, setTasks] = useState<BoardTask[]>(initialTasks);
  const [query, setQuery] = useState(initialFilter.query);
  const [priority, setPriority] = useState(initialFilter.priority);
  const [assigneeId, setAssigneeId] = useState(initialFilter.assigneeId);
  const [labelId, setLabelId] = useState(initialFilter.labelId);
  const [error, setError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropSpot, setDropSpot] = useState<DropSpot | null>(null);

  const filtering = Boolean(query || priority || assigneeId || labelId);
  const visibleTasks = useMemo(
    () =>
      filterBoardTasks(tasks, {
        query,
        priority: priority || undefined,
        assigneeId: assigneeId || undefined,
        labelId: labelId || undefined,
      }),
    [tasks, query, priority, assigneeId, labelId],
  );
  const columns = useMemo(
    () => groupTasksByStatus(visibleTasks),
    [visibleTasks],
  );
  const totalColumns = useMemo(() => groupTasksByStatus(tasks), [tasks]);

  async function persistMove(taskId: string, target: MoveTarget) {
    const snapshot = tasks;
    const optimistic = moveTaskInList(snapshot, taskId, target).map((task) =>
      task.id === taskId
        ? {
            ...task,
            completedAt:
              target.status === "DONE"
                ? (task.completedAt ?? new Date().toISOString())
                : null,
          }
        : task,
    );
    setTasks(optimistic);
    setError(null);
    setMovingId(taskId);
    try {
      const response = await fetch("/api/board/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, projectId, ...target }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        task?: {
          id: string;
          status: TaskStatus;
          position: number;
          completedAt: string | null;
        };
        columnPositions?: { id: string; position: number }[];
      } | null;
      if (!response.ok || !data?.task) {
        throw new Error(data?.error ?? "Could not move the task. Please try again.");
      }
      const confirmed = data.task;
      const renumbered = new Map(
        (data.columnPositions ?? []).map((entry) => [entry.id, entry.position]),
      );
      setTasks((current) =>
        current.map((task) => {
          if (task.id === confirmed.id) {
            return {
              ...task,
              status: confirmed.status,
              position: confirmed.position,
              completedAt: confirmed.completedAt,
            };
          }
          const position = renumbered.get(task.id);
          return position === undefined ? task : { ...task, position };
        }),
      );
    } catch (moveError) {
      // Roll the optimistic move back and say why.
      setTasks(snapshot);
      setError(
        moveError instanceof Error
          ? moveError.message
          : "Could not move the task. Please try again.",
      );
    } finally {
      setMovingId(null);
    }
  }

  /** Drop at `index` of the visible column (dragged card excluded). */
  function dropAt(status: TaskStatus, index: number) {
    if (!draggingId) return;
    const column = columns[status].filter((task) => task.id !== draggingId);
    const target = { status, ...neighboursAtIndex(column, index) };
    setDraggingId(null);
    setDropSpot(null);
    void persistMove(draggingId, target);
  }

  /** Touch-friendly move: to the end of the neighbouring column. */
  function moveToColumn(task: BoardTask, direction: -1 | 1) {
    const nextIndex = TASK_STATUSES.indexOf(task.status) + direction;
    if (nextIndex < 0 || nextIndex >= TASK_STATUSES.length) return;
    const status = TASK_STATUSES[nextIndex];
    const column = totalColumns[status].filter((entry) => entry.id !== task.id);
    void persistMove(task.id, {
      status,
      beforeTaskId: column.length > 0 ? column[column.length - 1].id : null,
      afterTaskId: null,
    });
  }

  /** Touch-friendly reorder inside the visible column. */
  function reorder(task: BoardTask, direction: -1 | 1) {
    const column = columns[task.status];
    const index = column.findIndex((entry) => entry.id === task.id);
    const swapIndex = index + direction;
    if (index < 0 || swapIndex < 0 || swapIndex >= column.length) return;
    const without = column.filter((entry) => entry.id !== task.id);
    const targetIndex = direction === -1 ? index - 1 : index + 1;
    void persistMove(task.id, {
      status: task.status,
      ...neighboursAtIndex(without, targetIndex),
    });
  }

  function clearFilters() {
    setQuery("");
    setPriority("");
    setAssigneeId("");
    setLabelId("");
  }

  return (
    <div>
      <div className="grid gap-3 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto] dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <label htmlFor="board-search" className="mb-1.5 block text-sm font-semibold">
            Search title
          </label>
          <input
            id="board-search"
            type="search"
            placeholder="Search tasks…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="board-filter-priority" className="mb-1.5 block text-sm font-semibold">
            Priority
          </label>
          <select
            id="board-filter-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
            className={inputClassName}
          >
            <option value="">All priorities</option>
            {TASK_PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {taskPriorityLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="board-filter-assignee" className="mb-1.5 block text-sm font-semibold">
            Assignee
          </label>
          <select
            id="board-filter-assignee"
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
            className={inputClassName}
          >
            <option value="">Everyone</option>
            <option value="unassigned">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="board-filter-label" className="mb-1.5 block text-sm font-semibold">
            Label
          </label>
          <select
            id="board-filter-label"
            value={labelId}
            onChange={(event) => setLabelId(event.target.value)}
            className={inputClassName}
          >
            <option value="">All labels</option>
            {labels.map((label) => (
              <option key={label.id} value={label.id}>
                {label.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={clearFilters}
            disabled={!filtering}
            className="rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:border-zinc-500"
          >
            Clear
          </button>
        </div>
      </div>

      {filtering ? (
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Showing {visibleTasks.length} of {tasks.length} tasks. Dragging
          while filtered places cards relative to the visible ones.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-950 dark:text-red-200"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const column = columns[status];
          const total = totalColumns[status].length;
          return (
            <section
              key={status}
              aria-label={`${taskStatusLabel(status)} column`}
              onDragOver={(event) => {
                if (!draggingId) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (event.target === event.currentTarget) {
                  setDropSpot({
                    status,
                    index: column.filter((task) => task.id !== draggingId).length,
                  });
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                const index =
                  dropSpot?.status === status
                    ? dropSpot.index
                    : column.filter((task) => task.id !== draggingId).length;
                dropAt(status, index);
              }}
              className={`rounded-3xl border bg-zinc-100/70 p-4 transition dark:bg-zinc-900/60 ${
                draggingId && dropSpot?.status === status
                  ? "border-accent"
                  : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              <h2 className="flex items-center justify-between px-1 text-sm font-bold tracking-wide uppercase">
                {taskStatusLabel(status)}
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {filtering ? `${column.length}/${total}` : total}
                </span>
              </h2>

              <div className="mt-4 space-y-3">
                {column.map((task, index) => {
                  const overdue = isOverdue(task);
                  const visibleIndex = column
                    .filter((entry) => entry.id !== draggingId)
                    .findIndex((entry) => entry.id === task.id);
                  const showLineBefore =
                    draggingId !== null &&
                    draggingId !== task.id &&
                    dropSpot?.status === status &&
                    dropSpot.index === visibleIndex;
                  return (
                    <div key={task.id}>
                      {showLineBefore ? (
                        <div className="mb-3 h-1 rounded-full bg-accent" aria-hidden="true" />
                      ) : null}
                      <article
                        draggable={movingId === null}
                        onDragStart={(event) => {
                          setDraggingId(task.id);
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", task.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDropSpot(null);
                        }}
                        onDragOver={(event) => {
                          if (!draggingId || draggingId === task.id) return;
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                          const rect = event.currentTarget.getBoundingClientRect();
                          const after = event.clientY > rect.top + rect.height / 2;
                          setDropSpot({
                            status,
                            index: visibleIndex + (after ? 1 : 0),
                          });
                        }}
                        className={`rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 ${
                          draggingId === task.id ? "opacity-40" : ""
                        } ${movingId === task.id ? "opacity-60" : ""}`}
                      >
                        <p
                          className={`font-bold break-words ${
                            task.status === "DONE"
                              ? "text-zinc-600 line-through dark:text-zinc-400"
                              : ""
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${priorityPillClass[task.priority]}`}
                          >
                            {taskPriorityLabel(task.priority)}
                          </span>
                          {task.labels.map((label) => (
                            <span
                              key={label.id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: label.color }}
                                aria-hidden="true"
                              />
                              {label.name}
                            </span>
                          ))}
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                          <span className="flex min-w-0 items-center gap-2">
                            {task.assigneeName ? (
                              <>
                                <span
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white"
                                  aria-hidden="true"
                                >
                                  {initials(task.assigneeName)}
                                </span>
                                <span className="truncate">{task.assigneeName}</span>
                              </>
                            ) : (
                              <span>Unassigned</span>
                            )}
                          </span>
                          {task.dueDate ? (
                            <span
                              className={
                                overdue
                                  ? "shrink-0 font-bold text-red-600 dark:text-red-400"
                                  : "shrink-0"
                              }
                            >
                              {formatDue(task.dueDate)}
                              {overdue ? " · overdue" : ""}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-3 flex items-center gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” to the previous column`}
                            disabled={task.status === "TODO" || movingId !== null}
                            onClick={() => moveToColumn(task, -1)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-zinc-300 px-3 py-1 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:border-zinc-500"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” to the next column`}
                            disabled={task.status === "DONE" || movingId !== null}
                            onClick={() => moveToColumn(task, 1)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-zinc-300 px-3 py-1 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:border-zinc-500"
                          >
                            →
                          </button>
                          <span className="flex-1" />
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” up`}
                            disabled={index === 0 || movingId !== null}
                            onClick={() => reorder(task, -1)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-zinc-300 px-3 py-1 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:border-zinc-500"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” down`}
                            disabled={index === column.length - 1 || movingId !== null}
                            onClick={() => reorder(task, 1)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-zinc-300 px-3 py-1 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:border-zinc-500"
                          >
                            ↓
                          </button>
                        </div>
                      </article>
                    </div>
                  );
                })}

                {draggingId &&
                dropSpot?.status === status &&
                dropSpot.index >=
                  column.filter((task) => task.id !== draggingId).length ? (
                  <div className="h-1 rounded-full bg-accent" aria-hidden="true" />
                ) : null}

                {column.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
                    {filtering
                      ? "No matching tasks here."
                      : total === 0
                        ? "No tasks here yet. Drag a card in, or add tasks from the project page."
                        : "No tasks here."}
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
