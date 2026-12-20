import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/session";

const features = [
  {
    title: "Workspaces & roles",
    body: "Every team gets its own workspace with Owner, Admin, and Member roles. Invite people by email and keep each team's data separate.",
  },
  {
    title: "Projects & tasks",
    body: "Break work into projects and tasks with assignees, due dates, priorities, and labels, then search and filter to find anything fast.",
  },
  {
    title: "Drag-and-drop Kanban",
    body: "Move cards from To Do to In Progress to Done. The order you set is saved, on desktop and on your phone.",
  },
  {
    title: "Statistics dashboard",
    body: "See completed work, weekly targets, upcoming deadlines, and project progress at a glance, all from your real data.",
  },
  {
    title: "Dark mode",
    body: "A light, clean interface by day and a proper dark theme at night, one tap away in the navigation.",
  },
  {
    title: "Self-hostable",
    body: "Run it on your own server with Docker and PostgreSQL. Your team's data stays under your control.",
  },
];

const stack = [
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "PostgreSQL",
  "Prisma",
  "Docker",
];

const previewColumns = [
  {
    title: "To Do",
    cards: ["Plan the launch checklist", "Review design drafts"],
  },
  {
    title: "In Progress",
    cards: ["Build the onboarding flow"],
  },
  {
    title: "Done",
    cards: ["Set up the workspace", "Invite the team"],
  },
];

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-5">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main">
          <a
            href="#features"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-zinc-600 transition hover:text-zinc-950 sm:inline-block dark:text-zinc-300 dark:hover:text-white"
          >
            Features
          </a>
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Open dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap text-zinc-600 transition hover:text-zinc-950 sm:inline-block dark:text-zinc-300 dark:hover:text-white"
            >
              Log in
            </Link>
          )}
          <a
            href="https://github.com/wahyudi404/taskflow"
            className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            GitHub
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex-1">
        <section className="py-14 text-center sm:py-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-semibold tracking-wide text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            Open source · Self-hostable · MIT
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">
            Project management for teams, without the clutter.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-zinc-600 sm:text-lg dark:text-zinc-300">
            Workspaces with clear roles, projects and tasks, a drag-and-drop
            Kanban board, and a statistics dashboard — everything a team
            needs, nothing it does not.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-full bg-zinc-950 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="rounded-full bg-zinc-950 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Create account
                </Link>
                <Link
                  href="/login"
                  className="rounded-full border border-zinc-300 bg-white px-7 py-3.5 text-sm font-semibold text-zinc-900 transition hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:border-zinc-500"
                >
                  Log in
                </Link>
              </>
            )}
          </div>

          <div
            className="mx-auto mt-14 grid max-w-4xl gap-4 text-left sm:grid-cols-3"
            aria-label="Kanban board preview"
          >
            {previewColumns.map((column) => (
              <div
                key={column.title}
                className="rounded-[2rem] bg-white p-5 shadow-sm dark:bg-zinc-900"
              >
                <p className="text-xs font-bold tracking-widest text-zinc-500 uppercase dark:text-zinc-400">
                  {column.title}
                </p>
                <ul className="mt-4 space-y-3">
                  {column.cards.map((card) => (
                    <li
                      key={card}
                      className="rounded-2xl bg-[#eceef1] px-4 py-3 text-sm font-medium dark:bg-zinc-800"
                    >
                      {card}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="scroll-mt-8 py-12">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">
            Features
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-[2rem] bg-white p-6 shadow-sm dark:bg-zinc-900"
              >
                <h3 className="text-lg font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {feature.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="py-12 pb-20 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">Built with</h2>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {stack.map((item) => (
              <li
                key={item}
                className="rounded-full border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold dark:border-zinc-800 dark:bg-zinc-900"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        TaskFlow — open source under the MIT license.
      </footer>
    </div>
  );
}
