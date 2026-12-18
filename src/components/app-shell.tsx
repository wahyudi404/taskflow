import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/lib/auth-actions";
import type { CurrentUser } from "@/lib/session";
import { switchWorkspaceAction } from "@/lib/workspace-actions";
import type { WorkspaceSummary } from "@/lib/workspace-server";
import { roleLabel } from "@/lib/workspaces";

export type AppSection = "dashboard" | "projects" | "board" | "members" | "settings";

const sections: { key: AppSection; label: string; href: string }[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard" },
  { key: "projects", label: "Projects", href: "/dashboard/projects" },
  { key: "board", label: "Board", href: "/dashboard/board" },
  { key: "members", label: "Members", href: "/dashboard/members" },
  { key: "settings", label: "Settings", href: "/dashboard/settings" },
];

const upcoming: string[] = [];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="TaskFlow home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
        T
      </span>
      <span className="text-lg font-bold tracking-tight">TaskFlow</span>
    </Link>
  );
}

function WorkspaceSwitcher({
  workspaces,
  active,
}: {
  workspaces: WorkspaceSummary[];
  active: WorkspaceSummary | null;
}) {
  if (!active) return null;
  return (
    <form action={switchWorkspaceAction} className="mt-6">
      <label
        htmlFor="workspace-switcher"
        className="mb-1.5 block px-2 text-xs font-bold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"
      >
        Workspace
      </label>
      <div className="flex items-center gap-2">
        <select
          id="workspace-switcher"
          name="workspaceId"
          defaultValue={active.id}
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-950"
        >
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name} · {roleLabel(workspace.role)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="shrink-0 rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500"
        >
          Switch
        </button>
      </div>
    </form>
  );
}

export function AppShell({
  user,
  workspaces,
  active,
  section,
  children,
}: {
  user: CurrentUser;
  workspaces: WorkspaceSummary[];
  active: WorkspaceSummary | null;
  section: AppSection;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 sm:px-8 lg:flex-row lg:gap-6 lg:py-6">
      <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 flex-col overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <Logo />
        <WorkspaceSwitcher workspaces={workspaces} active={active} />

        <nav className="mt-8 space-y-1.5" aria-label="Dashboard">
          {sections.map((item) =>
            item.key === section ? (
              <span
                key={item.key}
                aria-current="page"
                className="block rounded-full bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-zinc-950"
              >
                {item.label}
              </span>
            ) : (
              <Link
                key={item.key}
                href={item.href}
                className="block rounded-full px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                {item.label}
              </Link>
            ),
          )}
          {upcoming.map((item) => (
            <span
              key={item}
              className="flex items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium text-zinc-400 dark:text-zinc-500"
            >
              {item}
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                Soon
              </span>
            </span>
          ))}
        </nav>

        <div className="mt-auto border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <div className="flex items-center gap-3 px-2">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white"
              aria-hidden="true"
            >
              {initials(user.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.name}</span>
              <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">
                {user.email}
              </span>
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <form action={logoutAction} className="flex-1">
              <button
                type="submit"
                className="w-full rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500"
              >
                Log out
              </button>
            </form>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="py-6 lg:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Log out
                </button>
              </form>
            </div>
          </div>
          <WorkspaceSwitcher workspaces={workspaces} active={active} />
          <nav className="mt-4 flex flex-wrap gap-2" aria-label="Dashboard">
            {sections.map((item) =>
              item.key === section ? (
                <span
                  key={item.key}
                  aria-current="page"
                  className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-zinc-950"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  key={item.key}
                  href={item.href}
                  className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-medium dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {item.label}
                </Link>
              ),
            )}
            {upcoming.map((item) => (
              <span
                key={item}
                className="rounded-full px-4 py-2 text-sm font-medium text-zinc-400 dark:text-zinc-500"
              >
                {item} · Soon
              </span>
            ))}
          </nav>
        </header>

        <main className="flex-1 pb-12 lg:py-4">{children}</main>
      </div>
    </div>
  );
}

export function EmptyWorkspaceCard() {
  return (
    <section className="mt-8 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
      <span className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
        <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
        No workspace yet
      </span>
      <h2 className="mt-5 text-2xl font-bold tracking-tight">
        Create your first workspace
      </h2>
      <p className="mt-2.5 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">
        A workspace is your team&apos;s own space. You become its Owner and
        can invite members as Admins or Members. Your account stays
        separate: deleting a workspace never deletes your account.
      </p>
    </section>
  );
}
