import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import {
  CreateProjectForm,
  DeleteProjectForm,
  RestoreProjectForm,
} from "@/components/project-forms";
import { CreateWorkspaceForm } from "@/components/workspace-forms";
import { listProjects, type ProjectSummary } from "@/lib/project-server";
import { canDeleteProject } from "@/lib/projects";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspace-server";
import { roleLabel, type WorkspaceRole } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Projects",
};

function ProjectCard({
  project,
  role,
}: {
  project: ProjectSummary;
  role: WorkspaceRole;
}) {
  const progress =
    project.taskCount === 0
      ? 0
      : Math.round((project.doneCount / project.taskCount) * 100);
  const archived = project.status === "ARCHIVED";
  return (
    <article className="flex flex-col rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg font-bold break-words">
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="hover:text-accent hover:underline dark:hover:text-blue-400"
          >
            {project.name}
          </Link>
        </h3>
        {archived ? (
          <span className="shrink-0 rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            Archived
          </span>
        ) : null}
      </div>
      {project.description ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {project.description}
        </p>
      ) : null}
      <p className="mt-4 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {project.taskCount === 0
          ? "No tasks yet"
          : `${project.doneCount} of ${project.taskCount} ${project.taskCount === 1 ? "task" : "tasks"} done`}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${project.name} progress`}
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          Open project
        </Link>
        {!archived ? (
          <Link
            href={`/dashboard/board?project=${project.id}`}
            className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold transition hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500"
          >
            Open board
          </Link>
        ) : null}
        {archived ? <RestoreProjectForm projectId={project.id} /> : null}
        {archived && canDeleteProject(role) ? (
          <DeleteProjectForm projectId={project.id} projectName={project.name} />
        ) : null}
      </div>
    </article>
  );
}

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaces, active } = await getActiveWorkspace(user.id);
  const projects = active
    ? ((await listProjects(user.id, active.id)) ?? [])
    : [];
  const activeProjects = projects.filter((project) => project.status === "ACTIVE");
  const archivedProjects = projects.filter(
    (project) => project.status === "ARCHIVED",
  );

  return (
    <AppShell user={user} workspaces={workspaces} active={active} section="projects">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Projects</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {active
          ? `Projects in ${active.name}. You are ${roleLabel(active.role)}.`
          : "Create a workspace before starting a project."}
      </p>

      {!active ? (
        <>
          <EmptyWorkspaceCard />
          <section className="mt-5 max-w-xl rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <CreateWorkspaceForm />
          </section>
        </>
      ) : (
        <>
          <section className="mt-8 max-w-xl rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-bold">New project</h2>
            <CreateProjectForm workspaceId={active.id} />
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-bold tracking-tight">
              Active projects
            </h2>
            {activeProjects.length === 0 ? (
              <div className="mt-4 rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <p className="font-bold">No active projects yet</p>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Create your first project above, then add tasks with
                  assignees, due dates, priorities, and labels.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {activeProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} role={active.role} />
                ))}
              </div>
            )}
          </section>

          {archivedProjects.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-xl font-bold tracking-tight">
                Archived projects
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                Archived projects keep their tasks. Restore one to work on
                it again.
              </p>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {archivedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} role={active.role} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </AppShell>
  );
}
