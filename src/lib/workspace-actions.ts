"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/auth";
import { recordActivity } from "@/lib/notification-server";
import { getCurrentUser } from "@/lib/session";
import {
  canChangeMemberRole,
  canDeleteWorkspace,
  canInviteMembers,
  canLeaveWorkspace,
  canRemoveMember,
  canRenameWorkspace,
  isInvitableRole,
  roleLabel,
  slugifyWorkspaceName,
  validateWorkspaceName,
} from "@/lib/workspaces";
import {
  getMembership,
  setActiveWorkspaceCookie,
} from "@/lib/workspace-server";

export type WorkspaceFormState = {
  error?: string;
  message?: string;
  values: { name?: string; email?: string };
};

const NOT_A_MEMBER =
  "You do not have access to that workspace.";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

function refreshWorkspacePages() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/members");
  revalidatePath("/dashboard/settings");
}

export async function createWorkspaceAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "");
  const nameError = validateWorkspaceName(name);
  if (nameError) return { error: nameError, values: { name } };

  const trimmed = name.trim();
  const baseSlug = slugifyWorkspaceName(trimmed);

  // Slugs are globally unique; on a collision, retry with a suffix.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${randomBytes(3).toString("hex")}`;
    try {
      const workspace = await db.workspace.create({
        data: {
          name: trimmed,
          slug,
          ownerId: user.id,
          members: { create: { userId: user.id, role: "OWNER" } },
        },
        select: { id: true },
      });
      await recordActivity(db, {
        workspaceId: workspace.id,
        actorId: user.id,
        kind: "WORKSPACE_CREATED",
        title: `Workspace created: ${trimmed}`,
      });
      await setActiveWorkspaceCookie(workspace.id);
      refreshWorkspacePages();
      redirect("/dashboard");
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }
      throw error;
    }
  }
  return {
    error: "Could not create the workspace. Please try a different name.",
    values: { name },
  };
}

export async function switchWorkspaceAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  // Only switch to a workspace the user really belongs to.
  const membership = await getMembership(user.id, workspaceId);
  if (membership) {
    await setActiveWorkspaceCookie(workspaceId);
  }
  refreshWorkspacePages();
  redirect("/dashboard");
}

export async function renameWorkspaceAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const name = String(formData.get("name") ?? "");

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values: { name } };
  if (!canRenameWorkspace(membership.role)) {
    return {
      error: "Only the Owner or an Admin can rename this workspace.",
      values: { name },
    };
  }
  const nameError = validateWorkspaceName(name);
  if (nameError) return { error: nameError, values: { name } };

  await db.workspace.update({
    where: { id: workspaceId },
    data: { name: name.trim() },
  });
  refreshWorkspacePages();
  return { message: "Workspace renamed.", values: { name: name.trim() } };
}

export async function deleteWorkspaceAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const confirmName = String(formData.get("confirmName") ?? "");

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values: {} };
  if (!canDeleteWorkspace(membership.role)) {
    return {
      error: "Only the Owner can delete this workspace.",
      values: {},
    };
  }
  if (confirmName.trim() !== membership.workspaceName) {
    return {
      error: `Type the workspace name exactly to confirm: ${membership.workspaceName}`,
      values: {},
    };
  }

  // Cascades remove members, projects, tasks, and labels of this
  // workspace only. Accounts and other memberships are untouched.
  await db.workspace.delete({ where: { id: workspaceId } });
  refreshWorkspacePages();
  redirect("/dashboard");
}

export async function inviteMemberAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const email = String(formData.get("email") ?? "");
  const role = String(formData.get("role") ?? "MEMBER");
  const values = { email };

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values };
  if (!canInviteMembers(membership.role)) {
    return {
      error: "Only the Owner or an Admin can invite members.",
      values,
    };
  }
  if (!isInvitableRole(role)) {
    return { error: "Please choose a valid role.", values };
  }
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    return { error: "Please enter a valid email address.", values };
  }

  const invitee = await db.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, name: true },
  });
  if (!invitee) {
    return {
      error:
        "No TaskFlow account uses that email yet. Ask them to register first — email invitations are not available yet.",
      values,
    };
  }

  const existing = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: invitee.id } },
    select: { userId: true },
  });
  if (existing) {
    return { error: "That person is already a member of this workspace.", values };
  }

  await db.workspaceMember.create({
    data: { workspaceId, userId: invitee.id, role },
  });
  await recordActivity(db, {
    workspaceId,
    actorId: user.id,
    kind: "MEMBER_JOINED",
    title: `${invitee.name} joined the workspace`,
    detail: `as ${roleLabel(role)}`,
  });
  refreshWorkspacePages();
  return {
    message: `${invitee.name} joined as ${roleLabel(role)}.`,
    values: { email: "" },
  };
}

export async function changeMemberRoleAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const targetUserId = String(formData.get("targetUserId") ?? "");
  const newRole = String(formData.get("role") ?? "");

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values: {} };

  const target = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    include: { user: { select: { name: true } } },
  });
  if (!target) return { error: "That member is no longer in this workspace.", values: {} };

  if (
    !canChangeMemberRole(
      membership.role,
      target.role,
      newRole,
      targetUserId === user.id,
    )
  ) {
    return {
      error:
        membership.role !== "OWNER"
          ? "Only the Owner can change member roles."
          : "That role change is not allowed.",
      values: {},
    };
  }

  await db.workspaceMember.update({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    data: { role: newRole as "ADMIN" | "MEMBER" },
  });
  await recordActivity(db, {
    workspaceId,
    actorId: user.id,
    kind: "MEMBER_ROLE_CHANGED",
    title: `${target.user.name} is now ${roleLabel(newRole as "ADMIN" | "MEMBER")}`,
  });
  refreshWorkspacePages();
  return {
    message: `${target.user.name} is now ${roleLabel(newRole as "ADMIN" | "MEMBER")}.`,
    values: {},
  };
}

export async function removeMemberAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const targetUserId = String(formData.get("targetUserId") ?? "");

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values: {} };

  const target = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    include: { user: { select: { name: true } } },
  });
  if (!target) return { error: "That member is no longer in this workspace.", values: {} };

  if (!canRemoveMember(membership.role, target.role, targetUserId === user.id)) {
    return {
      error:
        target.role === "OWNER"
          ? "The Owner cannot be removed from their workspace."
          : "You do not have permission to remove that member.",
      values: {},
    };
  }

  await db.workspaceMember.delete({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });
  await recordActivity(db, {
    workspaceId,
    actorId: user.id,
    kind: "MEMBER_REMOVED",
    title: `${target.user.name} was removed from the workspace`,
  });
  refreshWorkspacePages();
  return { message: `${target.user.name} was removed from this workspace.`, values: {} };
}

export async function leaveWorkspaceAction(
  _previous: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { error: NOT_A_MEMBER, values: {} };

  const ownerCount = await db.workspaceMember.count({
    where: { workspaceId, role: "OWNER" },
  });
  if (!canLeaveWorkspace(membership.role, ownerCount)) {
    return {
      error:
        "You are the Owner, so you cannot leave this workspace. Delete it instead if it is no longer needed.",
      values: {},
    };
  }

  await db.workspaceMember.delete({
    where: { workspaceId_userId: { workspaceId, userId: user.id } },
  });
  await recordActivity(db, {
    workspaceId,
    actorId: user.id,
    kind: "MEMBER_LEFT",
    title: `${user.name} left the workspace`,
  });
  refreshWorkspacePages();
  redirect("/dashboard");
}
