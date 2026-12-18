import { describe, expect, it } from "vitest";
import {
  isUnread,
  notificationHref,
  relativeTime,
  unreadCount,
} from "@/lib/notifications";

const at = (iso: string) => ({ createdAt: new Date(iso) });

describe("notification unread marker", () => {
  const events = [
    at("2026-12-18T10:00:00Z"),
    at("2026-12-18T11:00:00Z"),
    at("2026-12-18T12:00:00Z"),
  ];

  it("counts everything unread before the panel is ever opened", () => {
    expect(unreadCount(events, null)).toBe(3);
    expect(isUnread(events[0], null)).toBe(true);
  });

  it("counts only events newer than the read marker", () => {
    const marker = new Date("2026-12-18T11:00:00Z");
    expect(unreadCount(events, marker)).toBe(1);
    expect(isUnread(events[1], marker)).toBe(false);
    expect(isUnread(events[2], marker)).toBe(true);
  });

  it("clears the dot once the marker passes the newest event", () => {
    expect(unreadCount(events, new Date("2026-12-18T12:00:01Z"))).toBe(0);
  });
});

describe("notification links", () => {
  it("lands project events on the project page", () => {
    expect(notificationHref({ kind: "TASK_CREATED", projectId: "p1" })).toBe(
      "/dashboard/projects/p1",
    );
    expect(notificationHref({ kind: "PROJECT_DELETED", projectId: null })).toBe(
      "/dashboard",
    );
  });

  it("lands member events on the members page", () => {
    expect(notificationHref({ kind: "MEMBER_JOINED", projectId: null })).toBe(
      "/dashboard/members",
    );
  });
});

describe("relative time", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  it("formats recent activity compactly", () => {
    expect(relativeTime(new Date("2026-12-18T11:59:30Z"), now)).toBe("just now");
    expect(relativeTime(new Date("2026-12-18T11:30:00Z"), now)).toBe("30m ago");
    expect(relativeTime(new Date("2026-12-18T09:00:00Z"), now)).toBe("3h ago");
    expect(relativeTime(new Date("2026-12-16T12:00:00Z"), now)).toBe("2d ago");
  });
});
