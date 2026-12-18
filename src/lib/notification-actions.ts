"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getMembership } from "@/lib/workspace-server";

/**
 * Mark this workspace's notifications as read for the signed-in user.
 * Called when the bell panel opens; the red dot is driven by the
 * stored marker, so it stays gone across pages and devices.
 */
export async function markNotificationsReadAction(
  workspaceId: string,
): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const membership = await getMembership(user.id, workspaceId);
  if (!membership) return { ok: false };

  const now = new Date();
  await db.notificationState.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
    create: { userId: user.id, workspaceId, lastReadAt: now },
    update: { lastReadAt: now },
  });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
