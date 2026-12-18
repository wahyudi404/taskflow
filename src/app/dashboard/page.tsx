import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import { CreateWorkspaceForm } from "@/components/workspace-forms";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspace-server";
import { roleLabel } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Dashboard — TaskFlow",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaces, active } = await getActiveWorkspace(user.id);

  return (
    <AppShell user={user} workspaces={workspaces} active={active} section="dashboard">
      <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {active ? active.name : `Welcome, ${user.name}`}
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {active
          ? `You are ${roleLabel(active.role)} of this workspace · ${active.memberCount} ${active.memberCount === 1 ? "member" : "members"}.`
          : `Signed in as ${user.email}.`}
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
          <section className="mt-8 grid gap-5 sm:grid-cols-3">
            <article className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-bold tracking-wide text-accent uppercase">
                Members
              </p>
              <p className="mt-2 text-3xl font-bold">{active.memberCount}</p>
              <Link
                href="/dashboard/members"
                className="mt-2 inline-block text-sm font-semibold text-accent hover:underline"
              >
                Manage members
              </Link>
            </article>
            <article className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-bold tracking-wide text-accent uppercase">
                Your role
              </p>
              <p className="mt-2 text-3xl font-bold">{roleLabel(active.role)}</p>
              <Link
                href="/dashboard/settings"
                className="mt-2 inline-block text-sm font-semibold text-accent hover:underline"
              >
                Workspace settings
              </Link>
            </article>
            <article className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-bold tracking-wide text-accent uppercase">
                Workspaces
              </p>
              <p className="mt-2 text-3xl font-bold">{workspaces.length}</p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Switch any time from the workspace picker.
              </p>
            </article>
          </section>

          <section className="mt-5 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-2xl font-bold tracking-tight">
              Projects come next
            </h2>
            <p className="mt-2.5 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">
              Your workspace and roles are ready. Projects and tasks are the
              next build stage, followed by the Kanban board. Nothing here
              is sample data — this space fills with your real work as
              those stages land.
            </p>
          </section>

          <section className="mt-5 max-w-xl rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-bold">Create another workspace</h2>
            <CreateWorkspaceForm compact />
          </section>
        </>
      )}
    </AppShell>
  );
}
