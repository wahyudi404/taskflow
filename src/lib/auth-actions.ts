"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  hashPassword,
  hashSessionToken,
  isValidEmail,
  normalizeEmail,
  validateLoginInput,
  validateRegisterInput,
  verifyPassword,
  type FieldErrors,
} from "@/lib/auth";
import {
  createRateLimiter,
  formatRetryAfter,
  type RateLimiter,
} from "@/lib/rate-limit";
import {
  createSession,
  destroySession,
  getCurrentUser,
  SESSION_COOKIE,
} from "@/lib/session";

export type AuthFormState = {
  errors: FieldErrors;
  message?: string;
  values: { name?: string; email?: string };
};

const initialValues = { name: "", email: "" };

// In-memory, per-instance limits (see src/lib/rate-limit.ts): failed
// logins and registration attempts are capped per IP + email.
const AUTH_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };
const globalForLimiters = globalThis as typeof globalThis & {
  taskflowLoginLimiter?: RateLimiter;
  taskflowRegisterLimiter?: RateLimiter;
};
const loginLimiter =
  globalForLimiters.taskflowLoginLimiter ?? createRateLimiter(AUTH_LIMIT);
globalForLimiters.taskflowLoginLimiter = loginLimiter;
const registerLimiter =
  globalForLimiters.taskflowRegisterLimiter ?? createRateLimiter(AUTH_LIMIT);
globalForLimiters.taskflowRegisterLimiter = registerLimiter;

async function authRateKey(email: string): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown";
  return `${ip}|${normalizeEmail(email)}`;
}

function rateLimitMessage(retryAfterSeconds: number): string {
  return `Too many attempts. Please wait ${formatRetryAfter(retryAfterSeconds)} and try again.`;
}

// Verified against when the email does not exist, so login timing does
// not reveal whether an account is registered. Generated once per process.
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("taskflow-dummy-password-for-timing");
  return dummyHash;
}

export async function registerAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const values = { name, email };

  const errors = validateRegisterInput({ name, email, password, confirmPassword });
  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  const normalizedEmail = normalizeEmail(email);

  const rateKey = await authRateKey(email);
  const attempt = registerLimiter.hit(rateKey);
  if (!attempt.allowed) {
    return { errors: {}, message: rateLimitMessage(attempt.retryAfterSeconds), values };
  }

  const passwordHash = await hashPassword(password);

  let userId: string;
  try {
    const user = await db.user.create({
      data: { name: name.trim(), email: normalizedEmail, passwordHash },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    // Unique email: either a plain duplicate or a registration race.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        errors: { email: "An account with this email already exists. Try logging in instead." },
        values,
      };
    }
    throw error;
  }

  await createSession(userId);
  redirect("/dashboard");
}

export async function loginAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const values = { ...initialValues, email };

  const errors = validateLoginInput({ email, password });
  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  const rateKey = await authRateKey(email);
  const gate = loginLimiter.check(rateKey);
  if (!gate.allowed) {
    return {
      errors: {},
      message: rateLimitMessage(gate.retryAfterSeconds),
      values,
    };
  }

  const user = await db.user.findUnique({
    where: { email: normalizeEmail(email) },
    select: { id: true, passwordHash: true },
  });

  const passwordOk = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  if (!user || !passwordOk) {
    loginLimiter.hit(rateKey);
    return {
      errors: {},
      message: "Email or password is incorrect.",
      values,
    };
  }

  loginLimiter.reset(rateKey);
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export type AccountFormState = {
  error?: string;
  message?: string;
  values: { email?: string };
};

/** Delete every session of the user except the one making the request. */
async function revokeOtherSessions(userId: string): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  await db.session.deleteMany({
    where: {
      userId,
      ...(token ? { tokenHash: { not: hashSessionToken(token) } } : {}),
    },
  });
}

export async function changeEmailAction(
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const email = String(formData.get("email") ?? "");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const values = { email };

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    return { error: "Please enter a valid email address.", values };
  }
  if (normalizedEmail === user.email) {
    return { error: "That is already your email address.", values };
  }

  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!account || !(await verifyPassword(currentPassword, account.passwordHash))) {
    return { error: "Your current password is incorrect.", values };
  }

  try {
    await db.user.update({
      where: { id: user.id },
      data: { email: normalizedEmail },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "An account with this email already exists.", values };
    }
    throw error;
  }

  await revokeOtherSessions(user.id);
  return {
    message: "Email updated. Other devices have been signed out.",
    values: { email: normalizedEmail },
  };
}

export async function changePasswordAction(
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters.", values: {} };
  }
  if (newPassword.length > 128) {
    return { error: "New password must be 128 characters or fewer.", values: {} };
  }
  if (confirmPassword !== newPassword) {
    return { error: "New passwords do not match.", values: {} };
  }

  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!account || !(await verifyPassword(currentPassword, account.passwordHash))) {
    return { error: "Your current password is incorrect.", values: {} };
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await revokeOtherSessions(user.id);
  return {
    message: "Password updated. Other devices have been signed out.",
    values: {},
  };
}
