"use client";

import { useActionState, useId } from "react";
import {
  archiveProjectAction,
  createLabelAction,
  createProjectAction,
  createTaskAction,
  deleteLabelAction,
  deleteProjectAction,
  deleteTaskAction,
  restoreProjectAction,
  setTaskStatusAction,
  updateProjectAction,
  updateTaskAction,
  type ProjectFormState,
} from "@/lib/project-actions";
import {
  LABEL_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskPriorityLabel,
  taskStatusLabel,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/projects";
import {
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/workspace-forms";

const initialState: ProjectFormState = { values: {} };

const dangerButtonClassName =
  "rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:border-red-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-400";

function Feedback({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  if (error) {
    return (
      <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p role="status" className="text-sm font-medium text-accent dark:text-blue-400">
        {message}
      </p>
    );
  }
  return null;
}

export function CreateProjectForm({ workspaceId }: { workspaceId: string }) {
  const [state, action, pending] = useActionState(
    createProjectAction,
    initialState,
  );
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <div>
        <label htmlFor={`project-name-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Project name
        </label>
        <input
          id={`project-name-${uid}`}
          name="name"
          type="text"
          maxLength={100}
          placeholder="e.g. Website redesign"
          defaultValue={state.values.name ?? ""}
          className={inputClassName}
        />
      </div>
      <div>
        <label htmlFor={`project-description-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Description <span className="font-medium text-zinc-600 dark:text-zinc-400">(optional)</span>
        </label>
        <textarea
          id={`project-description-${uid}`}
          name="description"
          rows={2}
          maxLength={1000}
          placeholder="What is this project for?"
          defaultValue={state.values.description ?? ""}
          className={inputClassName}
        />
      </div>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Creating…" : "Create project"}
      </button>
    </form>
  );
}

export function EditProjectForm({
  projectId,
  currentName,
  currentDescription,
}: {
  projectId: string;
  currentName: string;
  currentDescription: string | null;
}) {
  const [state, action, pending] = useActionState(
    updateProjectAction,
    initialState,
  );
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <div>
        <label htmlFor={`edit-project-name-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Project name
        </label>
        <input
          id={`edit-project-name-${uid}`}
          name="name"
          type="text"
          maxLength={100}
          defaultValue={state.values.name ?? currentName}
          className={inputClassName}
        />
      </div>
      <div>
        <label htmlFor={`edit-project-description-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Description <span className="font-medium text-zinc-600 dark:text-zinc-400">(optional)</span>
        </label>
        <textarea
          id={`edit-project-description-${uid}`}
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={state.values.description ?? currentDescription ?? ""}
          className={inputClassName}
        />
      </div>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Saving…" : "Save project"}
      </button>
    </form>
  );
}

const roundIconButtonClassName =
  "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500";

const archiveIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13h4" /></svg>
);

export function ArchiveProjectForm({
  projectId,
  iconOnly = false,
}: {
  projectId: string;
  iconOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(
    archiveProjectAction,
    initialState,
  );
  return (
    <form action={action} className={iconOnly ? "" : "space-y-2"}>
      <input type="hidden" name="projectId" value={projectId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={iconOnly ? "Archive project" : undefined}
        title={iconOnly ? "Archive project" : undefined}
        className={iconOnly ? roundIconButtonClassName : secondaryButtonClassName}
      >
        {iconOnly ? archiveIcon : pending ? "Archiving…" : "Archive project"}
      </button>
      {iconOnly ? null : <Feedback error={state.error} message={state.message} />}
    </form>
  );
}

export function RestoreProjectForm({
  projectId,
  iconOnly = false,
}: {
  projectId: string;
  iconOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(
    restoreProjectAction,
    initialState,
  );
  return (
    <form action={action} className={iconOnly ? "" : "space-y-2"}>
      <input type="hidden" name="projectId" value={projectId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={iconOnly ? "Restore project" : undefined}
        title={iconOnly ? "Restore project" : undefined}
        className={iconOnly ? roundIconButtonClassName : secondaryButtonClassName}
      >
        {iconOnly ? archiveIcon : pending ? "Restoring…" : "Restore"}
      </button>
      {iconOnly ? null : <Feedback error={state.error} message={state.message} />}
    </form>
  );
}

export function DeleteProjectForm({
  projectId,
  projectName,
  iconOnly = false,
}: {
  projectId: string;
  projectName: string;
  iconOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(
    deleteProjectAction,
    initialState,
  );
  return (
    <form
      action={action}
      className={iconOnly ? "" : "space-y-2"}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Delete project “${projectName}” and all its tasks? This cannot be undone.`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={iconOnly ? `Delete project ${projectName}` : undefined}
        title={iconOnly ? "Delete project" : undefined}
        className={
          iconOnly
            ? `${roundIconButtonClassName} text-red-600 dark:text-red-400`
            : dangerButtonClassName
        }
      >
        {iconOnly ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M6.5 7l1 13h9l1-13M10 11v6M14 11v6" /></svg>
        ) : pending ? (
          "Deleting…"
        ) : (
          "Delete project"
        )}
      </button>
      {iconOnly ? null : <Feedback error={state.error} message={state.message} />}
    </form>
  );
}

export type MemberOption = { userId: string; name: string };
export type LabelOption = { id: string; name: string; color: string };

export type TaskFormDefaults = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  dueDate: string;
  labelIds: string[];
};

const emptyTaskDefaults: TaskFormDefaults = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  assigneeId: "",
  dueDate: "",
  labelIds: [],
};

export function TaskForm({
  projectId,
  taskId,
  members,
  labels,
  defaults = emptyTaskDefaults,
}: {
  projectId: string;
  /** Present when editing an existing task. */
  taskId?: string;
  members: MemberOption[];
  labels: LabelOption[];
  defaults?: TaskFormDefaults;
}) {
  const [state, action, pending] = useActionState(
    taskId ? updateTaskAction : createTaskAction,
    initialState,
  );
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const editing = Boolean(taskId);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      {taskId ? <input type="hidden" name="taskId" value={taskId} /> : null}
      <div>
        <label htmlFor={`task-title-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Task title
        </label>
        <input
          id={`task-title-${uid}`}
          name="title"
          type="text"
          maxLength={200}
          placeholder="e.g. Draft the launch announcement"
          defaultValue={state.values.title ?? defaults.title}
          className={inputClassName}
        />
      </div>
      <div>
        <label htmlFor={`task-description-${uid}`} className="mb-1.5 block text-sm font-semibold">
          Description <span className="font-medium text-zinc-600 dark:text-zinc-400">(optional)</span>
        </label>
        <textarea
          id={`task-description-${uid}`}
          name="description"
          rows={2}
          maxLength={5000}
          defaultValue={state.values.description ?? defaults.description}
          className={inputClassName}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`task-status-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Status
          </label>
          <select
            id={`task-status-${uid}`}
            name="status"
            defaultValue={defaults.status}
            className={inputClassName}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {taskStatusLabel(status)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`task-priority-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Priority
          </label>
          <select
            id={`task-priority-${uid}`}
            name="priority"
            defaultValue={defaults.priority}
            className={inputClassName}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {taskPriorityLabel(priority)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`task-assignee-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Assignee
          </label>
          <select
            id={`task-assignee-${uid}`}
            name="assigneeId"
            defaultValue={defaults.assigneeId}
            className={inputClassName}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`task-due-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Due date <span className="font-medium text-zinc-600 dark:text-zinc-400">(optional)</span>
          </label>
          <input
            id={`task-due-${uid}`}
            name="dueDate"
            type="date"
            defaultValue={defaults.dueDate}
            className={inputClassName}
          />
        </div>
      </div>
      {labels.length > 0 ? (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Labels</legend>
          <div className="flex flex-wrap gap-2">
            {labels.map((label) => (
              <label
                key={label.id}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-700"
              >
                <input
                  type="checkbox"
                  name="labelIds"
                  value={label.id}
                  defaultChecked={defaults.labelIds.includes(label.id)}
                  className="h-4 w-4 accent-[#2563eb]"
                />
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: label.color }}
                  aria-hidden="true"
                />
                {label.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending
          ? editing
            ? "Saving…"
            : "Adding…"
          : editing
            ? "Save task"
            : "Add task"}
      </button>
    </form>
  );
}

export function SetTaskStatusForm({
  taskId,
  nextStatus,
  label,
}: {
  taskId: string;
  nextStatus: TaskStatus;
  label: string;
}) {
  const [state, action, pending] = useActionState(
    setTaskStatusAction,
    initialState,
  );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="status" value={nextStatus} />
      <button type="submit" disabled={pending} className={secondaryButtonClassName}>
        {pending ? "Saving…" : label}
      </button>
      <Feedback error={state.error} message={state.message} />
    </form>
  );
}

export function DeleteTaskForm({
  taskId,
  taskTitle,
}: {
  taskId: string;
  taskTitle: string;
}) {
  const [state, action, pending] = useActionState(
    deleteTaskAction,
    initialState,
  );
  return (
    <form
      action={action}
      className="space-y-2"
      onSubmit={(event) => {
        if (!window.confirm(`Delete task “${taskTitle}”? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="taskId" value={taskId} />
      <button type="submit" disabled={pending} className={dangerButtonClassName}>
        {pending ? "Deleting…" : "Delete task"}
      </button>
      <Feedback error={state.error} message={state.message} />
    </form>
  );
}

export function CreateLabelForm({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) {
  const [state, action, pending] = useActionState(
    createLabelAction,
    initialState,
  );
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <input type="hidden" name="projectId" value={projectId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor={`label-name-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Label name
          </label>
          <input
            id={`label-name-${uid}`}
            name="name"
            type="text"
            maxLength={40}
            placeholder="e.g. Bug"
            defaultValue={state.values.name ?? ""}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor={`label-color-${uid}`} className="mb-1.5 block text-sm font-semibold">
            Color
          </label>
          <select
            id={`label-color-${uid}`}
            name="color"
            defaultValue={LABEL_COLORS[0].value}
            className={inputClassName}
          >
            {LABEL_COLORS.map((color) => (
              <option key={color.value} value={color.value}>
                {color.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Feedback error={state.error} message={state.message} />
      <button type="submit" disabled={pending} className={primaryButtonClassName}>
        {pending ? "Creating…" : "Create label"}
      </button>
    </form>
  );
}

export function DeleteLabelForm({
  labelId,
  labelName,
  projectId,
}: {
  labelId: string;
  labelName: string;
  projectId: string;
}) {
  const [state, action, pending] = useActionState(
    deleteLabelAction,
    initialState,
  );
  return (
    <form
      action={action}
      className="space-y-2"
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Delete label “${labelName}”? It will be removed from every task.`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="labelId" value={labelId} />
      <input type="hidden" name="projectId" value={projectId} />
      <button type="submit" disabled={pending} className={dangerButtonClassName}>
        {pending ? "Deleting…" : "Delete"}
      </button>
      <Feedback error={state.error} message={state.message} />
    </form>
  );
}
