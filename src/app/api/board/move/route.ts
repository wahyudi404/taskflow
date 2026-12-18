import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { moveTask } from "@/lib/board-server";
import { getCurrentUser } from "@/lib/session";

// POST /api/board/move — persist a Kanban drag-and-drop (or the
// move buttons on touch screens). The board UI updates optimistically
// and rolls back when this returns an error, so every rejection here
// is a JSON { error } with a message safe to show the user.

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(request: Request) {
  // Same-site check on top of the SameSite=lax session cookie: a
  // cross-site form post must never move someone's cards.
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      return badRequest("Invalid request origin.");
    }
    if (originHost !== request.headers.get("host")) {
      return NextResponse.json(
        { error: "Cross-site requests are not allowed." },
        { status: 403 },
      );
    }
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please log in to move tasks." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Expected a JSON body.");
  }
  if (typeof body !== "object" || body === null) {
    return badRequest("Expected a JSON body.");
  }
  const { taskId, projectId, status, beforeTaskId, afterTaskId } =
    body as Record<string, unknown>;
  if (typeof taskId !== "string" || !taskId) {
    return badRequest("Missing taskId.");
  }
  if (typeof projectId !== "string" || !projectId) {
    return badRequest("Missing projectId.");
  }
  if (typeof status !== "string" || !status) {
    return badRequest("Missing status.");
  }
  if (
    (beforeTaskId !== null &&
      beforeTaskId !== undefined &&
      typeof beforeTaskId !== "string") ||
    (afterTaskId !== null &&
      afterTaskId !== undefined &&
      typeof afterTaskId !== "string")
  ) {
    return badRequest("Invalid neighbour task IDs.");
  }

  const result = await moveTask(user.id, {
    taskId,
    projectId,
    status,
    beforeTaskId: (beforeTaskId as string | null | undefined) ?? null,
    afterTaskId: (afterTaskId as string | null | undefined) ?? null,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/board");
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  return NextResponse.json(result);
}
