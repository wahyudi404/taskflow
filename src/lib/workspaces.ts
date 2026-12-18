// Pure workspace rules: name validation, slugs, and who may do what.
// Nothing here touches the database, so every rule is unit-testable.
// Server actions in src/lib/workspace-actions.ts enforce these rules
// against the signed-in user's real membership on every request.

export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";

export const WORKSPACE_NAME_MAX_LENGTH = 80;

export function validateWorkspaceName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Please enter a workspace name.";
  if (trimmed.length > WORKSPACE_NAME_MAX_LENGTH) {
    return `Workspace name must be ${WORKSPACE_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

/** URL-friendly slug from a workspace name; never empty. */
export function slugifyWorkspaceName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "workspace";
}

export function roleLabel(role: WorkspaceRole): string {
  return role === "OWNER" ? "Owner" : role === "ADMIN" ? "Admin" : "Member";
}

/** Owners and Admins manage the workspace; Members use it. */
export function canRenameWorkspace(role: WorkspaceRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

/** Only the Owner can delete the workspace (and everything in it). */
export function canDeleteWorkspace(role: WorkspaceRole): boolean {
  return role === "OWNER";
}

/** Owners and Admins invite; invited people join as Admin or Member. */
export function canInviteMembers(role: WorkspaceRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function isInvitableRole(role: string): role is "ADMIN" | "MEMBER" {
  return role === "ADMIN" || role === "MEMBER";
}

/**
 * Only the Owner changes roles, and only between Admin and Member.
 * An Owner's own role is never changed here, so a workspace can never
 * lose its last Owner through the role controls.
 */
export function canChangeMemberRole(
  actorRole: WorkspaceRole,
  targetRole: WorkspaceRole,
  newRole: string,
  isSelf: boolean,
): boolean {
  if (actorRole !== "OWNER" || isSelf) return false;
  if (targetRole === "OWNER") return false;
  return isInvitableRole(newRole);
}

/**
 * Removing someone else: the Owner can remove Admins and Members;
 * an Admin can remove Members only — never the Owner or another Admin.
 * Removing yourself is "leave", handled separately.
 */
export function canRemoveMember(
  actorRole: WorkspaceRole,
  targetRole: WorkspaceRole,
  isSelf: boolean,
): boolean {
  if (isSelf || targetRole === "OWNER") return false;
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") return targetRole === "MEMBER";
  return false;
}

/**
 * Anyone may leave, except the last Owner: a workspace must always
 * keep an Owner, so the last Owner deletes the workspace instead.
 */
export function canLeaveWorkspace(
  role: WorkspaceRole,
  ownerCount: number,
): boolean {
  if (role !== "OWNER") return true;
  return ownerCount > 1;
}
