import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

function BrandPreview() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-[24px] bg-zinc-100 p-5 dark:bg-zinc-800/60">
          <p className="text-sm font-bold">Completed Today</p>
          <div className="mt-4 flex items-end gap-2">
            <span className="h-5 w-3.5 rounded-md bg-zinc-300 dark:bg-zinc-700" />
            <span className="h-3 w-3.5 rounded-md bg-zinc-300 dark:bg-zinc-700" />
            <span className="h-6 w-3.5 rounded-md bg-zinc-300 dark:bg-zinc-700" />
            <span className="h-11 w-3.5 rounded-md bg-accent" />
            <span className="ml-1 text-4xl leading-none font-extrabold">2</span>
          </div>
        </div>
        <div className="rounded-[24px] bg-zinc-100 p-5 dark:bg-zinc-800/60">
          <p className="flex items-baseline justify-between text-sm font-bold">
            Weekly Target
            <span className="text-accent dark:text-blue-400">33%</span>
          </p>
          <p className="mt-3 text-3xl font-extrabold">
            4 <span className="text-lg font-bold text-zinc-500 dark:text-zinc-400">/ 12 tasks</span>
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="striped-progress h-full w-1/3 rounded-full" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { name: "To Do", widths: ["w-4/5", "w-3/5"] },
          { name: "In Progress", widths: ["w-3/4", "w-1/2"] },
          { name: "Done", widths: ["w-2/3"] },
        ].map((column) => (
          <div key={column.name} className="rounded-[24px] bg-zinc-100 p-4 dark:bg-zinc-800/60">
            <p className="mb-3 text-[11px] font-bold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
              {column.name}
            </p>
            <div className="space-y-2">
              {column.widths.map((width, index) => (
                <div key={index} className="rounded-2xl bg-white p-3 shadow-sm dark:bg-zinc-900">
                  <div className={`h-2 ${width} rounded-full bg-zinc-300 dark:bg-zinc-700`} />
                  <div className="mt-2 h-2 w-2/5 rounded-full bg-accent/80" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Frame for log in / register, following the original TaskFlow App:
 * a white brand card with a dashboard preview on the left (desktop),
 * the form card on the right; one full card on phones.
 */
export function AuthShell({
  mode,
  title,
  subtitle,
  children,
  footer,
}: {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const tabClass = (active: boolean) =>
    active
      ? "rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-zinc-950"
      : "rounded-full px-5 py-2.5 text-sm font-semibold text-zinc-600 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white";
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="grid flex-1 items-stretch gap-5 pb-10 lg:grid-cols-2">
        <section className="hidden flex-col justify-between gap-10 rounded-[32px] bg-white p-10 shadow-sm lg:flex dark:bg-zinc-900">
          <div>
            <h2 className="text-4xl leading-tight font-extrabold tracking-tight text-balance">
              Teamwork, clearly visible in one dashboard.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-zinc-600 dark:text-zinc-400">
              Workspaces with Owner, Admin, and Member roles, projects,
              and a Kanban board from To Do to Done.
            </p>
          </div>
          <BrandPreview />
        </section>

        <section className="flex items-center">
          <div className="w-full rounded-[32px] bg-white p-7 shadow-sm sm:p-9 dark:bg-zinc-900">
            <nav className="mb-7 inline-flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800" aria-label="Account">
              <Link href="/login" className={tabClass(mode === "login")} aria-current={mode === "login" ? "page" : undefined}>
                Log in
              </Link>
              <Link href="/register" className={tabClass(mode === "register")} aria-current={mode === "register" ? "page" : undefined}>
                Register
              </Link>
            </nav>
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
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
