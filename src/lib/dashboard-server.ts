import {
  activityBuckets,
  assignedToUser,
  completionPercent,
  summarizeTasks,
  upcomingDeadlines,
  type ActivityBucket,
  type DashboardSummary,
} from "@/lib/dashboard";
import { db } from "@/lib/db";
import type { TaskPriority, TaskStatus } from "@/lib/projects";
import { getMembership } from "@/lib/workspace-server";

// Server-side dashboard data for one workspace. Gated on membership
// like every other lookup: a non-member gets null, never numbers.
//
// Scope decision, stated in the UI: statistics cover tasks in ACTIVE
// projects. Archiving a project takes its tasks out of the totals,
// deadlines, and chart until it is restored — the dashboard describes
// the work currently on the table.

export type DashboardTaskRow = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string;
  projectName: string;
  assigneeName: string | null;
  dueDate: Date | null;
};

export type DashboardProjectRow = {
  id: string;
  name: string;
  taskCount: number;
  doneCount: number;
  percent: number;
};

export type DashboardActivityEvent = {
  kind: "created" | "completed" | "project-created";
  label: string;
  projectId: string;
  projectName: string;
  at: Date;
};

export type WorkspaceDashboard = {
  summary: DashboardSummary;
  activeProjectCount: number;
  memberCount: number;
  activity: ActivityBucket[];
  deadlines: DashboardTaskRow[];
  assignedToMe: DashboardTaskRow[];
  projects: DashboardProjectRow[];
  recentActivity: DashboardActivityEvent[];
};

export async function getWorkspaceDashboard(
  userId: string,
  workspaceId: string,
  now: Date = new Date(),
): Promise<WorkspaceDashboard | null> {
  const membership = await getMembership(userId, workspaceId);
  if (!membership) return null;

  const [projects, tasks, memberCount] = await Promise.all([
    db.project.findMany({
      where: { workspaceId, status: "ACTIVE" },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, createdAt: true },
    }),
    db.task.findMany({
      where: { project: { workspaceId, status: "ACTIVE" } },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        projectId: true,
        assigneeId: true,
        dueDate: true,
        completedAt: true,
        createdAt: true,
        project: { select: { name: true } },
        assignee: { select: { name: true } },
      },
    }),
    db.workspaceMember.count({ where: { workspaceId } }),
  ]);

  const rows = tasks.map((task) => ({
    ...task,
    projectName: task.project.name,
    assigneeName: task.assignee?.name ?? null,
  }));
  const toRow = (task: (typeof rows)[number]): DashboardTaskRow => ({
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    projectId: task.projectId,
    projectName: task.projectName,
    assigneeName: task.assigneeName,
    dueDate: task.dueDate,
  });

  const projectRows: DashboardProjectRow[] = projects.map((project) => {
    const projectTasks = rows.filter((task) => task.projectId === project.id);
    const doneCount = projectTasks.filter(
      (task) => task.status === "DONE",
    ).length;
    return {
      id: project.id,
      name: project.name,
      taskCount: projectTasks.length,
      doneCount,
      percent: completionPercent(doneCount, projectTasks.length),
    };
  });

  // Recent activity is derived from timestamps that already exist —
  // task created_at, task completed_at, project created_at. There is
  // no separate activity table, and edits that touch neither stamp
  // (renames, moves) do not appear here.
  const events: DashboardActivityEvent[] = [];
  for (const task of rows) {
    events.push({
      kind: "created",
      label: `Task created: ${task.title}`,
      projectId: task.projectId,
      projectName: task.projectName,
      at: task.createdAt,
    });
    if (task.completedAt) {
      events.push({
        kind: "completed",
        label: `Task completed: ${task.title}`,
        projectId: task.projectId,
        projectName: task.projectName,
        at: task.completedAt,
      });
    }
  }
  for (const project of projects) {
    events.push({
      kind: "project-created",
      label: `Project created: ${project.name}`,
      projectId: project.id,
      projectName: project.name,
      at: project.createdAt,
    });
  }
  events.sort((a, b) => b.at.getTime() - a.at.getTime());

  return {
    summary: summarizeTasks(rows, now),
    activeProjectCount: projects.length,
    memberCount,
    activity: activityBuckets(rows, now),
    deadlines: upcomingDeadlines(rows).map(toRow),
    assignedToMe: assignedToUser(rows, userId).map(toRow),
    projects: projectRows,
    recentActivity: events.slice(0, 8),
  };
}
