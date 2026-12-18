import { db } from "@/lib/db";
import type {
  ProjectStatus,
  TaskPriority,
  TaskStatus,
} from "@/lib/projects";
import { getMembership } from "@/lib/workspace-server";
import type { WorkspaceRole } from "@/lib/workspaces";

// Server-side project/task lookups. Every lookup is gated on the
// signed-in user's workspace membership: a guessed project or task ID
// from another workspace resolves to null, exactly like a missing one.

export type ProjectSummary = {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  description: string | null;
  status: ProjectStatus;
  taskCount: number;
  doneCount: number;
  updatedAt: Date;
};

/** Projects of a workspace the user belongs to; null when not a member. */
export async function listProjects(
  userId: string,
  workspaceId: string,
): Promise<ProjectSummary[] | null> {
  const membership = await getMembership(userId, workspaceId);
  if (!membership) return null;

  const projects = await db.project.findMany({
    where: { workspaceId },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: { _count: { select: { tasks: true } } },
  });
  const doneCounts = await db.task.groupBy({
    by: ["projectId"],
    where: {
      status: "DONE",
      projectId: { in: projects.map((project) => project.id) },
    },
    _count: { _all: true },
  });
  const doneByProject = new Map(
    doneCounts.map((row) => [row.projectId, row._count._all]),
  );

  return projects.map((project) => ({
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    slug: project.slug,
    description: project.description,
    status: project.status,
    taskCount: project._count.tasks,
    doneCount: doneByProject.get(project.id) ?? 0,
    updatedAt: project.updatedAt,
  }));
}

export type ProjectAccess = {
  project: {
    id: string;
    workspaceId: string;
    name: string;
    slug: string;
    description: string | null;
    status: ProjectStatus;
    createdAt: Date;
    updatedAt: Date;
  };
  role: WorkspaceRole;
  workspaceName: string;
};

/**
 * A project plus the user's role in its workspace, or null when the
 * project does not exist or the user is not a member of its workspace.
 * This is the permission gate for every project/task query and action.
 */
export async function getProjectAccess(
  userId: string,
  projectId: string,
): Promise<ProjectAccess | null> {
  if (!projectId) return null;
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { workspace: { select: { name: true } } },
  });
  if (!project) return null;
  const membership = await getMembership(userId, project.workspaceId);
  if (!membership) return null;
  return {
    project: {
      id: project.id,
      workspaceId: project.workspaceId,
      name: project.name,
      slug: project.slug,
      description: project.description,
      status: project.status,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    },
    role: membership.role,
    workspaceName: project.workspace.name,
  };
}

export type TaskRow = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  createdByName: string | null;
  dueDate: Date | null;
  position: number;
  completedAt: Date | null;
  labels: { id: string; name: string; color: string }[];
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Tasks of a project the user can access, in Kanban column order
 * (status, then position). Null when the project is not accessible.
 */
export async function listProjectTasks(
  userId: string,
  projectId: string,
): Promise<TaskRow[] | null> {
  const access = await getProjectAccess(userId, projectId);
  if (!access) return null;

  const tasks = await db.task.findMany({
    where: { projectId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: {
      assignee: { select: { name: true } },
      createdBy: { select: { name: true } },
      labels: {
        include: { label: { select: { id: true, name: true, color: true } } },
        orderBy: { label: { name: "asc" } },
      },
    },
  });
  return tasks.map((task) => ({
    id: task.id,
    projectId: task.projectId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId,
    assigneeName: task.assignee?.name ?? null,
    createdByName: task.createdBy?.name ?? null,
    dueDate: task.dueDate,
    position: task.position,
    completedAt: task.completedAt,
    labels: task.labels.map((entry) => entry.label),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }));
}

export type LabelRow = {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
  taskCount: number;
};

/** Labels of a workspace the user belongs to; null when not a member. */
export async function listLabels(
  userId: string,
  workspaceId: string,
): Promise<LabelRow[] | null> {
  const membership = await getMembership(userId, workspaceId);
  if (!membership) return null;
  const labels = await db.label.findMany({
    where: { workspaceId },
    orderBy: { name: "asc" },
    include: { _count: { select: { tasks: true } } },
  });
  return labels.map((label) => ({
    id: label.id,
    workspaceId: label.workspaceId,
    name: label.name,
    color: label.color,
    taskCount: label._count.tasks,
  }));
}
