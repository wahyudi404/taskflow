"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  hashPassword,
  normalizeEmail,
  validateLoginInput,
  validateRegisterInput,
  verifyPassword,
  type FieldErrors,
} from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";

export type AuthFormState = {
  errors: FieldErrors;
  message?: string;
  values: { name?: string; email?: string };
};

const initialValues = { name: "", email: "" };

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

  const user = await db.user.findUnique({
    where: { email: normalizeEmail(email) },
    select: { id: true, passwordHash: true },
  });

  const passwordOk = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  if (!user || !passwordOk) {
    return {
      errors: {},
      message: "Email or password is incorrect.",
      values,
    };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
