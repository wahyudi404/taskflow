import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

function MiniBoard() {
  const columns = [
    { name: "To Do", widths: ["w-4/5", "w-3/5"] },
    { name: "In Progress", widths: ["w-3/4", "w-1/2"] },
    { name: "Done", widths: ["w-2/3"] },
  ];
  return (
    <div
      className="grid grid-cols-3 gap-3 rounded-3xl bg-white/10 p-4"
      aria-hidden="true"
    >
      {columns.map((column) => (
        <div key={column.name} className="rounded-2xl bg-white/10 p-3">
          <p className="mb-3 text-[11px] font-semibold tracking-wide text-zinc-300 uppercase">
            {column.name}
          </p>
          <div className="space-y-2">
            {column.widths.map((width, index) => (
              <div key={index} className="rounded-xl bg-white p-3">
                <div className={`h-2 ${width} rounded-full bg-zinc-300`} />
                <div className="mt-2 h-2 w-2/5 rounded-full bg-accent/80" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Shared frame for the login and register pages: brand panel with a
 * board preview on desktop, a single full-width card on phones.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="TaskFlow home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
            T
          </span>
          <span className="text-lg font-bold tracking-tight">TaskFlow</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="grid flex-1 items-stretch gap-6 pb-12 lg:grid-cols-2">
        <section className="hidden flex-col justify-between gap-10 rounded-3xl bg-zinc-950 p-10 text-white lg:flex dark:border dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance">
              Your team&apos;s work, in one calm place.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-zinc-300">
              Workspaces with Owner, Admin, and Member roles, projects, and a
              Kanban board from To Do to Done.
            </p>
          </div>
          <MiniBoard />
          <p className="text-sm text-zinc-400">
            No built-in administrator account — you register your own account
            and own your workspace.
          </p>
        </section>

        <section className="flex items-center">
          <div className="w-full rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">{subtitle}</p>
            <div className="mt-7">{children}</div>
            <div className="mt-7 border-t border-zinc-200 pt-5 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
              {footer}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
