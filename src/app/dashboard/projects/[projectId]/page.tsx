import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import {
  ArchiveProjectForm,
  CreateLabelForm,
  DeleteLabelForm,
  DeleteProjectForm,
  DeleteTaskForm,
  EditProjectForm,
  RestoreProjectForm,
  SetTaskStatusForm,
  TaskForm,
} from "@/components/project-forms";
import {
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/workspace-forms";
import {
  getProjectAccess,
  listLabels,
  listProjectTasks,
  type TaskRow,
} from "@/lib/project-server";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  canDeleteProject,
  filterTasks,
  formatDueDateInput,
  taskPriorityLabel,
  taskStatusLabel,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/projects";
import { getCurrentUser } from "@/lib/session";
import { isTaskOverdue } from "@/lib/tasks";
import {
  getActiveWorkspace,
  listWorkspaceMembers,
} from "@/lib/workspace-server";
import { roleLabel } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Project",
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const statusPillClass: Record<TaskStatus, string> = {
  TODO: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  IN_PROGRESS: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  DONE: "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950",
};

const priorityPillClass: Record<TaskPriority, string> = {
  LOW: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  MEDIUM: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
  HIGH: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  URGENT: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200",
};

function TaskCard({
  task,
  projectId,
  members,
  labels,
}: {
  task: TaskRow;
  projectId: string;
  members: { userId: string; name: string }[];
  labels: { id: string; name: string; color: string }[];
}) {
  const overdue = isTaskOverdue(task);
  return (
    <article className="rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3
          className={`min-w-0 text-lg font-bold break-words ${
            task.status === "DONE"
              ? "text-zinc-600 line-through dark:text-zinc-400"
              : ""
          }`}
        >
          {task.title}
        </h3>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${statusPillClass[task.status]}`}
          >
            {taskStatusLabel(task.status)}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${priorityPillClass[task.priority]}`}
          >
            {taskPriorityLabel(task.priority)}
          </span>
        </div>
      </div>

      {task.description ? (
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
          {task.description}
        </p>
      ) : null}

      {task.labels.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {task.labels.map((label) => (
            <span
              key={label.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: label.color }}
                aria-hidden="true"
              />
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

      <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
        <div className="flex gap-1.5">
          <dt className="font-semibold">Assignee:</dt>
          <dd>{task.assigneeName ?? "Unassigned"}</dd>
        </div>
        {task.dueDate ? (
          <div className="flex gap-1.5">
            <dt className="font-semibold">Due:</dt>
            <dd className={overdue ? "font-bold text-red-600 dark:text-red-400" : ""}>
              {formatDate(task.dueDate)}
              {overdue ? " (overdue)" : ""}
            </dd>
          </div>
        ) : null}
        {task.completedAt ? (
          <div className="flex gap-1.5">
            <dt className="font-semibold">Completed:</dt>
            <dd>{formatDate(task.completedAt)}</dd>
          </div>
        ) : null}
        {task.createdByName ? (
          <div className="flex gap-1.5">
            <dt className="font-semibold">Created by:</dt>
            <dd>{task.createdByName}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5 flex flex-wrap items-start gap-2">
        {task.status === "DONE" ? (
          <SetTaskStatusForm taskId={task.id} nextStatus="TODO" label="Reopen" />
        ) : (
          <SetTaskStatusForm taskId={task.id} nextStatus="DONE" label="Mark done" />
        )}
        <DeleteTaskForm taskId={task.id} taskTitle={task.title} />
      </div>

      <details className="group mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-semibold text-accent hover:underline dark:text-blue-400">
          Edit task
        </summary>
        <div className="mt-4">
          <TaskForm
            projectId={projectId}
            taskId={task.id}
            members={members}
            labels={labels}
            defaults={{
              title: task.title,
              description: task.description ?? "",
              status: task.status,
              priority: task.priority,
              assigneeId: task.assigneeId ?? "",
              dueDate: formatDueDateInput(task.dueDate),
              labelIds: task.labels.map((label) => label.id),
            }}
          />
        </div>
      </details>
    </article>
  );
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{
    q?: string;
    status?: string;
    priority?: string;
    assignee?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { projectId } = await params;
  const filters = await searchParams;

  // No membership in the project's workspace means the project is
  // indistinguishable from one that does not exist.
  const access = await getProjectAccess(user.id, projectId);
  if (!access) notFound();
  const { project, role, workspaceName } = access;

  const { workspaces } = await getActiveWorkspace(user.id);
  const active =
    workspaces.find((workspace) => workspace.id === project.workspaceId) ??
    null;
  const members =
    (await listWorkspaceMembers(user.id, project.workspaceId)) ?? [];
  const memberOptions = members.map((member) => ({
    userId: member.userId,
    name: member.name,
  }));
  const labels = (await listLabels(user.id, project.workspaceId)) ?? [];
  const labelOptions = labels.map((label) => ({
    id: label.id,
    name: label.name,
    color: label.color,
  }));
  const tasks = (await listProjectTasks(user.id, projectId)) ?? [];
  const visibleTasks = filterTasks(tasks, {
    query: filters.q,
    status: filters.status,
    priority: filters.priority,
    assigneeId: filters.assignee,
  });
  const filtering = Boolean(
    filters.q || filters.status || filters.priority || filters.assignee,
  );
  const doneCount = tasks.filter((task) => task.status === "DONE").length;
  const archived = project.status === "ARCHIVED";

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      active={active}
      section="projects"
      title={
        <>
          {project.name}
          {archived ? (
            <span className="ml-3 align-middle rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              Archived
            </span>
          ) : null}
        </>
      }
      subtitle={`${workspaceName} · You are ${roleLabel(role)} · ${
        tasks.length === 0
          ? "No tasks yet"
          : `${doneCount} of ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} done`
      }`}
      searchQuery={filters.q ?? ""}
      newTaskHref={`/dashboard/projects/${project.id}`}
    >
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
        <Link
          href="/dashboard/projects"
          className="text-sm font-semibold text-accent hover:underline dark:text-blue-400"
        >
          ← All projects
        </Link>
        <Link
          href={`/dashboard/board?project=${project.id}`}
          className="text-sm font-semibold text-accent hover:underline dark:text-blue-400"
        >
          Open board →
        </Link>
      </div>
      {project.description ? (
        <p className="mt-3 max-w-2xl leading-relaxed whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
          {project.description}
        </p>
      ) : null}

      <section className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-lg font-bold">Add a task</h2>
        <TaskForm
          projectId={project.id}
          members={memberOptions}
          labels={labelOptions}
        />
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold tracking-tight">Tasks</h2>
        <form
          method="get"
          className="mt-4 grid gap-3 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div>
            <label htmlFor="task-search" className="mb-1.5 block text-sm font-semibold">
              Search title
            </label>
            <input
              id="task-search"
              name="q"
              type="search"
              placeholder="Search tasks…"
              defaultValue={filters.q ?? ""}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="task-filter-status" className="mb-1.5 block text-sm font-semibold">
              Status
            </label>
            <select
              id="task-filter-status"
              name="status"
              defaultValue={filters.status ?? ""}
              className={inputClassName}
            >
              <option value="">All statuses</option>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {taskStatusLabel(status)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-filter-priority" className="mb-1.5 block text-sm font-semibold">
              Priority
            </label>
            <select
              id="task-filter-priority"
              name="priority"
              defaultValue={filters.priority ?? ""}
              className={inputClassName}
            >
              <option value="">All priorities</option>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {taskPriorityLabel(priority)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-filter-assignee" className="mb-1.5 block text-sm font-semibold">
              Assignee
            </label>
            <select
              id="task-filter-assignee"
              name="assignee"
              defaultValue={filters.assignee ?? ""}
              className={inputClassName}
            >
              <option value="">Everyone</option>
              <option value="unassigned">Unassigned</option>
              {memberOptions.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={primaryButtonClassName}>
              Filter
            </button>
            {filtering ? (
              <Link
                href={`/dashboard/projects/${project.id}`}
                className={secondaryButtonClassName}
              >
                Clear
              </Link>
            ) : null}
          </div>
        </form>

        {tasks.length === 0 ? (
          <div className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="font-bold">No tasks yet</p>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Add the first task above. Tasks you add here appear as cards
              on the Kanban board.
            </p>
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="font-bold">No tasks match</p>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Nothing matches the current search and filters.{" "}
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="font-semibold text-accent hover:underline dark:text-blue-400"
              >
                Clear them
              </Link>{" "}
              to see all {tasks.length} tasks.
            </p>
          </div>
        ) : (
          <>
            {filtering ? (
              <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                Showing {visibleTasks.length} of {tasks.length} tasks.
              </p>
            ) : null}
            <div className="mt-5 space-y-5">
              {visibleTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  projectId={project.id}
                  members={memberOptions}
                  labels={labelOptions}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <section className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-bold">Labels</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Labels belong to the whole workspace and can be attached to any
          task. Tick them in the task form above.
        </p>
        {labels.length > 0 ? (
          <ul className="mt-5 divide-y divide-zinc-200 dark:divide-zinc-800">
            {labels.map((label) => (
              <li
                key={label.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: label.color }}
                    aria-hidden="true"
                  />
                  {label.name}
                </span>
                <span className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {label.taskCount} {label.taskCount === 1 ? "task" : "tasks"}
                </span>
                <DeleteLabelForm
                  labelId={label.id}
                  labelName={label.name}
                  projectId={project.id}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            No labels yet.
          </p>
        )}
        <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <CreateLabelForm workspaceId={project.workspaceId} projectId={project.id} />
        </div>
      </section>

      <section className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-lg font-bold">Project settings</h2>
        <EditProjectForm
          projectId={project.id}
          currentName={project.name}
          currentDescription={project.description}
        />
        <div className="mt-6 flex flex-wrap items-start gap-2 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          {archived ? (
            <RestoreProjectForm projectId={project.id} />
          ) : (
            <ArchiveProjectForm projectId={project.id} />
          )}
          {canDeleteProject(role) ? (
            <DeleteProjectForm projectId={project.id} projectName={project.name} />
          ) : (
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Only the Owner or an Admin can delete this project. You can
              archive it instead.
            </p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
