import { describe, expect, it } from "vitest";
import {
  filterBoardTasks,
  groupTasksByStatus,
  insertionPosition,
  moveTaskInList,
  neighboursAtIndex,
  renumberedPositions,
  type BoardTaskLike,
} from "@/lib/board";

function task(overrides: Partial<BoardTaskLike> & { id: string }): BoardTaskLike {
  return {
    title: overrides.id,
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: null,
    position: 1024,
    labels: [],
    ...overrides,
  };
}

describe("insertionPosition", () => {
  it("places the first card of an empty column at one step", () => {
    expect(insertionPosition(null, null)).toBe(1024);
  });

  it("places a card before the first neighbour one step above it", () => {
    expect(insertionPosition(null, 1024)).toBe(0);
    expect(insertionPosition(null, 512)).toBe(-512);
  });

  it("places a card after the last neighbour one step below it", () => {
    expect(insertionPosition(2048, null)).toBe(3072);
  });

  it("splits the gap between two neighbours", () => {
    expect(insertionPosition(1024, 2048)).toBe(1536);
    expect(insertionPosition(1024, 1536)).toBe(1280);
  });

  it("refuses to split an exhausted gap so the column renumbers", () => {
    expect(insertionPosition(1024, 1024)).toBeNull();
    expect(insertionPosition(1024, 1024 + 1e-7)).toBeNull();
    expect(insertionPosition(1024, 1024 + 0.001)).not.toBeNull();
  });
});

describe("renumberedPositions", () => {
  it("returns evenly spaced positions in order", () => {
    expect(renumberedPositions(0)).toEqual([]);
    expect(renumberedPositions(3)).toEqual([1024, 2048, 3072]);
  });
});

describe("groupTasksByStatus", () => {
  it("groups into the three columns sorted by position", () => {
    const columns = groupTasksByStatus([
      task({ id: "b", status: "TODO", position: 2048 }),
      task({ id: "a", status: "TODO", position: 1024 }),
      task({ id: "c", status: "DONE", position: 1024 }),
      task({ id: "d", status: "IN_PROGRESS", position: 512 }),
    ]);
    expect(columns.TODO.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(columns.IN_PROGRESS.map((entry) => entry.id)).toEqual(["d"]);
    expect(columns.DONE.map((entry) => entry.id)).toEqual(["c"]);
  });

  it("keeps empty columns empty", () => {
    const columns = groupTasksByStatus([]);
    expect(columns).toEqual({ TODO: [], IN_PROGRESS: [], DONE: [] });
  });
});

describe("filterBoardTasks", () => {
  const tasks = [
    task({
      id: "a",
      title: "Fix login bug",
      priority: "URGENT",
      assigneeId: "ben",
      labels: [{ id: "bug" }],
    }),
    task({
      id: "b",
      title: "Draft launch post",
      status: "IN_PROGRESS",
      priority: "HIGH",
      assigneeId: "ana",
      labels: [{ id: "content" }],
    }),
    task({ id: "c", title: "Review copy", priority: "LOW" }),
  ];

  it("searches titles case-insensitively", () => {
    expect(filterBoardTasks(tasks, { query: "LAUNCH" }).map((t) => t.id)).toEqual(["b"]);
  });

  it("filters by priority and assignee like the task list", () => {
    expect(filterBoardTasks(tasks, { priority: "URGENT" }).map((t) => t.id)).toEqual(["a"]);
    expect(filterBoardTasks(tasks, { assigneeId: "unassigned" }).map((t) => t.id)).toEqual(["c"]);
    expect(filterBoardTasks(tasks, { assigneeId: "ana" }).map((t) => t.id)).toEqual(["b"]);
  });

  it("filters by label", () => {
    expect(filterBoardTasks(tasks, { labelId: "bug" }).map((t) => t.id)).toEqual(["a"]);
    expect(filterBoardTasks(tasks, { labelId: "missing" })).toEqual([]);
  });

  it("combines filters", () => {
    expect(
      filterBoardTasks(tasks, { query: "fix", labelId: "content" }),
    ).toEqual([]);
    expect(
      filterBoardTasks(tasks, { query: "fix", labelId: "bug", priority: "URGENT" }).map(
        (t) => t.id,
      ),
    ).toEqual(["a"]);
  });
});

describe("neighboursAtIndex", () => {
  const column = [task({ id: "a" }), task({ id: "b" }), task({ id: "c" })];

  it("resolves start, middle, and end", () => {
    expect(neighboursAtIndex(column, 0)).toEqual({
      beforeTaskId: null,
      afterTaskId: "a",
    });
    expect(neighboursAtIndex(column, 2)).toEqual({
      beforeTaskId: "b",
      afterTaskId: "c",
    });
    expect(neighboursAtIndex(column, 3)).toEqual({
      beforeTaskId: "c",
      afterTaskId: null,
    });
  });

  it("clamps out-of-range indexes and handles empty columns", () => {
    expect(neighboursAtIndex(column, 99).beforeTaskId).toBe("c");
    expect(neighboursAtIndex(column, -5).afterTaskId).toBe("a");
    expect(neighboursAtIndex([], 0)).toEqual({
      beforeTaskId: null,
      afterTaskId: null,
    });
  });
});

describe("moveTaskInList", () => {
  const tasks = [
    task({ id: "a", status: "TODO", position: 1024 }),
    task({ id: "b", status: "TODO", position: 2048 }),
    task({ id: "c", status: "IN_PROGRESS", position: 1024 }),
  ];

  it("moves a card to another column between neighbours", () => {
    const moved = moveTaskInList(tasks, "a", {
      status: "IN_PROGRESS",
      beforeTaskId: null,
      afterTaskId: "c",
    });
    const a = moved.find((entry) => entry.id === "a");
    expect(a?.status).toBe("IN_PROGRESS");
    expect(a?.position).toBe(0);
    expect(groupTasksByStatus(moved).IN_PROGRESS.map((t) => t.id)).toEqual(["a", "c"]);
  });

  it("reorders within a column", () => {
    const moved = moveTaskInList(tasks, "b", {
      status: "TODO",
      beforeTaskId: null,
      afterTaskId: "a",
    });
    expect(groupTasksByStatus(moved).TODO.map((t) => t.id)).toEqual(["b", "a"]);
  });

  it("renumbers the column when the gap is exhausted", () => {
    const tight = [
      task({ id: "a", status: "TODO", position: 1024 }),
      task({ id: "b", status: "TODO", position: 1024 }),
      task({ id: "c", status: "TODO", position: 1024 }),
    ];
    const moved = moveTaskInList(tight, "c", {
      status: "TODO",
      beforeTaskId: "a",
      afterTaskId: "b",
    });
    const columns = groupTasksByStatus(moved);
    expect(columns.TODO.map((t) => t.id)).toEqual(["a", "c", "b"]);
    expect(columns.TODO.map((t) => t.position)).toEqual([1024, 2048, 3072]);
  });

  it("leaves the list unchanged for unknown task or neighbours", () => {
    expect(
      moveTaskInList(tasks, "missing", {
        status: "DONE",
        beforeTaskId: null,
        afterTaskId: null,
      }),
    ).toBe(tasks);
    expect(
      moveTaskInList(tasks, "a", {
        status: "DONE",
        beforeTaskId: "missing",
        afterTaskId: null,
      }),
    ).toBe(tasks);
  });
});
