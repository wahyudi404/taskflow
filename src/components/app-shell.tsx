import type { ReactNode } from "react";
import Link from "next/link";
import {
  ModalButton,
  NotificationBell,
  WorkspaceSelect,
} from "@/components/app-controls";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CreateWorkspaceForm } from "@/components/workspace-forms";
import { logoutAction } from "@/lib/auth-actions";
import { db } from "@/lib/db";
import { getWorkspaceNotifications } from "@/lib/notification-server";
import type { CurrentUser } from "@/lib/session";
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

const logoutIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3M16 17l5-5-5-5M21 12H9" /></svg>
);

export async function AppShell({
  user,
  workspaces,
  active,
  section,
  title,
  subtitle,
  searchQuery = "",
  newTaskHref,
  children,
}: {
  user: CurrentUser;
  workspaces: WorkspaceSummary[];
  active: WorkspaceSummary | null;
  section: AppSection;
  title: ReactNode;
  subtitle?: ReactNode;
  searchQuery?: string;
  newTaskHref?: string;
  children: ReactNode;
}) {
  const [notifications, firstProject] = active
    ? await Promise.all([
        getWorkspaceNotifications(user.id, active.id),
        newTaskHref
          ? Promise.resolve(null)
          : db.project.findFirst({
              where: { workspaceId: active.id, status: "ACTIVE" },
              orderBy: { updatedAt: "desc" },
              select: { id: true },
            }),
      ])
    : [null, null];
  const taskHref =
    newTaskHref ??
    (firstProject
      ? `/dashboard/projects/${firstProject.id}`
      : "/dashboard/projects");
  const workspaceOptions = workspaces.map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    roleLabel: roleLabel(workspace.role),
  }));

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 sm:px-8 lg:flex-row lg:gap-6 lg:py-6">
      <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 flex-col overflow-y-auto rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <Logo />
        {active ? (
          <div className="mt-6">
            <p className="mb-1.5 px-2 text-xs font-bold tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
              Workspace
            </p>
            <div className="flex items-center gap-2">
              <WorkspaceSelect
                workspaces={workspaceOptions}
                activeId={active.id}
                showRole
                className="w-full min-w-0 truncate rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-950"
              />
              <ModalButton
                label="+"
                title="New workspace"
                ariaLabel="Create a new workspace"
                buttonClassName="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xl font-bold transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              >
                <CreateWorkspaceForm compact />
              </ModalButton>
            </div>
          </div>
        ) : null}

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
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header: one row, like the original TaskFlow App. */}
        <header className="flex items-center gap-2 pt-5 lg:hidden">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="TaskFlow home">
            <LogoMark className="h-10 w-10" />
            <span className="text-lg font-extrabold tracking-tight">TaskFlow</span>
          </Link>
          {active ? (
            <>
              <WorkspaceSelect
                workspaces={workspaceOptions}
                activeId={active.id}
                className="w-full min-w-0 truncate rounded-full border-0 bg-white px-4 py-2.5 text-sm font-medium shadow-sm dark:bg-zinc-900"
              />
              <ModalButton
                label="+"
                title="New workspace"
                ariaLabel="Create a new workspace"
                buttonClassName="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
              >
                <CreateWorkspaceForm compact />
              </ModalButton>
            </>
          ) : (
            <span className="flex-1" />
          )}
          <form action={logoutAction} className="shrink-0">
            <button
              type="submit"
              aria-label="Log out"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm transition hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
            >
              {logoutIcon}
            </button>
          </form>
        </header>

        <main className="flex-1 pb-28 lg:py-2 lg:pb-12">
          <h1 className="mt-5 text-[34px] leading-tight font-extrabold tracking-tight text-balance lg:mt-0 lg:text-4xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1.5 text-zinc-600 dark:text-zinc-400">{subtitle}</p>
          ) : null}

          {active ? (
            <>
              <form method="get" action="/dashboard/board" className="mt-5">
                <label className="flex items-center gap-3 rounded-full bg-white px-5 shadow-sm dark:bg-zinc-900">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input
                    name="q"
                    type="search"
                    placeholder="Search tasks..."
                    aria-label="Search tasks"
                    defaultValue={searchQuery}
                    className="min-w-0 flex-1 bg-transparent py-3.5 text-base outline-none placeholder:text-zinc-400"
                  />
                </label>
              </form>
              <div className="mt-4 flex items-center gap-2.5 sm:gap-3">
                <NotificationBell
                  workspaceId={active.id}
                  items={(notifications?.events ?? []).map((event) => ({
                    id: event.id,
                    kind: event.kind,
                    title: event.title,
                    detail: event.detail,
                    actorName: event.actorName,
                    projectId: event.projectId,
                    createdAt: event.createdAt.toISOString(),
                  }))}
                  lastReadAt={notifications?.lastReadAt?.toISOString() ?? null}
                  unread={notifications?.unread ?? 0}
                />
                <span className="shrink-0 [&>button]:h-12 [&>button]:w-12 [&>button]:border-0 [&>button]:shadow-sm">
                  <ThemeToggle />
                </span>
                <Link
                  href={taskHref}
                  className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-zinc-950 px-4 text-base font-bold whitespace-nowrap text-white transition hover:bg-zinc-800 sm:flex-none sm:px-6 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  + New Task
                </Link>
                <span
                  className="ml-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-base font-extrabold text-white ring-4 ring-white dark:ring-zinc-900"
                  aria-hidden="true"
                >
                  {initials(user.name)}
                </span>
              </div>
            </>
          ) : null}

          {children}
        </main>

        <nav
          aria-label="Dashboard"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden dark:border-zinc-800 dark:bg-zinc-900/95"
        >
          <div className="mx-auto grid max-w-xl grid-cols-6">
            {sections.slice(0, 4).map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.key === section ? "page" : undefined}
                className={
                  item.key === section
                    ? "flex flex-col items-center gap-0.5 rounded-[20px] bg-zinc-950 px-0 py-2 text-[10px] tracking-tight font-bold whitespace-nowrap text-white dark:bg-white dark:text-zinc-950"
                    : "flex flex-col items-center gap-0.5 rounded-[20px] px-0 py-2 text-[10px] tracking-tight font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
                }
              >
                {icons[item.key]}
                {item.key === "board" ? "Tasks" : item.label}
              </Link>
            ))}
            <Link
              href="/dashboard#activity"
              className="flex flex-col items-center gap-0.5 rounded-[20px] px-0 py-2 text-[10px] tracking-tight font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
            >
              {analyticsIcon}
              Analytics
            </Link>
            <Link
              href="/dashboard/settings"
              aria-current={section === "settings" ? "page" : undefined}
              className={
                section === "settings"
                  ? "flex flex-col items-center gap-0.5 rounded-[20px] bg-zinc-950 px-0 py-2 text-[10px] tracking-tight font-bold whitespace-nowrap text-white dark:bg-white dark:text-zinc-950"
                  : "flex flex-col items-center gap-0.5 rounded-[20px] px-0 py-2 text-[10px] tracking-tight font-semibold whitespace-nowrap text-zinc-500 dark:text-zinc-400"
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
    <section className="mt-8 rounded-[32px] border border-zinc-200 bg-white p-6 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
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
