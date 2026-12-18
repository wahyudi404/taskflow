"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { markNotificationsReadAction } from "@/lib/notification-actions";
import {
  isUnread,
  notificationHref,
  relativeTime,
} from "@/lib/notifications";
import { switchWorkspaceAction } from "@/lib/workspace-actions";

export type NotificationItem = {
  id: string;
  kind: string;
  title: string;
  detail: string | null;
  actorName: string | null;
  projectId: string | null;
  createdAt: string;
};

/**
 * Workspace picker that switches as soon as a workspace is chosen —
 * no separate Switch button, like the original TaskFlow App header.
 */
export function WorkspaceSelect({
  workspaces,
  activeId,
  className,
  showRole = false,
}: {
  workspaces: { id: string; name: string; roleLabel: string }[];
  activeId: string;
  className: string;
  showRole?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={switchWorkspaceAction} className="min-w-0 flex-1">
      <select
        aria-label="Active workspace"
        name="workspaceId"
        defaultValue={activeId}
        onChange={() => formRef.current?.requestSubmit()}
        className={className}
      >
        {workspaces.map((workspace) => (
          <option key={workspace.id} value={workspace.id}>
            {showRole
              ? `${workspace.name} · ${workspace.roleLabel}`
              : workspace.name}
          </option>
        ))}
      </select>
    </form>
  );
}

/** A select inside a GET form that submits itself when changed. */
export function AutoSubmitSelect({
  id,
  name,
  defaultValue,
  className,
  children,
  ariaLabel,
}: {
  id?: string;
  name: string;
  defaultValue: string;
  className: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  return (
    <select
      ref={ref}
      id={id}
      name={name}
      defaultValue={defaultValue}
      aria-label={ariaLabel}
      onChange={() => ref.current?.form?.requestSubmit()}
      className={className}
    >
      {children}
    </select>
  );
}

/**
 * Round button that opens its form in a panel instead of the form
 * sitting open on the page (New Project, New Workspace, Edit).
 */
export function ModalButton({
  label,
  title,
  buttonClassName,
  ariaLabel,
  children,
}: {
  label: ReactNode;
  title: string;
  buttonClassName: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={buttonClassName}
      >
        {label}
      </button>
      {
        <div
          className={`fixed inset-0 z-50 items-end justify-center bg-zinc-950/50 p-4 sm:items-center ${
            open ? "flex" : "hidden"
          }`}
          aria-hidden={!open}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[32px] bg-white p-6 shadow-xl sm:p-7 dark:bg-zinc-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-lg font-bold transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              >
                ×
              </button>
            </div>
            {children}
          </div>
        </div>
      }
    </>
  );
}

const bellIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 0 0 3.4 0" />
  </svg>
);

/**
 * Bell with the real workspace activity feed. The red dot shows while
 * events are newer than the user's stored read marker; opening the
 * panel marks them read on the server, so the dot stays gone.
 */
export function NotificationBell({
  workspaceId,
  items,
  lastReadAt,
  unread,
}: {
  workspaceId: string;
  items: NotificationItem[];
  lastReadAt: string | null;
  unread: number;
}) {
  const [open, setOpen] = useState(false);
  const [dotGone, setDotGone] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const marker = lastReadAt ? new Date(lastReadAt) : null;
  const showDot = unread > 0 && !dotGone;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0 && !dotGone) {
      setDotGone(true);
      startTransition(async () => {
        await markNotificationsReadAction(workspaceId);
        router.refresh();
      });
    }
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={toggle}
        aria-label={
          showDot
            ? `Notifications, ${unread} unread`
            : "Notifications"
        }
        aria-haspopup="true"
        aria-expanded={open}
        className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm transition hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >
        {bellIcon}
        {showDot ? (
          <span
            data-testid="notification-dot"
            className="absolute top-2.5 right-3 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-900"
            aria-hidden="true"
          />
        ) : null}
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Notifications"
          className="absolute left-0 z-50 mt-3 w-[min(22rem,calc(100vw-2.5rem))] rounded-[28px] border border-zinc-200 bg-white p-3 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        >
          <p className="px-3 pt-2 pb-1 text-sm font-extrabold tracking-tight">
            Notifications
          </p>
          {items.length === 0 ? (
            <p className="px-3 py-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              No activity yet. Creating projects and tasks, moving cards,
              and members joining will show up here.
            </p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto">
              {items.map((item) => {
                const at = new Date(item.createdAt);
                const fresh = isUnread({ createdAt: at }, marker) && !dotGone;
                return (
                  <li key={item.id}>
                    <Link
                      href={notificationHref(item)}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 rounded-3xl px-3 py-3 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          fresh ? "bg-red-500" : "bg-zinc-300 dark:bg-zinc-700"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold break-words">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-zinc-600 dark:text-zinc-400">
                          {[item.detail, item.actorName, relativeTime(at)]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
