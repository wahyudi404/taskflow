import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ModalButton } from "@/components/app-controls";
import { AppShell, EmptyWorkspaceCard } from "@/components/app-shell";
import {
  ArchiveProjectForm,
  CreateProjectForm,
  DeleteProjectForm,
  EditProjectForm,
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

// Letter-tile colors, in the blue family of the original app.
const tileColors = [
  "bg-[#2563eb]",
  "bg-[#0891b2]",
  "bg-[#0ea5e9]",
  "bg-[#4f46e5]",
  "bg-[#0284c7]",
  "bg-[#1d4ed8]",
];

function tileColor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tileColors[hash % tileColors.length];
}

const pencilIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" /></svg>
);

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
    <article className="rounded-[32px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start gap-4">
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] text-2xl font-extrabold text-white ${tileColor(project.name)}`}
          aria-hidden="true"
        >
          {project.name.trim().charAt(0).toUpperCase() || "P"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-2 text-lg font-extrabold tracking-tight break-words">
            <Link
              href={`/dashboard/projects/${project.id}`}
              className="hover:text-accent hover:underline dark:hover:text-blue-400"
            >
              {project.name}
            </Link>
            {archived ? (
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                Archived
              </span>
            ) : null}
          </h3>
          {project.description ? (
            <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {project.description}
            </p>
          ) : null}
        </div>
      </div>

      <div
        className="mt-5 h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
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
      <p className="mt-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {project.taskCount === 0
          ? "No tasks yet · 0%"
          : `${project.doneCount} of ${project.taskCount} ${project.taskCount === 1 ? "task" : "tasks"} done · ${progress}%`}
      </p>

      <div className="mt-4 flex items-center gap-2.5">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="flex h-12 items-center rounded-full bg-accent px-5 text-base font-bold whitespace-nowrap text-white transition hover:bg-blue-700"
        >
          View tasks
        </Link>
        <ModalButton
          label={pencilIcon}
          title={`Edit project`}
          ariaLabel={`Edit project ${project.name}`}
          buttonClassName="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500"
        >
          <EditProjectForm
            projectId={project.id}
            currentName={project.name}
            currentDescription={project.description}
          />
        </ModalButton>
        {archived ? (
          <RestoreProjectForm projectId={project.id} iconOnly />
        ) : (
          <ArchiveProjectForm projectId={project.id} iconOnly />
        )}
        {canDeleteProject(role) ? (
          <DeleteProjectForm
            projectId={project.id}
            projectName={project.name}
            iconOnly
          />
        ) : null}
      </div>
    </article>
  );
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const showAll = params.view === "all";
  const { workspaces, active } = await getActiveWorkspace(user.id);
  const projects = active
    ? ((await listProjects(user.id, active.id)) ?? [])
    : [];
  const visible = showAll
    ? projects
    : projects.filter((project) => project.status === "ACTIVE");

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      active={active}
      section="projects"
      title="Projects"
      subtitle={
        active
          ? `${active.name} · Hello, ${user.name} · You are ${roleLabel(active.role)}`
          : "Create a workspace before starting a project."
      }
    >
      {!active ? (
        <>
          <EmptyWorkspaceCard />
          <section className="mt-5 max-w-xl rounded-[32px] border border-zinc-200 bg-white p-6 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
            <CreateWorkspaceForm />
          </section>
        </>
      ) : (
        <>
          <div className="mt-5 flex items-center gap-2 sm:gap-3">
            <div
              className="flex shrink-0 items-center rounded-full bg-white p-1 shadow-sm dark:bg-zinc-900"
              role="tablist"
              aria-label="Project filter"
            >
              <Link
                href="/dashboard/projects"
                role="tab"
                aria-selected={!showAll}
                className={
                  !showAll
                    ? "rounded-full bg-zinc-100 px-3 py-2.5 text-[13px] font-extrabold sm:px-4 sm:text-sm whitespace-nowrap dark:bg-zinc-800"
                    : "rounded-full px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap text-zinc-600 sm:px-4 sm:text-sm transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                }
              >
                Active
              </Link>
              <Link
                href="/dashboard/projects?view=all"
                role="tab"
                aria-selected={showAll}
                className={
                  showAll
                    ? "rounded-full bg-zinc-100 px-3 py-2.5 text-[13px] font-extrabold sm:px-4 sm:text-sm whitespace-nowrap dark:bg-zinc-800"
                    : "rounded-full px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap text-zinc-600 sm:px-4 sm:text-sm transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                }
              >
                All + Archived
              </Link>
            </div>
            <span className="flex-1" />
            <ModalButton
              label="+ New Project"
              title="New project"
              buttonClassName="flex h-12 shrink-0 items-center rounded-full bg-zinc-950 px-4 text-[15px] font-bold sm:px-5 sm:text-base whitespace-nowrap text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <CreateProjectForm workspaceId={active.id} />
            </ModalButton>
          </div>

          {visible.length === 0 ? (
            <div className="mt-5 rounded-[32px] border border-zinc-200 bg-white p-6 shadow-sm sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-bold">
                {showAll ? "No projects yet" : "No active projects yet"}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Tap + New Project to create one, then add tasks with
                assignees, due dates, priorities, and labels.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {visible.map((project) => (
                <ProjectCard key={project.id} project={project} role={active.role} />
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
