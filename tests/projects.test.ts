import { describe, expect, it } from "vitest";
import {
  LABEL_COLORS,
  canDeleteProject,
  filterTasks,
  formatDueDateInput,
  isLabelColor,
  isTaskPriority,
  isTaskStatus,
  nextCompletedAt,
  nextPosition,
  parseDueDate,
  slugifyProjectName,
  validateLabelName,
  validateProjectDescription,
  validateProjectName,
  validateTaskDescription,
  validateTaskTitle,
  type FilterableTask,
} from "@/lib/projects";

describe("project validation", () => {
  it("accepts a normal name and rejects empty or overlong names", () => {
    expect(validateProjectName("Website redesign")).toBeUndefined();
    expect(validateProjectName("")).toBeTruthy();
    expect(validateProjectName("   ")).toBeTruthy();
    expect(validateProjectName("a".repeat(100))).toBeUndefined();
    expect(validateProjectName("a".repeat(101))).toBeTruthy();
  });

  it("bounds the description", () => {
    expect(validateProjectDescription("")).toBeUndefined();
    expect(validateProjectDescription("a".repeat(1000))).toBeUndefined();
    expect(validateProjectDescription("a".repeat(1001))).toBeTruthy();
  });

  it("slugifies project names and never returns empty", () => {
    expect(slugifyProjectName("Website Redesign!")).toBe("website-redesign");
    expect(slugifyProjectName("  Proyek   2026 ")).toBe("proyek-2026");
    expect(slugifyProjectName("Café Menu")).toBe("cafe-menu");
    expect(slugifyProjectName("!!!")).toBe("project");
    expect(slugifyProjectName("")).toBe("project");
  });
});

describe("project permissions", () => {
  it("only Owner and Admin can delete a project", () => {
    expect(canDeleteProject("OWNER")).toBe(true);
    expect(canDeleteProject("ADMIN")).toBe(true);
    expect(canDeleteProject("MEMBER")).toBe(false);
  });
});

describe("task validation", () => {
  it("accepts a normal title and rejects empty or overlong titles", () => {
    expect(validateTaskTitle("Draft announcement")).toBeUndefined();
    expect(validateTaskTitle("")).toBeTruthy();
    expect(validateTaskTitle("a".repeat(200))).toBeUndefined();
    expect(validateTaskTitle("a".repeat(201))).toBeTruthy();
  });

  it("bounds the description", () => {
    expect(validateTaskDescription("")).toBeUndefined();
    expect(validateTaskDescription("a".repeat(5000))).toBeUndefined();
    expect(validateTaskDescription("a".repeat(5001))).toBeTruthy();
  });

  it("recognizes only real statuses and priorities", () => {
    expect(isTaskStatus("TODO")).toBe(true);
    expect(isTaskStatus("IN_PROGRESS")).toBe(true);
    expect(isTaskStatus("DONE")).toBe(true);
    expect(isTaskStatus("ARCHIVED")).toBe(false);
    expect(isTaskPriority("URGENT")).toBe(true);
    expect(isTaskPriority("CRITICAL")).toBe(false);
  });

  it("parses due dates strictly", () => {
    expect(parseDueDate("")).toBeNull();
    expect(parseDueDate("2026-12-31")?.toISOString()).toBe(
      "2026-12-31T12:00:00.000Z",
    );
    expect(parseDueDate("2026-02-31")).toBeUndefined();
    expect(parseDueDate("31-12-2026")).toBeUndefined();
    expect(parseDueDate("tomorrow")).toBeUndefined();
    expect(formatDueDateInput(parseDueDate("2026-12-31")!)).toBe("2026-12-31");
    expect(formatDueDateInput(null)).toBe("");
  });
});

describe("label rules", () => {
  it("validates names", () => {
    expect(validateLabelName("Bug")).toBeUndefined();
    expect(validateLabelName("")).toBeTruthy();
    expect(validateLabelName("a".repeat(41))).toBeTruthy();
  });

  it("only allows palette colors, and the palette has no green", () => {
    for (const color of LABEL_COLORS) {
      expect(isLabelColor(color.value)).toBe(true);
      expect(color.label.toLowerCase()).not.toContain("green");
    }
    expect(isLabelColor("#16a34a")).toBe(false);
    expect(isLabelColor("red")).toBe(false);
  });
});

describe("completed_at transitions", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  const earlier = new Date("2026-12-17T10:00:00Z");

  it("stamps completion when a task becomes Done", () => {
    expect(nextCompletedAt("TODO", "DONE", null, now)).toEqual(now);
    expect(nextCompletedAt("IN_PROGRESS", "DONE", null, now)).toEqual(now);
  });

  it("keeps the original stamp while staying Done", () => {
    expect(nextCompletedAt("DONE", "DONE", earlier, now)).toEqual(earlier);
  });

  it("clears the stamp when a task is reopened", () => {
    expect(nextCompletedAt("DONE", "TODO", earlier, now)).toBeNull();
    expect(nextCompletedAt("DONE", "IN_PROGRESS", earlier, now)).toBeNull();
    expect(nextCompletedAt("TODO", "IN_PROGRESS", null, now)).toBeNull();
  });
});

describe("Kanban positions", () => {
  it("appends after the current maximum with room to spare", () => {
    expect(nextPosition(null)).toBe(1024);
    expect(nextPosition(1024)).toBe(2048);
    expect(nextPosition(1536)).toBe(2560);
  });
});

describe("task search and filters", () => {
  const tasks: (FilterableTask & { id: string })[] = [
    { id: "1", title: "Draft launch post", status: "TODO", priority: "HIGH", assigneeId: "u1" },
    { id: "2", title: "Fix login bug", status: "IN_PROGRESS", priority: "URGENT", assigneeId: "u2" },
    { id: "3", title: "Launch checklist", status: "DONE", priority: "MEDIUM", assigneeId: null },
    { id: "4", title: "Review copy", status: "TODO", priority: "LOW", assigneeId: null },
  ];
  const ids = (list: { id: string }[]) => list.map((task) => task.id);

  it("searches titles case-insensitively", () => {
    expect(ids(filterTasks(tasks, { query: "launch" }))).toEqual(["1", "3"]);
    expect(ids(filterTasks(tasks, { query: "  BUG " }))).toEqual(["2"]);
    expect(ids(filterTasks(tasks, { query: "missing" }))).toEqual([]);
  });

  it("filters by status, priority, and assignee", () => {
    expect(ids(filterTasks(tasks, { status: "TODO" }))).toEqual(["1", "4"]);
    expect(ids(filterTasks(tasks, { priority: "URGENT" }))).toEqual(["2"]);
    expect(ids(filterTasks(tasks, { assigneeId: "u1" }))).toEqual(["1"]);
    expect(ids(filterTasks(tasks, { assigneeId: "unassigned" }))).toEqual([
      "3",
      "4",
    ]);
  });

  it("combines filters and treats empty filters as no filter", () => {
    expect(
      ids(filterTasks(tasks, { query: "launch", status: "DONE" })),
    ).toEqual(["3"]);
    expect(ids(filterTasks(tasks, {}))).toEqual(["1", "2", "3", "4"]);
    expect(
      ids(filterTasks(tasks, { query: "", status: "", priority: "", assigneeId: "" })),
    ).toEqual(["1", "2", "3", "4"]);
  });

  it("unknown status or priority values match nothing", () => {
    expect(ids(filterTasks(tasks, { status: "ARCHIVED" }))).toEqual([]);
    expect(ids(filterTasks(tasks, { priority: "CRITICAL" }))).toEqual([]);
  });
});
