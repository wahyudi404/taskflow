-- Activity feed + per-user notification read markers.
CREATE TYPE "ActivityKind" AS ENUM (
    'WORKSPACE_CREATED', 'MEMBER_JOINED', 'MEMBER_ROLE_CHANGED',
    'MEMBER_REMOVED', 'MEMBER_LEFT', 'PROJECT_CREATED',
    'PROJECT_ARCHIVED', 'PROJECT_RESTORED', 'PROJECT_DELETED',
    'TASK_CREATED', 'TASK_MOVED', 'TASK_COMPLETED', 'TASK_REOPENED',
    'TASK_DELETED'
);

CREATE TABLE "activity_events" (
    "id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "actor_id" TEXT,
    "project_id" TEXT,
    "kind" "ActivityKind" NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "activity_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_states" (
    "user_id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "last_read_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_states_pkey" PRIMARY KEY ("user_id", "workspace_id")
);

CREATE INDEX "activity_events_workspace_id_created_at_idx" ON "activity_events"("workspace_id", "created_at");
CREATE INDEX "activity_events_actor_id_idx" ON "activity_events"("actor_id");
CREATE INDEX "activity_events_project_id_idx" ON "activity_events"("project_id");
CREATE INDEX "notification_states_workspace_id_idx" ON "notification_states"("workspace_id");

ALTER TABLE "activity_events" ADD CONSTRAINT "activity_events_workspace_id_fkey"
    FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "activity_events" ADD CONSTRAINT "activity_events_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "activity_events" ADD CONSTRAINT "activity_events_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notification_states" ADD CONSTRAINT "notification_states_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notification_states" ADD CONSTRAINT "notification_states_workspace_id_fkey"
    FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill the feed from timestamps that already exist, so existing
-- workspaces open with their real history instead of an empty panel.
INSERT INTO "activity_events" ("id", "workspace_id", "actor_id", "project_id", "kind", "title", "detail", "created_at")
SELECT md5(random()::text || clock_timestamp()::text || p."id"),
       p."workspace_id", NULL, p."id", 'PROJECT_CREATED',
       'Project created: ' || p."name", NULL, p."created_at"
FROM "projects" p;

INSERT INTO "activity_events" ("id", "workspace_id", "actor_id", "project_id", "kind", "title", "detail", "created_at")
SELECT md5(random()::text || clock_timestamp()::text || t."id"),
       p."workspace_id", t."created_by_id", t."project_id", 'TASK_CREATED',
       'Task created: ' || t."title", p."name", t."created_at"
FROM "tasks" t JOIN "projects" p ON p."id" = t."project_id";

INSERT INTO "activity_events" ("id", "workspace_id", "actor_id", "project_id", "kind", "title", "detail", "created_at")
SELECT md5(random()::text || clock_timestamp()::text || t."id" || 'done'),
       p."workspace_id", NULL, t."project_id", 'TASK_COMPLETED',
       'Task completed: ' || t."title", p."name", t."completed_at"
FROM "tasks" t JOIN "projects" p ON p."id" = t."project_id"
WHERE t."completed_at" IS NOT NULL;

INSERT INTO "activity_events" ("id", "workspace_id", "actor_id", "project_id", "kind", "title", "detail", "created_at")
SELECT md5(random()::text || clock_timestamp()::text || m."workspace_id" || m."user_id"),
       m."workspace_id", m."user_id", NULL, 'MEMBER_JOINED',
       u."name" || ' joined the workspace', NULL, m."created_at"
FROM "workspace_members" m JOIN "users" u ON u."id" = m."user_id";
