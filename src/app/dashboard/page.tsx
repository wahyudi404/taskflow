import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityChart } from "@/components/activity-chart";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import { CreateWorkspaceForm } from "@/components/workspace-forms";
import {
  getWorkspaceDashboard,
  type DashboardTaskRow,
} from "@/lib/dashboard-server";
import { taskPriorityLabel, taskStatusLabel } from "@/lib/projects";
import { getCurrentUser } from "@/lib/session";
import { isTaskOverdue } from "@/lib/tasks";
import { getActiveWorkspace } from "@/lib/workspace-server";
import { roleLabel } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Dashboard",
};

const cardClassName =
  "rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function StatCard({
  label,
  value,
  hint,
  danger = false,
}: {
  label: string;
  value: number;
  hint: string;
  danger?: boolean;
}) {
  return (
    <article className={cardClassName}>
      <p className="text-xs font-bold tracking-wide text-accent uppercase dark:text-blue-400">
        {label}
      </p>
      <p
        className={`mt-2 text-5xl font-bold tracking-tight ${
          danger && value > 0 ? "text-red-600 dark:text-red-400" : ""
        }`}
      >
        {value}
      </p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{hint}</p>
    </article>
  );
}

function TaskListRow({ task, now }: { task: DashboardTaskRow; now: Date }) {
  const overdue = isTaskOverdue(task, now);
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
      <div className="min-w-0">
        <Link
          href={`/dashboard/projects/${task.projectId}`}
          className="font-semibold break-words hover:text-accent hover:underline dark:hover:text-blue-400"
        >
          {task.title}
        </Link>
        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
          {task.projectName} · {taskStatusLabel(task.status)} ·{" "}
          {taskPriorityLabel(task.priority)} priority
          {task.assigneeName ? ` · ${task.assigneeName}` : " · Unassigned"}
        </p>
      </div>
      {task.dueDate ? (
        <p
          className={`shrink-0 text-sm ${
            overdue
              ? "font-bold text-red-600 dark:text-red-400"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          Due {formatDate(task.dueDate)}
          {overdue ? " (overdue)" : ""}
        </p>
      ) : (
        <p className="shrink-0 text-sm text-zinc-600 dark:text-zinc-400">
          No due date
        </p>
      )}
    </li>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaces, active } = await getActiveWorkspace(user.id);
  const now = new Date();
  const dashboard = active
    ? await getWorkspaceDashboard(user.id, active.id, now)
    : null;

  return (
    <AppShell user={user} workspaces={workspaces} active={active} section="dashboard">
      <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {active ? active.name : `Welcome, ${user.name}`}
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {active
          ? `You are ${roleLabel(active.role)} of this workspace · ${active.memberCount} ${active.memberCount === 1 ? "member" : "members"}. Statistics cover tasks in active projects.`
          : `Signed in as ${user.email}.`}
      </p>

      {!active || !dashboard ? (
        <>
          <EmptyWorkspaceCard />
          <section className={`mt-5 max-w-xl ${cardClassName}`}>
            <CreateWorkspaceForm />
          </section>
        </>
      ) : dashboard.activeProjectCount === 0 ? (
        <>
          <section className={`mt-8 ${cardClassName} sm:p-9`}>
            <h2 className="text-2xl font-bold tracking-tight">
              Start your first project
            </h2>
            <p className="mt-2.5 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">
              This workspace has no active projects yet, so there is
              nothing to count. Create a project, add tasks, and this
              dashboard fills with your team&apos;s real numbers —
              totals, overdue work, deadlines, and a 14-day activity
              chart. Nothing here is sample data.
            </p>
            <Link
              href="/dashboard/projects"
              className="mt-5 inline-block rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Create a project
            </Link>
          </section>
          <section className={`mt-5 max-w-xl ${cardClassName}`}>
            <h2 className="mb-4 text-lg font-bold">Create another workspace</h2>
            <CreateWorkspaceForm compact />
          </section>
        </>
      ) : (
        <>
          <section
            className="mt-8 grid grid-cols-2 gap-5 xl:grid-cols-4"
            aria-label="Task statistics"
          >
            <StatCard
              label="Total tasks"
              value={dashboard.summary.total}
              hint={`${dashboard.summary.todo} to do in active projects`}
            />
            <StatCard
              label="Completed"
              value={dashboard.summary.done}
              hint={`${dashboard.summary.completionPercent}% of all tasks`}
            />
            <StatCard
              label="In progress"
              value={dashboard.summary.inProgress}
              hint="Being worked on right now"
            />
            <StatCard
              label="Overdue"
              value={dashboard.summary.overdue}
              hint="Past due and not done"
              danger
            />
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <section className={`${cardClassName} lg:col-span-2`} aria-label="Activity">
              <h2 className="text-xl font-bold tracking-tight">
                Activity, last 14 days
              </h2>
              <div className="mt-4">
                {dashboard.activity.some(
                  (bucket) => bucket.completed > 0 || bucket.created > 0,
                ) ? (
                  <ActivityChart buckets={dashboard.activity} />
                ) : (
                  <p className="leading-relaxed text-zinc-600 dark:text-zinc-400">
                    No tasks were created or completed in the last 14
                    days. Add a task or finish one on the board and it
                    will show up here.
                  </p>
                )}
              </div>
            </section>

            <section className={cardClassName} aria-label="Completion">
              <p className="text-xs font-bold tracking-wide text-accent uppercase dark:text-blue-400">
                Completion
              </p>
              <p className="mt-2 text-6xl font-bold tracking-tight">
                {dashboard.summary.completionPercent}
                <span className="text-3xl text-zinc-400">%</span>
              </p>
              <div
                className="mt-4 h-3 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                role="progressbar"
                aria-valuenow={dashboard.summary.completionPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Workspace completion"
              >
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${dashboard.summary.completionPercent}%` }}
                />
              </div>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-zinc-600 dark:text-zinc-400">
                    Active projects
                  </dt>
                  <dd className="text-lg font-bold">
                    {dashboard.activeProjectCount}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-zinc-600 dark:text-zinc-400">Members</dt>
                  <dd className="text-lg font-bold">{dashboard.memberCount}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-zinc-600 dark:text-zinc-400">Your role</dt>
                  <dd className="text-lg font-bold">{roleLabel(active.role)}</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/dashboard/board"
                  className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Open board
                </Link>
                <Link
                  href="/dashboard/projects"
                  className="rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500"
                >
                  Projects
                </Link>
              </div>
            </section>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className={cardClassName} aria-label="Upcoming deadlines">
              <h2 className="text-xl font-bold tracking-tight">
                Upcoming deadlines
              </h2>
              {dashboard.deadlines.length === 0 ? (
                <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">
                  No unfinished tasks have a due date. Set one on a task
                  and it will appear here, soonest first.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {dashboard.deadlines.map((task) => (
                    <TaskListRow key={task.id} task={task} now={now} />
                  ))}
                </ul>
              )}
            </section>

            <section className={cardClassName} aria-label="Assigned to you">
              <h2 className="text-xl font-bold tracking-tight">
                Assigned to you
              </h2>
              {dashboard.assignedToMe.length === 0 ? (
                <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Nothing is assigned to you right now. Tasks assigned
                  to you in this workspace will appear here.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {dashboard.assignedToMe.map((task) => (
                    <TaskListRow key={task.id} task={task} now={now} />
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className={cardClassName} aria-label="Project progress">
              <h2 className="text-xl font-bold tracking-tight">
                Project progress
              </h2>
              <ul className="mt-4 space-y-5">
                {dashboard.projects.map((project) => (
                  <li key={project.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        className="font-semibold break-words hover:text-accent hover:underline dark:hover:text-blue-400"
                      >
                        {project.name}
                      </Link>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {project.doneCount}/{project.taskCount} done ·{" "}
                        {project.percent}%
                      </p>
                    </div>
                    <div
                      className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                      role="progressbar"
                      aria-valuenow={project.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${project.name} progress`}
                    >
                      <div
                        className="h-full rounded-full bg-zinc-950 dark:bg-zinc-100"
                        style={{ width: `${project.percent}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className={cardClassName} aria-label="Recent activity">
              <h2 className="text-xl font-bold tracking-tight">
                Recent activity
              </h2>
              {dashboard.recentActivity.length === 0 ? (
                <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Nothing yet. Creating projects and tasks will fill
                  this list.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {dashboard.recentActivity.map((event, index) => (
                    <li
                      key={`${event.kind}-${event.projectId}-${event.at.toISOString()}-${index}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium break-words">{event.label}</p>
                        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                          {event.projectName}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm text-zinc-600 dark:text-zinc-400">
                        {formatDate(event.at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
                Derived from project and task created/completed
                timestamps.
              </p>
            </section>
          </div>

          <section className={`mt-5 max-w-xl ${cardClassName}`}>
            <h2 className="mb-4 text-lg font-bold">Create another workspace</h2>
            <CreateWorkspaceForm compact />
          </section>
        </>
      )}
    </AppShell>
  );
}
