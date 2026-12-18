import { beforeEach, describe, expect, it, vi } from "vitest";

// Integration tests for the server-side permission gates, run against an
// in-memory fake of the Prisma client. These cover the paths unit tests
// cannot: a guessed workspace/project/task ID from another team must
// resolve to null or a rejection, and a Kanban move must never write
// for a non-member. The fake implements only the queries the server
// modules actually make; behaviour against real PostgreSQL is covered
// by the documented end-to-end script (scripts/e2e.mjs).

type Row = Record<string, unknown> & { id: string };

const state = vi.hoisted(() => ({
  users: [] as Row[],
  workspaces: [] as Row[],
  members: [] as Row[],
  projects: [] as Row[],
  tasks: [] as Row[],
  labels: [] as Row[],
  sessions: [] as Row[],
  activityEvents: [] as Row[],
  notificationStates: [] as Row[],
  cookieJar: new Map<string, string>(),
}));

function workspaceOf(id: unknown) {
  return state.workspaces.find((w) => w.id === id);
}
function userOf(id: unknown) {
  return state.users.find((u) => u.id === id);
}
function enrichMember(member: Row) {
  const workspace = workspaceOf(member.workspaceId);
  const user = userOf(member.userId);
  return {
    ...member,
    workspace: {
      id: workspace?.id,
      name: workspace?.name,
      slug: workspace?.slug,
      _count: {
        members: state.members.filter(
          (m) => m.workspaceId === member.workspaceId,
        ).length,
      },
    },
    user: { name: user?.name, email: user?.email },
  };
}
function enrichProject(project: Row) {
  return {
    ...project,
    workspace: { name: workspaceOf(project.workspaceId)?.name },
    _count: {
      tasks: state.tasks.filter((t) => t.projectId === project.id).length,
    },
  };
}
function enrichTask(task: Row) {
  const project = state.projects.find((p) => p.id === task.projectId);
  const assignee = task.assigneeId ? userOf(task.assigneeId) : null;
  const creator = task.createdById ? userOf(task.createdById) : null;
  return {
    ...task,
    assignee: assignee ? { name: assignee.name } : null,
    createdBy: creator ? { name: creator.name } : null,
    labels: [],
    project: { name: project?.name },
  };
}

vi.mock("@/lib/db", () => {
  const db = {
    workspaceMember: {
      findUnique: async ({
        where,
      }: {
        where: { workspaceId_userId: { workspaceId: string; userId: string } };
      }) => {
        const { workspaceId, userId } = where.workspaceId_userId;
        const member = state.members.find(
          (m) => m.workspaceId === workspaceId && m.userId === userId,
        );
        return member ? enrichMember(member) : null;
      },
      findMany: async ({
        where,
      }: {
        where: { userId?: string; workspaceId?: string };
      }) =>
        state.members
          .filter(
            (m) =>
              (where.userId === undefined || m.userId === where.userId) &&
              (where.workspaceId === undefined ||
                m.workspaceId === where.workspaceId),
          )
          .map(enrichMember),
      count: async ({ where }: { where: { workspaceId: string } }) =>
        state.members.filter((m) => m.workspaceId === where.workspaceId)
          .length,
    },
    project: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const project = state.projects.find((p) => p.id === where.id);
        return project ? enrichProject(project) : null;
      },
      findMany: async ({
        where,
      }: {
        where: { workspaceId: string; status?: string };
      }) =>
        state.projects
          .filter(
            (p) =>
              p.workspaceId === where.workspaceId &&
              (where.status === undefined || p.status === where.status),
          )
          .map(enrichProject),
    },
    task: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const task = state.tasks.find((t) => t.id === where.id);
        return task ? enrichTask(task) : null;
      },
      findMany: async ({
        where,
      }: {
        where: {
          projectId?: string;
          status?: string;
          id?: { not: string };
          project?: { workspaceId: string; status: string };
        };
      }) =>
        state.tasks
          .filter((t) => {
            if (where.projectId && t.projectId !== where.projectId)
              return false;
            if (where.status && t.status !== where.status) return false;
            if (where.id && t.id === where.id.not) return false;
            if (where.project) {
              const project = state.projects.find(
                (p) => p.id === t.projectId,
              );
              if (
                !project ||
                project.workspaceId !== where.project.workspaceId ||
                project.status !== where.project.status
              )
                return false;
            }
            return true;
          })
          .sort((a, b) => Number(a.position) - Number(b.position))
          .map(enrichTask),
      groupBy: async ({
        where,
      }: {
        where: { status: string; projectId: { in: string[] } };
      }) =>
        where.projectId.in
          .map((projectId) => ({
            projectId,
            _count: {
              _all: state.tasks.filter(
                (t) => t.projectId === projectId && t.status === where.status,
              ).length,
            },
          }))
          .filter((row) => row._count._all > 0),
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const task = state.tasks.find((t) => t.id === where.id);
        if (!task) throw new Error("task not found");
        Object.assign(task, data);
        return enrichTask(task);
      },
    },
    label: {
      findMany: async ({ where }: { where: { workspaceId: string } }) =>
        state.labels
          .filter((l) => l.workspaceId === where.workspaceId)
          .map((l) => ({ ...l, _count: { tasks: 0 } })),
    },
    session: {
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const session = state.sessions.find(
          (s) => s.tokenHash === where.tokenHash,
        );
        if (!session) return null;
        const user = userOf(session.userId);
        return {
          ...session,
          user: { id: user?.id, name: user?.name, email: user?.email },
        };
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const session = { id: `session-${state.sessions.length + 1}`, ...data };
        state.sessions.push(session as Row);
        return session;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        state.sessions = state.sessions.filter((s) => s.id !== where.id);
      },
      deleteMany: async ({
        where,
      }: {
        where: {
          tokenHash?: string;
          userId?: string;
          expiresAt?: { lt: Date };
        };
      }) => {
        state.sessions = state.sessions.filter((s) => {
          if (where.tokenHash && s.tokenHash === where.tokenHash) return false;
          if (
            where.userId &&
            s.userId === where.userId &&
            where.expiresAt &&
            (s.expiresAt as Date) < where.expiresAt.lt
          )
            return false;
          return true;
        });
      },
    },
    activityEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const event = {
          id: `event-${state.activityEvents.length + 1}`,
          createdAt: new Date(),
          ...data,
        };
        state.activityEvents.push(event as Row);
        return event;
      },
      findMany: async ({
        where,
      }: {
        where: { workspaceId: string };
      }) =>
        state.activityEvents
          .filter((e) => e.workspaceId === where.workspaceId)
          .sort(
            (a, b) =>
              (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime(),
          )
          .map((e) => ({
            ...e,
            actor: e.actorId ? { name: userOf(e.actorId)?.name } : null,
          })),
    },
    notificationState: {
      findUnique: async ({
        where,
      }: {
        where: { userId_workspaceId: { userId: string; workspaceId: string } };
      }) => {
        const { userId, workspaceId } = where.userId_workspaceId;
        return (
          state.notificationStates.find(
            (n) => n.userId === userId && n.workspaceId === workspaceId,
          ) ?? null
        );
      },
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { userId_workspaceId: { userId: string; workspaceId: string } };
        create: Record<string, unknown>;
        update: Record<string, unknown>;
      }) => {
        const { userId, workspaceId } = where.userId_workspaceId;
        const existing = state.notificationStates.find(
          (n) => n.userId === userId && n.workspaceId === workspaceId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const row = { id: `${userId}:${workspaceId}`, ...create };
        state.notificationStates.push(row as Row);
        return row;
      },
    },
    $transaction: async (
      fn: (tx: Record<string, never>) => Promise<unknown>,
    ) => fn(db as unknown as Record<string, never>),
  };
  return { db };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      state.cookieJar.has(name)
        ? { name, value: state.cookieJar.get(name) }
        : undefined,
    set: (name: string, value: string) => {
      if (value) state.cookieJar.set(name, value);
      else state.cookieJar.delete(name);
    },
  }),
}));

import { hashSessionToken } from "@/lib/auth";
import { moveTask } from "@/lib/board-server";
import { getWorkspaceDashboard } from "@/lib/dashboard-server";
import { getWorkspaceNotifications } from "@/lib/notification-server";
import {
  getProjectAccess,
  listLabels,
  listProjectTasks,
  listProjects,
} from "@/lib/project-server";
import { destroySession, getCurrentUser } from "@/lib/session";
import {
  getActiveWorkspace,
  getMembership,
  listUserWorkspaces,
  listWorkspaceMembers,
} from "@/lib/workspace-server";

const now = new Date("2026-12-18T12:00:00Z");

function seed() {
  state.users = [
    { id: "alice", name: "Alice", email: "alice@example.com" },
    { id: "bob", name: "Bob", email: "bob@example.com" },
    { id: "carol", name: "Carol", email: "carol@example.com" },
  ];
  state.workspaces = [
    { id: "ws-alpha", name: "Alpha", slug: "alpha" },
    { id: "ws-beta", name: "Beta", slug: "beta" },
  ];
  state.members = [
    {
      id: "m1",
      workspaceId: "ws-alpha",
      userId: "alice",
      role: "OWNER",
      createdAt: now,
    },
    {
      id: "m2",
      workspaceId: "ws-alpha",
      userId: "bob",
      role: "MEMBER",
      createdAt: now,
    },
    {
      id: "m3",
      workspaceId: "ws-beta",
      userId: "carol",
      role: "OWNER",
      createdAt: now,
    },
  ];
  state.projects = [
    {
      id: "proj-alpha",
      workspaceId: "ws-alpha",
      name: "Launch",
      slug: "launch",
      description: null,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "proj-beta",
      workspaceId: "ws-beta",
      name: "Secret",
      slug: "secret",
      description: null,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    },
  ];
  state.tasks = [
    {
      id: "task-1",
      projectId: "proj-alpha",
      title: "Write spec",
      description: null,
      status: "TODO",
      priority: "HIGH",
      assigneeId: "bob",
      createdById: "alice",
      dueDate: null,
      position: 1024,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "task-2",
      projectId: "proj-alpha",
      title: "Ship it",
      description: null,
      status: "DONE",
      priority: "LOW",
      assigneeId: null,
      createdById: "alice",
      dueDate: null,
      position: 1024,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "task-beta",
      projectId: "proj-beta",
      title: "Beta task",
      description: null,
      status: "TODO",
      priority: "LOW",
      assigneeId: "carol",
      createdById: "carol",
      dueDate: null,
      position: 1024,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
  state.labels = [
    { id: "label-1", workspaceId: "ws-alpha", name: "Bug", color: "red" },
  ];
  state.sessions = [];
  state.activityEvents = [
    {
      id: "event-alpha",
      workspaceId: "ws-alpha",
      actorId: "bob",
      projectId: "proj-alpha",
      kind: "TASK_CREATED",
      title: "Task created: Write spec",
      detail: "Launch",
      createdAt: now,
    },
    {
      id: "event-beta",
      workspaceId: "ws-beta",
      actorId: "carol",
      projectId: "proj-beta",
      kind: "TASK_CREATED",
      title: "Task created: Beta task",
      detail: "Secret",
      createdAt: now,
    },
  ];
  state.notificationStates = [];
  state.cookieJar.clear();
}

beforeEach(seed);

describe("workspace permission gate", () => {
  it("returns the role for a member and null for an outsider", async () => {
    await expect(getMembership("alice", "ws-alpha")).resolves.toMatchObject({
      role: "OWNER",
      workspaceName: "Alpha",
    });
    await expect(getMembership("carol", "ws-alpha")).resolves.toBeNull();
    await expect(getMembership("alice", "")).resolves.toBeNull();
  });

  it("lists only the workspaces the user belongs to", async () => {
    const workspaces = await listUserWorkspaces("carol");
    expect(workspaces.map((w) => w.id)).toEqual(["ws-beta"]);
  });

  it("ignores a cookie pointing at a workspace the user left or guessed", async () => {
    state.cookieJar.set("taskflow_workspace", "ws-beta");
    const { active } = await getActiveWorkspace("alice");
    expect(active?.id).toBe("ws-alpha");
  });

  it("hides the member list from non-members and orders by role rank", async () => {
    await expect(listWorkspaceMembers("carol", "ws-alpha")).resolves.toBeNull();
    const members = await listWorkspaceMembers("bob", "ws-alpha");
    expect(members?.map((m) => m.role)).toEqual(["OWNER", "MEMBER"]);
  });
});

describe("project permission gate", () => {
  it("resolves a guessed project from another workspace to null", async () => {
    await expect(getProjectAccess("carol", "proj-alpha")).resolves.toBeNull();
    await expect(getProjectAccess("alice", "proj-beta")).resolves.toBeNull();
    await expect(getProjectAccess("bob", "proj-alpha")).resolves.toMatchObject(
      { role: "MEMBER" },
    );
  });

  it("returns null lists for non-members instead of empty data", async () => {
    await expect(listProjects("carol", "ws-alpha")).resolves.toBeNull();
    await expect(listProjectTasks("carol", "proj-alpha")).resolves.toBeNull();
    await expect(listLabels("carol", "ws-alpha")).resolves.toBeNull();
  });

  it("counts tasks and done tasks per project for members", async () => {
    const projects = await listProjects("alice", "ws-alpha");
    expect(projects).toHaveLength(1);
    expect(projects?.[0]).toMatchObject({ taskCount: 2, doneCount: 1 });
  });
});

describe("dashboard permission gate", () => {
  it("gives a non-member null, never numbers", async () => {
    await expect(
      getWorkspaceDashboard("carol", "ws-alpha", now),
    ).resolves.toBeNull();
  });

  it("scopes every number to the member's own workspace", async () => {
    const dashboard = await getWorkspaceDashboard("alice", "ws-alpha", now);
    expect(dashboard?.summary.total).toBe(2);
    expect(dashboard?.summary.done).toBe(1);
    expect(dashboard?.memberCount).toBe(2);
    expect(
      dashboard?.recentActivity.every((e) => e.projectId === "proj-alpha"),
    ).toBe(true);
  });
});

describe("Kanban move permission gate", () => {
  const move = {
    taskId: "task-1",
    projectId: "proj-alpha",
    status: "DONE",
    beforeTaskId: null,
    afterTaskId: null,
  };

  it("rejects a non-member and writes nothing", async () => {
    const result = await moveTask("carol", move);
    expect(result.ok).toBe(false);
    expect(state.tasks.find((t) => t.id === "task-1")?.status).toBe("TODO");
  });

  it("rejects moving a task through a project it does not belong to", async () => {
    const result = await moveTask("carol", {
      ...move,
      projectId: "proj-beta",
    });
    expect(result.ok).toBe(false);
    expect(state.tasks.find((t) => t.id === "task-1")?.status).toBe("TODO");
  });

  it("rejects neighbours outside the target column", async () => {
    const result = await moveTask("alice", {
      ...move,
      status: "IN_PROGRESS",
      beforeTaskId: "task-beta",
    });
    expect(result.ok).toBe(false);
  });

  it("stamps completedAt moving into Done and clears it reopening", async () => {
    const done = await moveTask("bob", move);
    expect(done.ok).toBe(true);
    if (done.ok) expect(done.task.completedAt).not.toBeNull();

    const reopened = await moveTask("bob", { ...move, status: "TODO" });
    expect(reopened.ok).toBe(true);
    if (reopened.ok) expect(reopened.task.completedAt).toBeNull();
  });

  it("renumbers the column when neighbours are too close to split", async () => {
    state.tasks.push({
      id: "task-3",
      projectId: "proj-alpha",
      title: "Tight neighbour",
      description: null,
      status: "DONE",
      priority: "LOW",
      assigneeId: null,
      createdById: "alice",
      dueDate: null,
      position: 1024 + 1e-9,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const result = await moveTask("alice", {
      ...move,
      beforeTaskId: "task-2",
      afterTaskId: "task-3",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.columnPositions?.map((p) => p.position)).toEqual([
        1024, 2048, 3072,
      ]);
      expect(result.task.position).toBe(2048);
    }
  });
});

describe("notification permission gate", () => {
  it("gives a non-member null, never the feed", async () => {
    await expect(
      getWorkspaceNotifications("carol", "ws-alpha"),
    ).resolves.toBeNull();
  });

  it("scopes the feed to the member's own workspace and counts unread", async () => {
    const feed = await getWorkspaceNotifications("alice", "ws-alpha");
    expect(feed?.events.map((e) => e.id)).toEqual(["event-alpha"]);
    expect(feed?.unread).toBe(1);
    expect(feed?.events[0].actorName).toBe("Bob");
  });

  it("clears unread once the read marker passes the newest event", async () => {
    state.notificationStates = [
      {
        id: "alice:ws-alpha",
        userId: "alice",
        workspaceId: "ws-alpha",
        lastReadAt: new Date(now.getTime() + 1000),
      },
    ];
    const feed = await getWorkspaceNotifications("alice", "ws-alpha");
    expect(feed?.unread).toBe(0);
  });

  it("records a real event when a card moves to Done", async () => {
    const result = await moveTask("bob", {
      taskId: "task-1",
      projectId: "proj-alpha",
      status: "DONE",
      beforeTaskId: null,
      afterTaskId: null,
    });
    expect(result.ok).toBe(true);
    const recorded = state.activityEvents.filter(
      (e) => e.kind === "TASK_COMPLETED",
    );
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({
      workspaceId: "ws-alpha",
      actorId: "bob",
      title: "Task completed: Write spec",
    });
  });
});

describe("session gate", () => {
  it("returns null without a cookie and never needs the database", async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("returns the user for a live session and deletes an expired one", async () => {
    state.sessions = [
      {
        id: "s-live",
        tokenHash: hashSessionToken("live-token"),
        userId: "alice",
        expiresAt: new Date(Date.now() + 60_000),
      },
      {
        id: "s-old",
        tokenHash: hashSessionToken("old-token"),
        userId: "alice",
        expiresAt: new Date(Date.now() - 60_000),
      },
    ];
    state.cookieJar.set("taskflow_session", "live-token");
    await expect(getCurrentUser()).resolves.toMatchObject({ id: "alice" });

    state.cookieJar.set("taskflow_session", "old-token");
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(state.sessions.map((s) => s.id)).toEqual(["s-live"]);
  });

  it("logout deletes the session row so the token cannot be reused", async () => {
    state.sessions = [
      {
        id: "s-live",
        tokenHash: hashSessionToken("live-token"),
        userId: "alice",
        expiresAt: new Date(Date.now() + 60_000),
      },
    ];
    state.cookieJar.set("taskflow_session", "live-token");
    await destroySession();
    expect(state.sessions).toHaveLength(0);

    state.cookieJar.set("taskflow_session", "live-token");
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});
