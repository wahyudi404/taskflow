import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AutoSubmitSelect } from "@/components/app-controls";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import { KanbanBoard, type BoardTask } from "@/components/kanban-board";
import { CreateWorkspaceForm } from "@/components/workspace-forms";
import {
  getProjectAccess,
  listLabels,
  listProjectTasks,
  listProjects,
} from "@/lib/project-server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import {
  getActiveWorkspace,
  listWorkspaceMembers,
} from "@/lib/workspace-server";
import { roleLabel } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Board",
};

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{
    project?: string;
    q?: string;
    priority?: string;
    assignee?: string;
    label?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const { workspaces, active } = await getActiveWorkspace(user.id);

  if (!active) {
    return (
      <AppShell
        user={user}
        workspaces={workspaces}
        active={active}
        section="board"
        title="Board"
        subtitle="Create a workspace before opening a board."
      >
        <EmptyWorkspaceCard />
        <section className="mt-5 max-w-xl rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CreateWorkspaceForm />
        </section>
      </AppShell>
    );
  }

  // A deep-linked project wins when the user can access it (its
  // workspace becomes the shell's active one, like the project page);
  // otherwise the board shows the active workspace's first project.
  let selectedProjectId: string | null = null;
  let boardWorkspace = active;
  if (params.project) {
    const access = await getProjectAccess(user.id, params.project);
    if (!access) notFound();
    selectedProjectId = access.project.id;
    boardWorkspace =
      workspaces.find((workspace) => workspace.id === access.project.workspaceId) ??
      active;
  }

  const projects = (await listProjects(user.id, boardWorkspace.id)) ?? [];
  const activeProjects = projects.filter((project) => project.status === "ACTIVE");
  // Searching from the header should land on a board that actually has
  // a matching task, not just the most recently touched project.
  let searchProjectId: string | null = null;
  if (!selectedProjectId && params.q?.trim()) {
    const match = await db.task.findFirst({
      where: {
        title: { contains: params.q.trim(), mode: "insensitive" },
        project: { workspaceId: boardWorkspace.id, status: "ACTIVE" },
      },
      orderBy: { updatedAt: "desc" },
      select: { projectId: true },
    });
    searchProjectId = match?.projectId ?? null;
  }
  const selected =
    projects.find((project) => project.id === selectedProjectId) ??
    projects.find((project) => project.id === searchProjectId) ??
    activeProjects[0] ??
    null;

  const members =
    (await listWorkspaceMembers(user.id, boardWorkspace.id)) ?? [];
  const labels = (await listLabels(user.id, boardWorkspace.id)) ?? [];
  const taskRows = selected
    ? ((await listProjectTasks(user.id, selected.id)) ?? [])
    : [];
  const tasks: BoardTask[] = taskRows.map((task) => ({
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId,
    assigneeName: task.assigneeName,
    dueDate: task.dueDate?.toISOString() ?? null,
    position: task.position,
    completedAt: task.completedAt?.toISOString() ?? null,
    labels: task.labels,
  }));

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      active={boardWorkspace}
      section="board"
      title="Board"
      subtitle={`${boardWorkspace.name} · You are ${roleLabel(boardWorkspace.role)}. Drag cards between columns, or use the arrow buttons on each card.`}
      searchQuery={params.q ?? ""}
      newTaskHref={selected ? `/dashboard/projects/${selected.id}` : undefined}
    >

      {activeProjects.length === 0 && !selected ? (
        <section className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-7 shadow-sm sm:p-9 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="font-bold">No active projects yet</p>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            The board shows one project at a time. Create a project first,
            add its tasks, and they will appear here as cards you can drag
            from To Do to Done.
          </p>
          <Link
            href="/dashboard/projects"
            className="mt-5 inline-block rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Go to Projects
          </Link>
        </section>
      ) : selected ? (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {activeProjects.length > 1 ? (
              <form method="get" className="min-w-0 flex-1 sm:flex-none">
                <AutoSubmitSelect
                  id="board-project"
                  name="project"
                  ariaLabel="Project"
                  defaultValue={selected.id}
                  className="w-full max-w-full truncate rounded-full border-0 bg-white px-5 py-3 text-base font-semibold shadow-sm sm:w-auto dark:bg-zinc-900"
                >
                  {activeProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </AutoSubmitSelect>
              </form>
            ) : (
              <h2 className="text-xl font-extrabold tracking-tight">{selected.name}</h2>
            )}
            <Link
              href={`/dashboard/projects/${selected.id}`}
              className="ml-auto shrink-0 text-sm font-semibold text-accent hover:underline dark:text-blue-400"
            >
              Project page & tasks →
            </Link>
          </div>

          {selected.status === "ARCHIVED" ? (
            <section className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-bold">This project is archived</p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Its board is read-only while archived. Restore the project
                from its project page to move cards again.
              </p>
              <Link
                href={`/dashboard/projects/${selected.id}`}
                className="mt-4 inline-block rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Open project page
              </Link>
            </section>
          ) : (
            <div className="mt-5">
              <KanbanBoard
                key={selected.id}
                projectId={selected.id}
                initialTasks={tasks}
                members={members.map((member) => ({
                  userId: member.userId,
                  name: member.name,
                }))}
                labels={labels.map((label) => ({
                  id: label.id,
                  name: label.name,
                  color: label.color,
                }))}
                initialFilter={{
                  query: params.q ?? "",
                  priority: params.priority ?? "",
                  assigneeId: params.assignee ?? "",
                  labelId: params.label ?? "",
                }}
              />
            </div>
          )}
        </>
      ) : null}
    </AppShell>
  );
}
