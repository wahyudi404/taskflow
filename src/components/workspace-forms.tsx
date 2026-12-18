"use client";

import { useActionState, useState } from "react";
import {
  changeEmailAction,
  changePasswordAction,
  type AccountFormState,
} from "@/lib/auth-actions";
import {
  changeMemberRoleAction,
  createWorkspaceAction,
  deleteWorkspaceAction,
  inviteMemberAction,
  leaveWorkspaceAction,
  removeMemberAction,
  renameWorkspaceAction,
  type WorkspaceFormState,
} from "@/lib/workspace-actions";
import type { WorkspaceRole } from "@/lib/workspaces";

const initialWorkspaceState: WorkspaceFormState = { values: {} };
const initialAccountState: AccountFormState = { values: {} };

export const inputClassName =
  "w-full rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-950 transition outline-none placeholder:text-zinc-500 focus:border-accent focus:ring-2 focus:ring-accent/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600";

export const primaryButtonClassName =
  "rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200";

export const secondaryButtonClassName =
  "rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:hover:border-zinc-500";

function Feedback({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  if (error) {
    return (
      <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p role="status" className="text-sm font-medium text-accent dark:text-blue-400">
        {message}
      </p>
    );
  }
  return null;
}

export function CreateWorkspaceForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState(
    createWorkspaceAction,
    initialWorkspaceState,
  );
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor={compact ? "new-workspace-name-compact" : "new-workspace-name"} className="mb-1.5 block text-sm font-semibold">
          Workspace name
        </label>
        <input
          id={compact ? "new-workspace-name-compact" : "new-workspace-name"}
          name="name"
          type="text"
          maxLength={80}
          placeholder="e.g. Design team"
          defaultValue={state.values.name ?? ""}
          className={inputClassName}
        />
      </div>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Creating…" : "Create workspace"}
      </button>
    </form>
  );
}

export function RenameWorkspaceForm({
  workspaceId,
  currentName,
}: {
  workspaceId: string;
  currentName: string;
}) {
  const [state, action, pending] = useActionState(
    renameWorkspaceAction,
    initialWorkspaceState,
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <div>
        <label htmlFor="workspace-name" className="mb-1.5 block text-sm font-semibold">
          Workspace name
        </label>
        <input
          id="workspace-name"
          name="name"
          type="text"
          maxLength={80}
          defaultValue={state.values.name ?? currentName}
          className={inputClassName}
        />
      </div>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Saving…" : "Save name"}
      </button>
    </form>
  );
}

export function InviteMemberForm({ workspaceId }: { workspaceId: string }) {
  const [state, action, pending] = useActionState(
    inviteMemberAction,
    initialWorkspaceState,
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="invite-email" className="mb-1.5 block text-sm font-semibold">
            Email address
          </label>
          <input
            id="invite-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="teammate@example.com"
            defaultValue={state.values.email ?? ""}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="invite-role" className="mb-1.5 block text-sm font-semibold">
            Role
          </label>
          <select id="invite-role" name="role" defaultValue="MEMBER" className={inputClassName}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        They need a TaskFlow account first. Email invitations are not
        available yet.
      </p>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Inviting…" : "Invite member"}
      </button>
    </form>
  );
}

export function MemberRoleForm({
  workspaceId,
  targetUserId,
  targetName,
  currentRole,
}: {
  workspaceId: string;
  targetUserId: string;
  targetName: string;
  currentRole: WorkspaceRole;
}) {
  const [state, action, pending] = useActionState(
    changeMemberRoleAction,
    initialWorkspaceState,
  );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <input type="hidden" name="targetUserId" value={targetUserId} />
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`role-${targetUserId}`}>
          Role for {targetName}
        </label>
        <select
          id={`role-${targetUserId}`}
          name="role"
          defaultValue={currentRole}
          className="rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button type="submit" disabled={pending} className={secondaryButtonClassName}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <Feedback error={state.error} message={state.message} />
    </form>
  );
}

export function RemoveMemberForm({
  workspaceId,
  targetUserId,
  targetName,
}: {
  workspaceId: string;
  targetUserId: string;
  targetName: string;
}) {
  const [state, action, pending] = useActionState(
    removeMemberAction,
    initialWorkspaceState,
  );
  return (
    <form
      action={action}
      className="space-y-2"
      onSubmit={(event) => {
        if (!window.confirm(`Remove ${targetName} from this workspace?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <input type="hidden" name="targetUserId" value={targetUserId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:border-red-400 disabled:opacity-60 dark:border-red-900 dark:text-red-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <Feedback error={state.error} message={state.message} />
    </form>
  );
}

export function LeaveWorkspaceForm({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const [state, action, pending] = useActionState(
    leaveWorkspaceAction,
    initialWorkspaceState,
  );
  return (
    <form
      action={action}
      className="space-y-3"
      onSubmit={(event) => {
        if (!window.confirm(`Leave ${workspaceName}? You will lose access to it.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <Feedback error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-red-300 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-400 disabled:opacity-60 dark:border-red-900 dark:text-red-400"
      >
        {pending ? "Leaving…" : "Leave workspace"}
      </button>
    </form>
  );
}

export function DeleteWorkspaceForm({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const [state, action, pending] = useActionState(
    deleteWorkspaceAction,
    initialWorkspaceState,
  );
  const [confirmName, setConfirmName] = useState("");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Deleting removes this workspace, its members, projects, and tasks
        for everyone. Accounts are not deleted, and membership in other
        workspaces is not affected. This cannot be undone.
      </p>
      <div>
        <label htmlFor="confirm-delete-name" className="mb-1.5 block text-sm font-semibold">
          Type “{workspaceName}” to confirm
        </label>
        <input
          id="confirm-delete-name"
          name="confirmName"
          type="text"
          autoComplete="off"
          value={confirmName}
          onChange={(event) => setConfirmName(event.target.value)}
          className={inputClassName}
        />
      </div>
      <Feedback error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending || confirmName.trim() !== workspaceName}
        className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete workspace"}
      </button>
    </form>
  );
}

function PasswordInput({
  id,
  name,
  label,
  autoComplete,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          className={`${inputClassName} pr-20`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="absolute top-1/2 right-3 -translate-y-1/2 inline-flex min-h-11 items-center rounded-full px-2 py-1 text-sm font-semibold text-zinc-600 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [state, action, pending] = useActionState(
    changeEmailAction,
    initialAccountState,
  );
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="new-email" className="mb-1.5 block text-sm font-semibold">
          New email address
        </label>
        <input
          id="new-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={currentEmail}
          defaultValue={state.values.email ?? ""}
          className={inputClassName}
        />
      </div>
      <PasswordInput
        id="email-current-password"
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
      />
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Updating…" : "Update email"}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(
    changePasswordAction,
    initialAccountState,
  );
  return (
    <form action={action} className="space-y-3">
      <PasswordInput
        id="password-current"
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
      />
      <PasswordInput
        id="password-new"
        name="newPassword"
        label="New password"
        autoComplete="new-password"
      />
      <PasswordInput
        id="password-confirm"
        name="confirmPassword"
        label="Repeat new password"
        autoComplete="new-password"
      />
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
