import { describe, expect, it } from "vitest";
import { isTaskOverdue, sortByPosition, taskProgress } from "@/lib/tasks";

describe("taskProgress", () => {
  it("returns 0 for an empty task list", () => {
    expect(taskProgress([])).toBe(0);
  });

  it("counts only DONE tasks and rounds to a whole percent", () => {
    const tasks = [
      { status: "DONE" as const },
      { status: "DONE" as const },
      { status: "IN_PROGRESS" as const },
    ];
    expect(taskProgress(tasks)).toBe(67);
  });

  it("returns 100 when every task is done", () => {
    expect(taskProgress([{ status: "DONE" }, { status: "DONE" }])).toBe(100);
  });
});

describe("isTaskOverdue", () => {
  const now = new Date("2026-12-18T12:00:00Z");

  it("flags an unfinished task whose due date has passed", () => {
    expect(
      isTaskOverdue({ status: "TODO", dueDate: new Date("2026-12-17T12:00:00Z") }, now),
    ).toBe(true);
  });

  it("never flags a done task, even past its due date", () => {
    expect(
      isTaskOverdue({ status: "DONE", dueDate: new Date("2026-12-17T12:00:00Z") }, now),
    ).toBe(false);
  });

  it("does not flag tasks without a due date or due in the future", () => {
    expect(isTaskOverdue({ status: "TODO", dueDate: null }, now)).toBe(false);
    expect(
      isTaskOverdue({ status: "IN_PROGRESS", dueDate: new Date("2026-12-19T12:00:00Z") }, now),
    ).toBe(false);
  });
});

describe("sortByPosition", () => {
  it("orders tasks by ascending position without mutating the input", () => {
    const tasks = [
      { id: "c", position: 3 },
      { id: "a", position: 1 },
      { id: "b", position: 2 },
    ];
    expect(sortByPosition(tasks).map((task) => task.id)).toEqual(["a", "b", "c"]);
    expect(tasks.map((task) => task.id)).toEqual(["c", "a", "b"]);
  });

  it("keeps arrival order for equal positions", () => {
    const tasks = [
      { id: "first", position: 1 },
      { id: "second", position: 1 },
    ];
    expect(sortByPosition(tasks).map((task) => task.id)).toEqual(["first", "second"]);
  });
});
