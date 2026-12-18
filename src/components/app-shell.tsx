import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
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

const icons: Record<AppSection, React.ReactNode> = {
  dashboard: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>
  ),
  projects: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
  ),
  board: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m8 12 2.5 2.5L16 9" /></svg>
  ),
  members: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.6.8 2.5 2.4 2.5 5.2" /></svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></svg>
  ),
};
const analyticsIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>
);

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
        className="mb-1.5 block px-2 text-xs font-bold tracking-wide text-zinc-600 uppercase dark:text-zinc-400"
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
                className="flex items-center gap-3 rounded-full bg-zinc-950 px-4 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-zinc-950"
              >
                {icons[item.key]}
                {item.label}
              </span>
            ) : (
              <Link
                key={item.key}
                href={item.href}
                className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                {icons[item.key]}
                {item.label}
              </Link>
            ),
          )}
          {upcoming.map((item) => (
            <span
              key={item}
              className="flex items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium text-zinc-400 dark:text-zinc-400"
            >
              {item}
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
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
              <span className="block truncate text-sm text-zinc-600 dark:text-zinc-400">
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
        <header className="pt-5 lg:hidden">
          <div className="flex items-center gap-2">
            <Logo />
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label="Log out"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm transition hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3M16 17l5-5-5-5M21 12H9" /></svg>
                </button>
              </form>
            </div>
          </div>
          {active ? (
            <form action={switchWorkspaceAction} className="mt-4 flex items-center gap-2">
              <select
                aria-label="Active workspace"
                name="workspaceId"
                defaultValue={active.id}
                className="min-w-0 flex-1 rounded-full border-0 bg-white px-5 py-3 text-base font-medium shadow-sm dark:bg-zinc-900"
              >
                {workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="shrink-0 rounded-full bg-zinc-950 px-4 py-3 text-sm font-bold text-white dark:bg-white dark:text-zinc-950"
              >
                Switch
              </button>
              <Link
                href="/dashboard/settings"
                aria-label="Workspace settings"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-sm dark:bg-zinc-900"
              >
                +
              </Link>
            </form>
          ) : null}
        </header>

        <main className="flex-1 pb-28 lg:py-4 lg:pb-12">{children}</main>
        <nav
          aria-label="Dashboard"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden dark:border-zinc-800 dark:bg-zinc-900/95"
        >
          <div className="mx-auto grid max-w-xl grid-cols-6">
            {sections.slice(0, 4).map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.key === section ? "page" : undefined}
                className={
                  item.key === section
                    ? "flex flex-col items-center gap-0.5 rounded-[20px] bg-zinc-950 px-1 py-2 text-[10px] font-bold whitespace-nowrap text-white dark:bg-white dark:text-zinc-950"
                    : "flex flex-col items-center gap-0.5 rounded-[20px] px-1 py-2 text-[10px] font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
                }
              >
                {icons[item.key]}
                {item.key === "board" ? "Tasks" : item.label}
              </Link>
            ))}
            <Link
              href="/dashboard#activity"
              className="flex flex-col items-center gap-0.5 rounded-[20px] px-1 py-2 text-[10px] font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
            >
              {analyticsIcon}
              Analytics
            </Link>
            <Link
              href="/dashboard/settings"
              aria-current={section === "settings" ? "page" : undefined}
              className={
                section === "settings"
                  ? "flex flex-col items-center gap-0.5 rounded-[20px] bg-zinc-950 px-1 py-2 text-[10px] font-bold whitespace-nowrap text-white dark:bg-white dark:text-zinc-950"
                  : "flex flex-col items-center gap-0.5 rounded-[20px] px-1 py-2 text-[10px] font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
              }
            >
              {icons.settings}
              Settings
            </Link>
          </div>
        </nav>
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
