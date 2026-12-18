import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: { absolute: "TaskFlow — Project management for small teams" },
  description:
    "Workspaces with roles, projects and tasks, a drag-and-drop Kanban board, and a statistics dashboard — open source and self-hostable.",
};

const features = [
  {
    title: "Accounts & secure sessions",
    body: "Register with email and password, stay signed in with a secure session, and manage your email or password from account settings.",
  },
  {
    title: "Workspaces & roles",
    body: "Every team gets its own workspace with Owner, Admin, and Member roles. Data is strictly isolated per workspace — one team can never see another team's work.",
  },
  {
    title: "Projects & tasks",
    body: "Projects hold tasks with assignees, due dates, priorities, and labels, plus search and filters to find anything fast.",
  },
  {
    title: "Kanban board",
    body: "Tasks move from To Do to In Progress to Done with drag-and-drop, and the order you leave them in is saved to the database.",
  },
  {
    title: "Statistics dashboard",
    body: "Totals, completed work, overdue tasks, and a 14-day activity chart — all computed from your real data, never sample numbers.",
  },
  {
    title: "Dark mode",
    body: "A clean light interface with a dark mode toggle in the navigation, remembered on your device.",
  },
];

const roadmap = [
  { stage: "1", name: "Foundation", detail: "Next.js, TypeScript, Tailwind, Prisma schema, Docker, CI", state: "Done" },
  { stage: "2", name: "Auth", detail: "Register, log in, log out, protected pages", state: "Done" },
  { stage: "3", name: "Workspaces & roles", detail: "Create workspaces, invite members, permission checks", state: "Done" },
  { stage: "4", name: "Projects & tasks", detail: "Full CRUD through the API and UI", state: "Done" },
  { stage: "5", name: "Kanban", detail: "Drag-and-drop, saved order, search and filters", state: "Done" },
  { stage: "6", name: "Dashboard", detail: "Statistics and charts from real data", state: "Done" },
  { stage: "7", name: "Polish", detail: "Screenshots, complete README, deploy guide", state: "Done" },
  { stage: "8", name: "Tests", detail: "Permission tests, task API tests, one end-to-end happy path", state: "Done" },
];

const stack = ["TypeScript", "Next.js", "Tailwind CSS", "PostgreSQL", "Prisma", "Docker", "Vitest", "GitHub Actions"];

function BoardPreview() {
  const columns = [
    { name: "To Do", widths: ["w-4/5", "w-3/5"] },
    { name: "In Progress", widths: ["w-3/4", "w-1/2", "w-2/3"] },
    { name: "Done", widths: ["w-2/3"] },
  ];
  return (
    <figure className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="grid grid-cols-3 gap-3" aria-hidden="true">
        {columns.map((column) => (
          <div key={column.name} className="rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-800/60">
            <p className="mb-3 text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
              {column.name}
            </p>
            <div className="space-y-2">
              {column.widths.map((width, index) => (
                <div key={index} className="rounded-xl bg-white p-3 shadow-sm dark:bg-zinc-900">
                  <div className={`h-2 ${width} rounded-full bg-zinc-300 dark:bg-zinc-700`} />
                  <div className="mt-2 h-2 w-2/5 rounded-full bg-accent/70" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
        Interface preview — an abstract mock of the Kanban board, not real data.
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <a href="#" className="flex items-center gap-2.5" aria-label="TaskFlow home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
            T
          </span>
          <span className="text-lg font-bold tracking-tight">TaskFlow</span>
        </a>
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main">
          <a href="#features" className="hidden rounded-full px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-white hover:text-zinc-950 sm:block dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white">
            Features
          </a>
          <a href="#roadmap" className="hidden rounded-full px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-white hover:text-zinc-950 sm:block dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white">
            Roadmap
          </a>
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-white hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            Log in
          </Link>
          <a
            href="https://github.com/wxyz47/taskflow"
            className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            GitHub
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex-1">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              Open source · Self-hostable · MIT
            </p>
            <h1 className="mt-6 text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
              Project management for small teams, without the clutter.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
              TaskFlow gives your team a workspace of its own: invite members, assign
              roles, plan projects, and move tasks across a Kanban board from To Do
              to Done.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-full bg-zinc-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200">
                Create account
              </Link>
              <Link href="/login" className="rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500">
                Log in
              </Link>
            </div>
          </div>
          <BoardPreview />
        </section>

        <section id="features" className="scroll-mt-8 py-12">
          <h2 className="text-3xl font-bold tracking-tight">What TaskFlow does</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-lg font-bold">{feature.title}</h3>
                <p className="mt-2.5 leading-relaxed text-zinc-600 dark:text-zinc-400">{feature.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="roadmap" className="scroll-mt-8 py-12">
          <h2 className="text-3xl font-bold tracking-tight">Build roadmap</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">
            TaskFlow was built in public, one verified stage at a time.
            All eight roadmap stages are complete and the MVP is ready to
            self-host.
          </p>
          <ol className="mt-8 space-y-3">
            {roadmap.map((item) => (
              <li key={item.stage} className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-3xl border border-zinc-200 bg-white px-6 py-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
                  {item.stage}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{item.name}</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{item.detail}</p>
                </div>
                <span
                  className={
                    item.state === "Done"
                      ? "rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-white"
                      : "rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }
                >
                  {item.state}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="py-12">
          <h2 className="text-3xl font-bold tracking-tight">Built with</h2>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {stack.map((item) => (
              <li key={item} className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold dark:border-zinc-800 dark:bg-zinc-900">
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 py-8 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <p>TaskFlow — built by Wahyudi.</p>
        <p>MIT License</p>
      </footer>
    </div>
  );
}
