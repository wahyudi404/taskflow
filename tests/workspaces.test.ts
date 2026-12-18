import { describe, expect, it } from "vitest";
import {
  canChangeMemberRole,
  canDeleteWorkspace,
  canInviteMembers,
  canLeaveWorkspace,
  canRemoveMember,
  canRenameWorkspace,
  isInvitableRole,
  slugifyWorkspaceName,
  validateWorkspaceName,
} from "@/lib/workspaces";

describe("validateWorkspaceName", () => {
  it("accepts a normal name", () => {
    expect(validateWorkspaceName("Design team")).toBeUndefined();
    expect(validateWorkspaceName("  Design team  ")).toBeUndefined();
  });

  it("rejects empty and whitespace-only names", () => {
    expect(validateWorkspaceName("")).toBeTruthy();
    expect(validateWorkspaceName("   ")).toBeTruthy();
  });

  it("rejects names over 80 characters", () => {
    expect(validateWorkspaceName("a".repeat(80))).toBeUndefined();
    expect(validateWorkspaceName("a".repeat(81))).toBeTruthy();
  });
});

describe("slugifyWorkspaceName", () => {
  it("makes a URL-friendly slug", () => {
    expect(slugifyWorkspaceName("Design Team!")).toBe("design-team");
    expect(slugifyWorkspaceName("  Tim   Produk 2026 ")).toBe("tim-produk-2026");
  });

  it("never returns an empty slug", () => {
    expect(slugifyWorkspaceName("!!!")).toBe("workspace");
    expect(slugifyWorkspaceName("")).toBe("workspace");
  });
});

describe("workspace permissions", () => {
  it("only Owner and Admin can rename or invite", () => {
    expect(canRenameWorkspace("OWNER")).toBe(true);
    expect(canRenameWorkspace("ADMIN")).toBe(true);
    expect(canRenameWorkspace("MEMBER")).toBe(false);
    expect(canInviteMembers("OWNER")).toBe(true);
    expect(canInviteMembers("ADMIN")).toBe(true);
    expect(canInviteMembers("MEMBER")).toBe(false);
  });

  it("only the Owner can delete the workspace", () => {
    expect(canDeleteWorkspace("OWNER")).toBe(true);
    expect(canDeleteWorkspace("ADMIN")).toBe(false);
    expect(canDeleteWorkspace("MEMBER")).toBe(false);
  });

  it("invited people join as Admin or Member, never Owner", () => {
    expect(isInvitableRole("ADMIN")).toBe(true);
    expect(isInvitableRole("MEMBER")).toBe(true);
    expect(isInvitableRole("OWNER")).toBe(false);
    expect(isInvitableRole("anything")).toBe(false);
  });

  it("only the Owner changes roles, between Admin and Member", () => {
    expect(canChangeMemberRole("OWNER", "MEMBER", "ADMIN", false)).toBe(true);
    expect(canChangeMemberRole("OWNER", "ADMIN", "MEMBER", false)).toBe(true);
    expect(canChangeMemberRole("ADMIN", "MEMBER", "ADMIN", false)).toBe(false);
    expect(canChangeMemberRole("MEMBER", "MEMBER", "ADMIN", false)).toBe(false);
    // Nobody promotes to Owner or demotes an Owner through role controls.
    expect(canChangeMemberRole("OWNER", "MEMBER", "OWNER", false)).toBe(false);
    expect(canChangeMemberRole("OWNER", "OWNER", "MEMBER", false)).toBe(false);
    // And never your own role.
    expect(canChangeMemberRole("OWNER", "OWNER", "MEMBER", true)).toBe(false);
  });

  it("removal: Owner removes Admin/Member, Admin removes Member only", () => {
    expect(canRemoveMember("OWNER", "ADMIN", false)).toBe(true);
    expect(canRemoveMember("OWNER", "MEMBER", false)).toBe(true);
    expect(canRemoveMember("ADMIN", "MEMBER", false)).toBe(true);
    expect(canRemoveMember("ADMIN", "ADMIN", false)).toBe(false);
    expect(canRemoveMember("ADMIN", "OWNER", false)).toBe(false);
    expect(canRemoveMember("OWNER", "OWNER", false)).toBe(false);
    expect(canRemoveMember("MEMBER", "MEMBER", false)).toBe(false);
    // Removing yourself is leaving, not removal.
    expect(canRemoveMember("OWNER", "MEMBER", true)).toBe(false);
  });

  it("anyone can leave except the last Owner", () => {
    expect(canLeaveWorkspace("MEMBER", 1)).toBe(true);
    expect(canLeaveWorkspace("ADMIN", 1)).toBe(true);
    expect(canLeaveWorkspace("OWNER", 1)).toBe(false);
    expect(canLeaveWorkspace("OWNER", 2)).toBe(true);
  });
});
