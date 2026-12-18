import { describe, expect, it } from "vitest";
import {
  activityBuckets,
  assignedToUser,
  completionPercent,
  summarizeTasks,
  upcomingDeadlines,
  type DashboardTaskLike,
} from "@/lib/dashboard";

const now = new Date("2026-12-18T12:00:00Z");

function task(overrides: Partial<DashboardTaskLike> = {}): DashboardTaskLike {
  return {
    status: "TODO",
    dueDate: null,
    completedAt: null,
    createdAt: new Date("2026-12-18T09:00:00Z"),
    assigneeId: null,
    ...overrides,
  };
}

describe("summarizeTasks", () => {
  it("counts statuses, overdue, and completion from real rows", () => {
    const summary = summarizeTasks(
      [
        task({ status: "DONE", completedAt: now }),
        task({ status: "DONE", dueDate: new Date("2026-12-01T00:00:00Z") }),
        task({ status: "IN_PROGRESS", dueDate: new Date("2026-12-17T00:00:00Z") }),
        task({ status: "TODO", dueDate: new Date("2026-12-20T00:00:00Z") }),
        task({ status: "TODO" }),
      ],
      now,
    );
    expect(summary).toEqual({
      total: 5,
      todo: 2,
      inProgress: 1,
      done: 2,
      // Only the unfinished past-due task; the done one never counts.
      overdue: 1,
      completionPercent: 40,
    });
  });

  it("returns honest zeros for an empty workspace", () => {
    expect(summarizeTasks([], now)).toEqual({
      total: 0,
      todo: 0,
      inProgress: 0,
      done: 0,
      overdue: 0,
      completionPercent: 0,
    });
  });
});

describe("completionPercent", () => {
  it("rounds to a whole percent and guards empty totals", () => {
    expect(completionPercent(2, 3)).toBe(67);
    expect(completionPercent(1, 8)).toBe(13);
    expect(completionPercent(0, 0)).toBe(0);
    expect(completionPercent(3, 3)).toBe(100);
  });
});

describe("activityBuckets", () => {
  it("returns 14 UTC days ending today, oldest first", () => {
    const buckets = activityBuckets([], now);
    expect(buckets).toHaveLength(14);
    expect(buckets[0].day).toBe("2026-12-05");
    expect(buckets[13].day).toBe("2026-12-18");
    expect(buckets[13].isToday).toBe(true);
    expect(buckets.slice(0, 13).every((bucket) => !bucket.isToday)).toBe(true);
    expect(
      buckets.every((bucket) => bucket.completed === 0 && bucket.created === 0),
    ).toBe(true);
  });

  it("buckets by UTC calendar day, including both window edges", () => {
    const buckets = activityBuckets(
      [
        // First day of the window, just after UTC midnight.
        task({
          createdAt: new Date("2026-12-05T00:00:01Z"),
          completedAt: new Date("2026-12-05T23:59:59Z"),
          status: "DONE",
        }),
        // Today.
        task({
          createdAt: new Date("2026-12-18T00:30:00Z"),
          completedAt: new Date("2026-12-18T11:59:00Z"),
          status: "DONE",
        }),
        // Created before the window, completed inside it.
        task({
          createdAt: new Date("2026-11-30T10:00:00Z"),
          completedAt: new Date("2026-12-10T10:00:00Z"),
          status: "DONE",
        }),
        // Entirely before the window: counts nowhere.
        task({
          createdAt: new Date("2026-12-04T23:59:59Z"),
          completedAt: new Date("2026-12-04T23:59:59Z"),
          status: "DONE",
        }),
        // Future timestamps: counts nowhere.
        task({
          createdAt: new Date("2026-12-19T00:00:00Z"),
          completedAt: new Date("2026-12-19T00:00:00Z"),
          status: "DONE",
        }),
      ],
      now,
    );
    const byDay = new Map(buckets.map((bucket) => [bucket.day, bucket]));
    expect(byDay.get("2026-12-05")).toMatchObject({ created: 1, completed: 1 });
    expect(byDay.get("2026-12-10")).toMatchObject({ created: 0, completed: 1 });
    expect(byDay.get("2026-12-18")).toMatchObject({ created: 1, completed: 1 });
    expect(buckets.reduce((sum, bucket) => sum + bucket.created, 0)).toBe(2);
    expect(buckets.reduce((sum, bucket) => sum + bucket.completed, 0)).toBe(3);
  });

  it("puts a late-evening UTC completion on that UTC day, not the next", () => {
    // 23:30 UTC is already tomorrow in UTC+7, but buckets are UTC by
    // design so every member sees the same chart.
    const buckets = activityBuckets(
      [
        task({
          status: "DONE",
          createdAt: new Date("2026-12-17T23:30:00Z"),
          completedAt: new Date("2026-12-17T23:30:00Z"),
        }),
      ],
      now,
    );
    const byDay = new Map(buckets.map((bucket) => [bucket.day, bucket]));
    expect(byDay.get("2026-12-17")).toMatchObject({ created: 1, completed: 1 });
    expect(byDay.get("2026-12-18")).toMatchObject({ created: 0, completed: 0 });
  });
});

describe("upcomingDeadlines", () => {
  it("lists unfinished dated tasks soonest first, overdue leading", () => {
    const tasks = [
      task({ dueDate: new Date("2026-12-25T00:00:00Z") }),
      task({ status: "DONE", dueDate: new Date("2026-12-10T00:00:00Z") }),
      task({ dueDate: new Date("2026-12-16T00:00:00Z") }),
      task({ status: "IN_PROGRESS", dueDate: new Date("2026-12-19T00:00:00Z") }),
      task({}),
    ];
    expect(
      upcomingDeadlines(tasks).map((entry) =>
        entry.dueDate?.toISOString().slice(0, 10),
      ),
    ).toEqual(["2026-12-16", "2026-12-19", "2026-12-25"]);
  });

  it("respects the limit", () => {
    const tasks = Array.from({ length: 10 }, (_, index) =>
      task({ dueDate: new Date(Date.UTC(2026, 11, 19 + index)) }),
    );
    expect(upcomingDeadlines(tasks, 3)).toHaveLength(3);
  });
});

describe("assignedToUser", () => {
  it("returns only my unfinished tasks, dated first by due date", () => {
    const mine = { assigneeId: "me" };
    const tasks = [
      task({ ...mine, createdAt: new Date("2026-12-18T08:00:00Z") }),
      task({ assigneeId: "someone-else", dueDate: new Date("2026-12-19T00:00:00Z") }),
      task({ ...mine, status: "DONE", dueDate: new Date("2026-12-19T00:00:00Z") }),
      task({ ...mine, dueDate: new Date("2026-12-22T00:00:00Z") }),
      task({ ...mine, dueDate: new Date("2026-12-20T00:00:00Z") }),
      task({ ...mine, createdAt: new Date("2026-12-18T10:00:00Z") }),
    ];
    const result = assignedToUser(tasks, "me");
    expect(result).toHaveLength(4);
    expect(result[0].dueDate?.toISOString().slice(0, 10)).toBe("2026-12-20");
    expect(result[1].dueDate?.toISOString().slice(0, 10)).toBe("2026-12-22");
    // Undated tasks follow, newest first.
    expect(result[2].createdAt.toISOString()).toBe("2026-12-18T10:00:00.000Z");
    expect(result[3].createdAt.toISOString()).toBe("2026-12-18T08:00:00.000Z");
  });
});
