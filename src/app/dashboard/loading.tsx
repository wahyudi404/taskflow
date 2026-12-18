export default function DashboardLoading() {
  return (
    <main
      className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8"
      aria-busy="true"
      aria-label="Loading your workspace"
    >
      <div className="animate-pulse space-y-5">
        <div className="h-10 w-56 max-w-full rounded-full bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="h-4 w-24 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="mt-5 h-10 w-16 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="h-5 w-48 rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="mt-8 flex h-40 items-end gap-3" aria-hidden="true">
            {[45, 70, 35, 85, 55, 95, 60].map((height, index) => (
              <div
                key={index}
                className="flex-1 rounded-t-2xl bg-zinc-200 dark:bg-zinc-800"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" role="status">
        Loading your workspace…
      </p>
    </main>
  );
}
