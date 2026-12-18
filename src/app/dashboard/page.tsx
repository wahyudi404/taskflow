import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/lib/auth-actions";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard — TaskFlow",
};

const upcoming = ["Workspaces", "Projects", "Board", "Settings"];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 sm:px-8 lg:flex-row lg:gap-6 lg:py-6">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 flex-col rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="TaskFlow home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
            T
          </span>
          <span className="text-lg font-bold tracking-tight">TaskFlow</span>
        </Link>

        <nav className="mt-8 space-y-1.5" aria-label="Dashboard">
          <span
            aria-current="page"
            className="block rounded-full bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-zinc-950"
          >
            Dashboard
          </span>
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
        {/* Top bar (mobile) */}
        <header className="flex items-center justify-between py-6 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5" aria-label="TaskFlow home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
              T
            </span>
            <span className="text-lg font-bold tracking-tight">TaskFlow</span>
          </Link>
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
        </header>

        <main className="flex-1 pb-12 lg:py-4">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Signed in as {user.email}.
          </p>

          <section className="mt-8 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
            <span className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              No workspace yet
            </span>
            <h2 className="mt-5 text-2xl font-bold tracking-tight">
              Your workspace comes next
            </h2>
            <p className="mt-2.5 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">
              Your account is ready. Workspaces with Owner, Admin, and Member
              roles are the next build stage, followed by projects and the
              Kanban board. Nothing here is sample data — this space fills
              with your real work as those stages land.
            </p>
          </section>

          <section className="mt-5 grid gap-5 sm:grid-cols-3">
            {[
              { stage: "Stage 3", name: "Workspaces & roles", detail: "Create a workspace and invite your team." },
              { stage: "Stage 4", name: "Projects & tasks", detail: "Plan work with assignees and due dates." },
              { stage: "Stage 5", name: "Kanban board", detail: "Drag tasks from To Do to Done." },
            ].map((item) => (
              <article
                key={item.stage}
                className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="text-xs font-bold tracking-wide text-accent uppercase">
                  {item.stage}
                </p>
                <h3 className="mt-2 font-bold">{item.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.detail}
                </p>
              </article>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
