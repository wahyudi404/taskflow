"use client";

import { useActionState, useState } from "react";
import {
  loginAction,
  registerAction,
  type AuthFormState,
} from "@/lib/auth-actions";

const initialState: AuthFormState = { errors: {}, values: {} };

const inputClassName =
  "w-full rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-950 transition outline-none placeholder:text-zinc-500 focus:border-accent focus:ring-2 focus:ring-accent/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600";

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-red-600 dark:text-red-400">
      {error}
    </p>
  );
}

function TextField({
  label,
  name,
  type,
  autoComplete,
  placeholder,
  defaultValue,
  error,
}: {
  label: string;
  name: string;
  type: string;
  autoComplete: string;
  placeholder: string;
  defaultValue?: string;
  error?: string;
}) {
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputClassName}
      />
      <FieldError id={errorId} error={error} />
    </div>
  );
}

function PasswordField({
  label,
  name,
  autoComplete,
  placeholder,
  error,
  hint,
}: {
  label: string;
  name: string;
  autoComplete: string;
  placeholder: string;
  error?: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClassName} pr-20`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute top-1/2 right-2 -translate-y-1/2 inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {hint && !error ? (
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{hint}</p>
      ) : null}
      <FieldError id={errorId} error={error} />
    </div>
  );
}

function FormMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300"
    >
      {message}
    </p>
  );
}

function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-zinc-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  return (
    <form action={formAction} noValidate className="space-y-5">
      <FormMessage message={state.message} />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={state.values.email}
        error={state.errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Your password"
        error={state.errors.password}
      />
      <SubmitButton pending={pending}>Log in</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  return (
    <form action={formAction} noValidate className="space-y-5">
      <FormMessage message={state.message} />
      <TextField
        label="Name"
        name="name"
        type="text"
        autoComplete="name"
        placeholder="Your name"
        defaultValue={state.values.name}
        error={state.errors.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={state.values.email}
        error={state.errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="Choose a password"
        hint="At least 8 characters."
        error={state.errors.password}
      />
      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Repeat your password"
        error={state.errors.confirmPassword}
      />
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}
