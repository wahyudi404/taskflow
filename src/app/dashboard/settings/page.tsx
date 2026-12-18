import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import {
  ChangeEmailForm,
  ChangePasswordForm,
  CreateWorkspaceForm,
  DeleteWorkspaceForm,
  LeaveWorkspaceForm,
  RenameWorkspaceForm,
} from "@/components/workspace-forms";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspace-server";
import {
  canDeleteWorkspace,
  canRenameWorkspace,
  roleLabel,
} from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Settings — TaskFlow",
};

const cardClassName =
  "rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaces, active } = await getActiveWorkspace(user.id);

  return (
    <AppShell user={user} workspaces={workspaces} active={active} section="settings">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {active
          ? `${active.name} · you are ${roleLabel(active.role)}.`
          : "Your account settings."}
      </p>

      {!active ? (
        <>
          <EmptyWorkspaceCard />
          <section className={`mt-5 max-w-xl ${cardClassName}`}>
            <CreateWorkspaceForm />
          </section>
        </>
      ) : (
        <section className={`mt-8 ${cardClassName}`}>
          <h2 className="mb-4 text-lg font-bold">Workspace</h2>
          {canRenameWorkspace(active.role) ? (
            <RenameWorkspaceForm workspaceId={active.id} currentName={active.name} />
          ) : (
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              This workspace is called{" "}
              <strong className="text-zinc-950 dark:text-white">{active.name}</strong>.
              Only the Owner or an Admin can rename it.
            </p>
          )}
        </section>
      )}

      <section className={`mt-5 ${cardClassName}`}>
        <h2 className="text-lg font-bold">Account</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Signed in as {user.name} · {user.email}. Changing your email or
          password asks for your current password and signs out your other
          devices.
        </p>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 font-bold">Change email</h3>
            <ChangeEmailForm currentEmail={user.email} />
          </div>
          <div>
            <h3 className="mb-3 font-bold">Change password</h3>
            <ChangePasswordForm />
          </div>
        </div>
      </section>

      {active && active.role !== "OWNER" ? (
        <section className={`mt-5 ${cardClassName}`}>
          <h2 className="text-lg font-bold">Leave workspace</h2>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Leave {active.name}. Your account and your other workspaces
            are not affected.
          </p>
          <LeaveWorkspaceForm workspaceId={active.id} workspaceName={active.name} />
        </section>
      ) : null}

      {active && canDeleteWorkspace(active.role) ? (
        <section className="mt-5 rounded-3xl border border-red-200 bg-white p-7 shadow-sm dark:border-red-950 dark:bg-zinc-900">
          <h2 className="text-lg font-bold text-red-600 dark:text-red-400">
            Danger zone
          </h2>
          <div className="mt-4">
            <DeleteWorkspaceForm workspaceId={active.id} workspaceName={active.name} />
          </div>
        </section>
      ) : null}
    </AppShell>
  );
}
