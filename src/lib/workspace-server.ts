import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { WorkspaceRole } from "@/lib/workspaces";

// Server-side workspace lookups. The active workspace is remembered in
// a cookie, but the cookie is only a hint: every request re-checks
// that the signed-in user is really a member, so a guessed or stale
// workspace ID grants nothing.

export const WORKSPACE_COOKIE = "taskflow_workspace";

export type WorkspaceSummary = {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
  memberCount: number;
};

export type Membership = {
  workspaceId: string;
  workspaceName: string;
  role: WorkspaceRole;
};

/** Every workspace the user belongs to, oldest membership first. */
export async function listUserWorkspaces(
  userId: string,
): Promise<WorkspaceSummary[]> {
  const memberships = await db.workspaceMember.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { members: true } },
        },
      },
    },
  });
  return memberships.map((membership) => ({
    id: membership.workspace.id,
    name: membership.workspace.name,
    slug: membership.workspace.slug,
    role: membership.role,
    memberCount: membership.workspace._count.members,
  }));
}

/**
 * The user's membership in one workspace, or null when they are not a
 * member. This is the permission gate for every workspace query and
 * action: no membership, no access — whatever ID was supplied.
 */
export async function getMembership(
  userId: string,
  workspaceId: string,
): Promise<Membership | null> {
  if (!workspaceId) return null;
  const membership = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    include: { workspace: { select: { name: true } } },
  });
  if (!membership) return null;
  return {
    workspaceId,
    workspaceName: membership.workspace.name,
    role: membership.role,
  };
}

/**
 * The workspace the UI should show: the cookie's choice when the user
 * is still a member of it, otherwise their first workspace, otherwise
 * null (the honest empty state).
 */
export async function getActiveWorkspace(
  userId: string,
): Promise<{ workspaces: WorkspaceSummary[]; active: WorkspaceSummary | null }> {
  const workspaces = await listUserWorkspaces(userId);
  const cookieStore = await cookies();
  const preferredId = cookieStore.get(WORKSPACE_COOKIE)?.value;
  const active =
    workspaces.find((workspace) => workspace.id === preferredId) ??
    workspaces[0] ??
    null;
  return { workspaces, active };
}

/** Remember the active workspace. Call from a server action. */
export async function setActiveWorkspaceCookie(
  workspaceId: string,
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export type WorkspaceMemberRow = {
  userId: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  joinedAt: Date;
};

/** Members of a workspace the user belongs to; null when not a member. */
export async function listWorkspaceMembers(
  userId: string,
  workspaceId: string,
): Promise<WorkspaceMemberRow[] | null> {
  const membership = await getMembership(userId, workspaceId);
  if (!membership) return null;
  const members = await db.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    include: { user: { select: { name: true, email: true } } },
  });
  // OWNER < ADMIN < MEMBER alphabetically is wrong (ADMIN first), so
  // order by rank explicitly.
  const rank: Record<WorkspaceRole, number> = { OWNER: 0, ADMIN: 1, MEMBER: 2 };
  return members
    .map((member) => ({
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
      joinedAt: member.createdAt,
    }))
    .sort((a, b) => rank[a.role] - rank[b.role]);
}
