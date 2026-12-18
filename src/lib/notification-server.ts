import { db } from "@/lib/db";
import { unreadCount, type NotificationEvent } from "@/lib/notifications";
import { getMembership } from "@/lib/workspace-server";

// Server-side notification feed for one workspace: the recorded
// activity events plus this user's read marker. Gated on membership
// like every other lookup — a non-member gets null, never the feed.

export type WorkspaceNotifications = {
  events: NotificationEvent[];
  lastReadAt: Date | null;
  unread: number;
};

export async function getWorkspaceNotifications(
  userId: string,
  workspaceId: string,
): Promise<WorkspaceNotifications | null> {
  const membership = await getMembership(userId, workspaceId);
  if (!membership) return null;

  const [rows, state] = await Promise.all([
    db.activityEvent.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        kind: true,
        title: true,
        detail: true,
        projectId: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
    db.notificationState.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: { lastReadAt: true },
    }),
  ]);

  const events: NotificationEvent[] = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    detail: row.detail,
    actorName: row.actor?.name ?? null,
    projectId: row.projectId,
    createdAt: row.createdAt,
  }));
  const lastReadAt = state?.lastReadAt ?? null;
  return { events, lastReadAt, unread: unreadCount(events, lastReadAt) };
}

type ActivityClient = Pick<typeof db, "activityEvent">;

export type ActivityInput = {
  workspaceId: string;
  actorId: string | null;
  projectId?: string | null;
  kind:
    | "WORKSPACE_CREATED"
    | "MEMBER_JOINED"
    | "MEMBER_ROLE_CHANGED"
    | "MEMBER_REMOVED"
    | "MEMBER_LEFT"
    | "PROJECT_CREATED"
    | "PROJECT_ARCHIVED"
    | "PROJECT_RESTORED"
    | "PROJECT_DELETED"
    | "TASK_CREATED"
    | "TASK_MOVED"
    | "TASK_COMPLETED"
    | "TASK_REOPENED"
    | "TASK_DELETED";
  title: string;
  detail?: string | null;
};

/** Record one real workspace event for the notification feed. */
export async function recordActivity(
  client: ActivityClient,
  input: ActivityInput,
): Promise<void> {
  await client.activityEvent.create({
    data: {
      workspaceId: input.workspaceId,
      actorId: input.actorId,
      projectId: input.projectId ?? null,
      kind: input.kind,
      title: input.title,
      detail: input.detail ?? null,
    },
  });
}
