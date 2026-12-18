"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getProjectAccess } from "@/lib/project-server";
import {
  canDeleteProject,
  isLabelColor,
  isTaskPriority,
  isTaskStatus,
  nextCompletedAt,
  nextPosition,
  parseDueDate,
  slugifyProjectName,
  validateLabelName,
  validateProjectDescription,
  validateProjectName,
  validateTaskDescription,
  validateTaskTitle,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/projects";
import { recordActivity } from "@/lib/notification-server";
import { getCurrentUser } from "@/lib/session";
import { getMembership } from "@/lib/workspace-server";

export type ProjectFormState = {
  error?: string;
  message?: string;
  values: { name?: string; description?: string; title?: string };
};

const NOT_ACCESSIBLE =
  "That project is not available in your workspaces.";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

function refreshProjectPages(projectId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  if (projectId) revalidatePath(`/dashboard/projects/${projectId}`);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// ---------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------

export async function createProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const name = String(formData.get("name") ?? "");
  const description = String(formData.get("description") ?? "");
  const values = { name, description };

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) {
    return { error: "You do not have access to that workspace.", values };
  }
  const nameError = validateProjectName(name);
  if (nameError) return { error: nameError, values };
  const descriptionError = validateProjectDescription(description);
  if (descriptionError) return { error: descriptionError, values };

  const trimmedName = name.trim();
  const baseSlug = slugifyProjectName(trimmedName);

  // Slugs are unique per workspace; on a collision, retry with a suffix.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${randomBytes(3).toString("hex")}`;
    try {
      const project = await db.project.create({
        data: {
          workspaceId,
          name: trimmedName,
          slug,
          description: description.trim() || null,
        },
        select: { id: true },
      });
      await recordActivity(db, {
        workspaceId,
        actorId: user.id,
        projectId: project.id,
        kind: "PROJECT_CREATED",
        title: `Project created: ${trimmedName}`,
      });
      refreshProjectPages(project.id);
      redirect(`/dashboard/projects/${project.id}`);
    } catch (error) {
      if (isUniqueViolation(error)) continue;
      throw error;
    }
  }
  return {
    error: "Could not create the project. Please try a different name.",
    values,
  };
}

export async function updateProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const name = String(formData.get("name") ?? "");
  const description = String(formData.get("description") ?? "");
  const values = { name, description };

  const access = await getProjectAccess(user.id, projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values };
  const nameError = validateProjectName(name);
  if (nameError) return { error: nameError, values };
  const descriptionError = validateProjectDescription(description);
  if (descriptionError) return { error: descriptionError, values };

  // The slug stays as created so existing references never break.
  await db.project.update({
    where: { id: projectId },
    data: {
      name: name.trim(),
      description: description.trim() || null,
    },
  });
  refreshProjectPages(projectId);
  return { message: "Project saved.", values: { name: name.trim(), description } };
}

export async function archiveProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const access = await getProjectAccess(user.id, projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  await db.project.update({
    where: { id: projectId },
    data: { status: "ARCHIVED" },
  });
  await recordActivity(db, {
    workspaceId: access.project.workspaceId,
    actorId: user.id,
    projectId,
    kind: "PROJECT_ARCHIVED",
    title: `Project archived: ${access.project.name}`,
  });
  refreshProjectPages(projectId);
  return { message: "Project archived.", values: {} };
}

export async function restoreProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const access = await getProjectAccess(user.id, projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  await db.project.update({
    where: { id: projectId },
    data: { status: "ACTIVE" },
  });
  await recordActivity(db, {
    workspaceId: access.project.workspaceId,
    actorId: user.id,
    projectId,
    kind: "PROJECT_RESTORED",
    title: `Project restored: ${access.project.name}`,
  });
  refreshProjectPages(projectId);
  return { message: "Project restored.", values: {} };
}

export async function deleteProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const access = await getProjectAccess(user.id, projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };
  if (!canDeleteProject(access.role)) {
    return {
      error:
        "Only the Owner or an Admin can delete a project. You can archive it instead.",
      values: {},
    };
  }

  // Cascades remove the project's tasks and their label links. The
  // activity row keeps its title snapshot; its project link nulls out.
  await db.project.delete({ where: { id: projectId } });
  await recordActivity(db, {
    workspaceId: access.project.workspaceId,
    actorId: user.id,
    kind: "PROJECT_DELETED",
    title: `Project deleted: ${access.project.name}`,
  });
  refreshProjectPages();
  redirect("/dashboard/projects");
}

// ---------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------

type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dueDate: Date | null;
  labelIds: string[];
};

function readTaskInput(
  formData: FormData,
): { input: TaskInput } | { error: string; values: ProjectFormState["values"] } {
  const title = String(formData.get("title") ?? "");
  const description = String(formData.get("description") ?? "");
  const status = String(formData.get("status") ?? "TODO");
  const priority = String(formData.get("priority") ?? "MEDIUM");
  const assigneeId = String(formData.get("assigneeId") ?? "");
  const dueDateRaw = String(formData.get("dueDate") ?? "");
  const labelIds = formData
    .getAll("labelIds")
    .map((value) => String(value))
    .filter(Boolean);
  const values = { title, description };

  const titleError = validateTaskTitle(title);
  if (titleError) return { error: titleError, values };
  const descriptionError = validateTaskDescription(description);
  if (descriptionError) return { error: descriptionError, values };
  if (!isTaskStatus(status)) {
    return { error: "Please choose a valid task status.", values };
  }
  if (!isTaskPriority(priority)) {
    return { error: "Please choose a valid task priority.", values };
  }
  const dueDate = parseDueDate(dueDateRaw);
  if (dueDate === undefined) {
    return { error: "Please enter a valid due date.", values };
  }

  return {
    input: {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      assigneeId: assigneeId || null,
      dueDate,
      labelIds: [...new Set(labelIds)],
    },
  };
}

/**
 * The assignee must be a member of the project's workspace and every
 * label must belong to it — IDs from other workspaces are rejected.
 */
async function validateTaskReferences(
  workspaceId: string,
  input: TaskInput,
): Promise<string | undefined> {
  if (input.assigneeId) {
    const assignee = await db.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: input.assigneeId },
      },
      select: { userId: true },
    });
    if (!assignee) {
      return "The assignee must be a member of this workspace.";
    }
  }
  if (input.labelIds.length > 0) {
    const labels = await db.label.findMany({
      where: { id: { in: input.labelIds }, workspaceId },
      select: { id: true },
    });
    if (labels.length !== input.labelIds.length) {
      return "One of those labels does not belong to this workspace.";
    }
  }
  return undefined;
}

async function endOfColumnPosition(
  projectId: string,
  status: TaskStatus,
  excludeTaskId?: string,
): Promise<number> {
  const last = await db.task.aggregate({
    where: {
      projectId,
      status,
      ...(excludeTaskId ? { id: { not: excludeTaskId } } : {}),
    },
    _max: { position: true },
  });
  return nextPosition(last._max.position);
}

export async function createTaskAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const access = await getProjectAccess(user.id, projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  const parsed = readTaskInput(formData);
  if ("error" in parsed) return parsed;
  const { input } = parsed;

  const referenceError = await validateTaskReferences(
    access.project.workspaceId,
    input,
  );
  if (referenceError) {
    return {
      error: referenceError,
      values: { title: input.title, description: input.description },
    };
  }

  const position = await endOfColumnPosition(projectId, input.status);
  await db.task.create({
    data: {
      projectId,
      title: input.title,
      description: input.description || null,
      status: input.status,
      priority: input.priority,
      assigneeId: input.assigneeId,
      createdById: user.id,
      dueDate: input.dueDate,
      position,
      completedAt: nextCompletedAt("TODO", input.status, null),
      labels: {
        create: input.labelIds.map((labelId) => ({ labelId })),
      },
    },
  });
  await recordActivity(db, {
    workspaceId: access.project.workspaceId,
    actorId: user.id,
    projectId,
    kind: input.status === "DONE" ? "TASK_COMPLETED" : "TASK_CREATED",
    title:
      input.status === "DONE"
        ? `Task completed: ${input.title}`
        : `Task created: ${input.title}`,
    detail: access.project.name,
  });
  refreshProjectPages(projectId);
  return { message: "Task added.", values: { title: "", description: "" } };
}

export async function updateTaskAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const taskId = String(formData.get("taskId") ?? "");
  const task = await db.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      projectId: true,
      title: true,
      status: true,
      position: true,
      completedAt: true,
    },
  });
  if (!task) return { error: NOT_ACCESSIBLE, values: {} };
  const access = await getProjectAccess(user.id, task.projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  const parsed = readTaskInput(formData);
  if ("error" in parsed) return parsed;
  const { input } = parsed;

  const referenceError = await validateTaskReferences(
    access.project.workspaceId,
    input,
  );
  if (referenceError) {
    return {
      error: referenceError,
      values: { title: input.title, description: input.description },
    };
  }

  // Moving to another column puts the card at the end of that column;
  // editing in place keeps its Kanban position.
  const position =
    input.status === task.status
      ? task.position
      : await endOfColumnPosition(task.projectId, input.status, task.id);

  await db.$transaction([
    db.task.update({
      where: { id: task.id },
      data: {
        title: input.title,
        description: input.description || null,
        status: input.status,
        priority: input.priority,
        assigneeId: input.assigneeId,
        dueDate: input.dueDate,
        position,
        completedAt: nextCompletedAt(
          task.status,
          input.status,
          task.completedAt,
        ),
      },
    }),
    db.taskLabel.deleteMany({ where: { taskId: task.id } }),
    db.taskLabel.createMany({
      data: input.labelIds.map((labelId) => ({ taskId: task.id, labelId })),
    }),
  ]);
  if (input.status !== task.status) {
    await recordActivity(db, {
      workspaceId: access.project.workspaceId,
      actorId: user.id,
      projectId: task.projectId,
      kind:
        input.status === "DONE"
          ? "TASK_COMPLETED"
          : task.status === "DONE"
            ? "TASK_REOPENED"
            : "TASK_MOVED",
      title:
        input.status === "DONE"
          ? `Task completed: ${input.title}`
          : task.status === "DONE"
            ? `Task reopened: ${input.title}`
            : `Task moved: ${input.title}`,
      detail: access.project.name,
    });
  }
  refreshProjectPages(task.projectId);
  return {
    message: "Task saved.",
    values: { title: input.title, description: input.description },
  };
}

/** Quick Mark done / Reopen from the task list. */
export async function setTaskStatusAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const taskId = String(formData.get("taskId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!isTaskStatus(status)) {
    return { error: "Please choose a valid task status.", values: {} };
  }
  const task = await db.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      projectId: true,
      title: true,
      status: true,
      completedAt: true,
    },
  });
  if (!task) return { error: NOT_ACCESSIBLE, values: {} };
  const access = await getProjectAccess(user.id, task.projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  const position =
    status === task.status
      ? undefined
      : await endOfColumnPosition(task.projectId, status, task.id);
  await db.task.update({
    where: { id: task.id },
    data: {
      status,
      ...(position !== undefined ? { position } : {}),
      completedAt: nextCompletedAt(task.status, status, task.completedAt),
    },
  });
  if (status !== task.status) {
    await recordActivity(db, {
      workspaceId: access.project.workspaceId,
      actorId: user.id,
      projectId: task.projectId,
      kind: status === "DONE" ? "TASK_COMPLETED" : "TASK_REOPENED",
      title:
        status === "DONE"
          ? `Task completed: ${task.title}`
          : `Task reopened: ${task.title}`,
      detail: access.project.name,
    });
  }
  refreshProjectPages(task.projectId);
  return {
    message: status === "DONE" ? "Task marked done." : "Task reopened.",
    values: {},
  };
}

export async function deleteTaskAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const taskId = String(formData.get("taskId") ?? "");
  const task = await db.task.findUnique({
    where: { id: taskId },
    select: { id: true, projectId: true, title: true },
  });
  if (!task) return { error: NOT_ACCESSIBLE, values: {} };
  const access = await getProjectAccess(user.id, task.projectId);
  if (!access) return { error: NOT_ACCESSIBLE, values: {} };

  await db.task.delete({ where: { id: task.id } });
  await recordActivity(db, {
    workspaceId: access.project.workspaceId,
    actorId: user.id,
    projectId: task.projectId,
    kind: "TASK_DELETED",
    title: `Task deleted: ${task.title}`,
    detail: access.project.name,
  });
  refreshProjectPages(task.projectId);
  return { message: "Task deleted.", values: {} };
}

// ---------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------

export async function createLabelAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const workspaceId = String(formData.get("workspaceId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const name = String(formData.get("name") ?? "");
  const color = String(formData.get("color") ?? "");
  const values = { name };

  const membership = await getMembership(user.id, workspaceId);
  if (!membership) {
    return { error: "You do not have access to that workspace.", values };
  }
  const nameError = validateLabelName(name);
  if (nameError) return { error: nameError, values };
  if (!isLabelColor(color)) {
    return { error: "Please choose a label color.", values };
  }

  try {
    await db.label.create({
      data: { workspaceId, name: name.trim(), color },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        error: "A label with that name already exists in this workspace.",
        values,
      };
    }
    throw error;
  }
  refreshProjectPages(projectId || undefined);
  return { message: "Label created.", values: { name: "" } };
}

export async function deleteLabelAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser();
  const labelId = String(formData.get("labelId") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const label = await db.label.findUnique({
    where: { id: labelId },
    select: { id: true, workspaceId: true, name: true },
  });
  if (!label) return { error: "That label no longer exists.", values: {} };
  const membership = await getMembership(user.id, label.workspaceId);
  if (!membership) {
    return { error: "You do not have access to that workspace.", values: {} };
  }

  // Cascades remove the label from every task it was attached to.
  await db.label.delete({ where: { id: label.id } });
  refreshProjectPages(projectId || undefined);
  return { message: `Label “${label.name}” deleted.`, values: {} };
}
