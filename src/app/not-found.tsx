import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for does not exist on TaskFlow.",
};

export default function NotFound() {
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
      <main className="flex flex-1 items-center justify-center py-16">
        <section className="w-full max-w-xl rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm sm:p-12 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-bold tracking-wide text-accent uppercase dark:text-blue-400">
            404
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            This page does not exist
          </h1>
          <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">
            The link may be outdated, or the page may have moved. Your
            workspaces and tasks are right where you left them.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-full bg-zinc-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Go to dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500"
            >
              Back to home
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
