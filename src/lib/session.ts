import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { generateSessionToken, hashSessionToken } from "@/lib/auth";

// Server-side sessions: the cookie carries a random token, the database
// only ever stores its SHA-256 hash (sessions.token_hash).

export const SESSION_COOKIE = "taskflow_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

/** Create a session row and set the cookie. Call from a server action. */
export async function createSession(userId: string): Promise<void> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  await db.session.create({
    data: { tokenHash: hashSessionToken(token), userId, expiresAt },
  });
  // Opportunistic cleanup so expired rows do not pile up forever.
  await db.session.deleteMany({
    where: { userId, expiresAt: { lt: new Date() } },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, cookieOptions());
}

/** Delete the current session row and clear the cookie. */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({
      where: { tokenHash: hashSessionToken(token) },
    });
  }
  cookieStore.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

/**
 * The signed-in user, or null. Without a cookie this never touches the
 * database. An expired session is deleted and treated as signed out.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {
      // Already gone (concurrent cleanup); still signed out either way.
    });
    return null;
  }

  return session.user;
}
