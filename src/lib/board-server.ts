import {
  insertionPosition,
  renumberedPositions,
  type MoveTarget,
} from "@/lib/board";
import { db } from "@/lib/db";
import { recordActivity } from "@/lib/notification-server";
import { getProjectAccess } from "@/lib/project-server";
import { isTaskStatus, nextCompletedAt } from "@/lib/projects";

// Server-side Kanban move. The permission gate is the same as every
// project/task action: the signed-in user must be a member of the
// workspace that owns the task's project. A task from another
// workspace, a task whose project does not match the one claimed, or
// neighbours outside the target column are all rejected before any
// write happens.

export type MoveTaskInput = {
  taskId: string;
  projectId: string;
  status: string;
  beforeTaskId: string | null;
  afterTaskId: string | null;
};

export type MoveTaskResult =
  | {
      ok: true;
      task: {
        id: string;
        status: MoveTarget["status"];
        position: number;
        completedAt: string | null;
      };
      /** Fresh positions for the whole column when it was renumbered. */
      columnPositions?: { id: string; position: number }[];
    }
  | { ok: false; error: string };

const NOT_ACCESSIBLE = "That task is not available in your workspaces.";

export async function moveTask(
  userId: string,
  input: MoveTaskInput,
): Promise<MoveTaskResult> {
  if (!isTaskStatus(input.status)) {
    return { ok: false, error: "Please choose a valid task status." };
  }
  const target: MoveTarget = {
    status: input.status,
    beforeTaskId: input.beforeTaskId || null,
    afterTaskId: input.afterTaskId || null,
  };
  if (
    target.beforeTaskId === input.taskId ||
    target.afterTaskId === input.taskId
  ) {
    return { ok: false, error: "A task cannot be dropped next to itself." };
  }

  const task = await db.task.findUnique({
    where: { id: input.taskId },
    select: {
      id: true,
      projectId: true,
      title: true,
      status: true,
      completedAt: true,
    },
  });
  // The claimed project must be the task's real project: a task can
  // never be moved "through" a project from another workspace.
  if (!task || task.projectId !== input.projectId) {
    return { ok: false, error: NOT_ACCESSIBLE };
  }
  const access = await getProjectAccess(userId, task.projectId);
  if (!access) return { ok: false, error: NOT_ACCESSIBLE };

  return db.$transaction(async (tx) => {
    const column = await tx.task.findMany({
      where: {
        projectId: task.projectId,
        status: target.status,
        id: { not: task.id },
      },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    const before = target.beforeTaskId
      ? column.find((entry) => entry.id === target.beforeTaskId)
      : undefined;
    const after = target.afterTaskId
      ? column.find((entry) => entry.id === target.afterTaskId)
      : undefined;
    if (target.beforeTaskId && !before) {
      return {
        ok: false as const,
        error: "The board changed underneath you. Please reload and try again.",
      };
    }
    if (target.afterTaskId && !after) {
      return {
        ok: false as const,
        error: "The board changed underneath you. Please reload and try again.",
      };
    }
    // Equal neighbour positions are not stale — they are the tight-gap
    // case insertionPosition refuses, which renumbers below. Only a
    // genuinely reversed pair means the board moved underneath.
    if (before && after && before.position > after.position) {
      return {
        ok: false as const,
        error: "The board changed underneath you. Please reload and try again.",
      };
    }

    const completedAt = nextCompletedAt(
      task.status,
      target.status,
      task.completedAt,
    );
    const position = insertionPosition(
      before?.position ?? null,
      after?.position ?? null,
    );

    const recordMove = async () => {
      if (target.status === task.status) return;
      await recordActivity(tx, {
        workspaceId: access.project.workspaceId,
        actorId: userId,
        projectId: task.projectId,
        kind:
          target.status === "DONE"
            ? "TASK_COMPLETED"
            : task.status === "DONE"
              ? "TASK_REOPENED"
              : "TASK_MOVED",
        title:
          target.status === "DONE"
            ? `Task completed: ${task.title}`
            : task.status === "DONE"
              ? `Task reopened: ${task.title}`
              : `Task moved: ${task.title}`,
        detail: access.project.name,
      });
    };

    if (position !== null) {
      const updated = await tx.task.update({
        where: { id: task.id },
        data: { status: target.status, position, completedAt },
        select: { id: true, status: true, position: true, completedAt: true },
      });
      await recordMove();
      return {
        ok: true as const,
        task: {
          id: updated.id,
          status: updated.status,
          position: updated.position,
          completedAt: updated.completedAt?.toISOString() ?? null,
        },
      };
    }

    // Neighbours too close to split: renumber the whole target column
    // with the moved card inserted at its target index.
    const insertIndex = before
      ? column.findIndex((entry) => entry.id === before.id) + 1
      : after
        ? column.findIndex((entry) => entry.id === after.id)
        : column.length;
    const orderedIds = [
      ...column.slice(0, insertIndex).map((entry) => entry.id),
      task.id,
      ...column.slice(insertIndex).map((entry) => entry.id),
    ];
    const positions = renumberedPositions(orderedIds.length);
    for (const [index, id] of orderedIds.entries()) {
      await tx.task.update({
        where: { id },
        data:
          id === task.id
            ? {
                status: target.status,
                position: positions[index],
                completedAt,
              }
            : { position: positions[index] },
      });
    }
    await recordMove();
    return {
      ok: true as const,
      task: {
        id: task.id,
        status: target.status,
        position: positions[insertIndex],
        completedAt: completedAt?.toISOString() ?? null,
      },
      columnPositions: orderedIds.map((id, index) => ({
        id,
        position: positions[index],
      })),
    };
  });
}
