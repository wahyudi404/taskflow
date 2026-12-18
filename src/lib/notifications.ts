// Pure notification helpers, shared by the server feed and tests.

export type NotificationEvent = {
  id: string;
  kind: string;
  title: string;
  detail: string | null;
  actorName: string | null;
  projectId: string | null;
  createdAt: Date;
};

/** Events strictly newer than the read marker are unread. */
export function unreadCount(
  events: Pick<NotificationEvent, "createdAt">[],
  lastReadAt: Date | null,
): number {
  if (!lastReadAt) return events.length;
  const marker = lastReadAt.getTime();
  return events.filter((event) => event.createdAt.getTime() > marker).length;
}

export function isUnread(
  event: Pick<NotificationEvent, "createdAt">,
  lastReadAt: Date | null,
): boolean {
  return !lastReadAt || event.createdAt.getTime() > lastReadAt.getTime();
}

/** Where tapping a notification should land. */
export function notificationHref(event: Pick<NotificationEvent, "kind" | "projectId">): string {
  if (event.projectId) return `/dashboard/projects/${event.projectId}`;
  if (event.kind.startsWith("MEMBER_")) return "/dashboard/members";
  return "/dashboard";
}

export function relativeTime(at: Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.floor((now.getTime() - at.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return at.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
