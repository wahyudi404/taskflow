import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import {
  CreateWorkspaceForm,
  InviteMemberForm,
  LeaveWorkspaceForm,
  MemberRoleForm,
  RemoveMemberForm,
} from "@/components/workspace-forms";
import { getCurrentUser } from "@/lib/session";
import {
  getActiveWorkspace,
  listWorkspaceMembers,
} from "@/lib/workspace-server";
import {
  canChangeMemberRole,
  canInviteMembers,
  canLeaveWorkspace,
  canRemoveMember,
  roleLabel,
} from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Members — TaskFlow",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function MembersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaces, active } = await getActiveWorkspace(user.id);
  const members = active
    ? ((await listWorkspaceMembers(user.id, active.id)) ?? [])
    : [];
  const ownerCount = members.filter((member) => member.role === "OWNER").length;

  return (
    <AppShell user={user} workspaces={workspaces} active={active} section="members">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Members</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {active
          ? `People in ${active.name}. You are ${roleLabel(active.role)}.`
          : "Create a workspace before inviting your team."}
      </p>

      {!active ? (
        <>
          <EmptyWorkspaceCard />
          <section className="mt-5 max-w-xl rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <CreateWorkspaceForm />
          </section>
        </>
      ) : (
        <>
          <section className="mt-8 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-bold">
              {members.length} {members.length === 1 ? "member" : "members"}
            </h2>
            <ul className="mt-5 divide-y divide-zinc-200 dark:divide-zinc-800">
              {members.map((member) => {
                const isSelf = member.userId === user.id;
                const showRoleForm = canChangeMemberRole(
                  active.role,
                  member.role,
                  "MEMBER",
                  isSelf,
                );
                const showRemove = canRemoveMember(active.role, member.role, isSelf);
                return (
                  <li
                    key={member.userId}
                    className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white"
                      aria-hidden="true"
                    >
                      {initials(member.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {member.name}
                        {isSelf ? (
                          <span className="ml-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                            (you)
                          </span>
                        ) : null}
                      </span>
                      <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">
                        {member.email}
                      </span>
                    </span>
                    <span className="rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                      {roleLabel(member.role)}
                    </span>
                    {showRoleForm ? (
                      <MemberRoleForm
                        workspaceId={active.id}
                        targetUserId={member.userId}
                        targetName={member.name}
                        currentRole={member.role}
                      />
                    ) : null}
                    {showRemove ? (
                      <RemoveMemberForm
                        workspaceId={active.id}
                        targetUserId={member.userId}
                        targetName={member.name}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>

          {canInviteMembers(active.role) ? (
            <section className="mt-5 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-lg font-bold">Invite a member</h2>
              <InviteMemberForm workspaceId={active.id} />
            </section>
          ) : (
            <section className="mt-5 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-lg font-bold">Invite a member</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Only the Owner or an Admin can invite people to this
                workspace.
              </p>
            </section>
          )}

          {canLeaveWorkspace(active.role, ownerCount) ? (
            <section className="mt-5 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-lg font-bold">Leave this workspace</h2>
              <p className="mt-2 mb-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                You will lose access to {active.name}. Your account and
                your other workspaces are not affected.
              </p>
              <LeaveWorkspaceForm workspaceId={active.id} workspaceName={active.name} />
            </section>
          ) : null}
        </>
      )}
    </AppShell>
  );
}
