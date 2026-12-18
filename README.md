# TaskFlow

Project management for small teams: workspaces with Owner/Admin/Member
roles, projects and tasks, a drag-and-drop Kanban board (To Do →
In Progress → Done), and a statistics dashboard computed from real data.

![TaskFlow landing page](docs/screenshots/landing.png)

> **Status: MVP complete.** All eight roadmap stages — foundation,
> auth, workspaces, projects & tasks, Kanban, dashboard, polish, and
> tests — are in place. TaskFlow is self-hostable: run it with Docker
> Compose, or deploy it to a Node.js host with a PostgreSQL database
> (see [Deploy](#deploy)).

## Features

- **Accounts & secure sessions** — register and log in with email +
  password. Passwords are hashed with scrypt; session cookies are
  httpOnly and the database stores only a hash of each session token.
  Register your own account to get started; you become the Owner of
  your workspace. Account settings include changing your email or
  password after confirming your current password.
- **Workspaces & roles** — every team gets its own workspace.
  Owners and Admins invite registered accounts by email; only the
  Owner changes roles or deletes the workspace. Every query and
  action is checked against the signed-in user's membership on the
  server.
- **Projects** — create, edit, archive, restore, and delete projects
  inside a workspace. Every member can create and edit; deleting a
  project is reserved for the Owner and Admins.
- **Tasks** — assignees, due dates, priorities, and workspace labels,
  with completion timestamps and search/filter by title, status,
  priority, assignee, and label.
- **Kanban board** — drag-and-drop between To Do, In Progress, and
  Done; card order is saved to the database as fractional positions,
  moving a card into Done stamps its completion time, and touch
  screens get move/reorder buttons on every card.
- **Statistics dashboard** — totals, completed work, in-progress and
  overdue tasks, completion percentage, upcoming deadlines, tasks
  assigned to you, per-project progress, recent activity, and a
  14-day completed/created activity chart (UTC days), all computed
  from real data in active projects.
- **Dark mode** — a clean light interface with a dark mode toggle in
  the navigation, remembered on your device.
- **Auth rate limiting** — failed logins and registration attempts
  are capped per IP + email (5 attempts per 15 minutes). The limiter
  is in-memory, so on a multi-instance deployment the limit applies
  per instance; put a shared store or your platform's rate limiting
  in front for stricter guarantees.

Data is strictly isolated per workspace: every query is scoped by the
signed-in user's membership, so one team can never see another team's
work — including by guessing IDs in the URL. Accounts and workspaces
are separate: deleting a workspace removes its projects and tasks,
never the user accounts or their membership in other workspaces.

## Screenshots

| Dashboard | Kanban board |
| --- | --- |
| ![TaskFlow dashboard with statistics and activity chart](docs/screenshots/dashboard.png) | ![TaskFlow Kanban board with three columns](docs/screenshots/board.png) |

Screenshots are taken from a local instance seeded with sample data
for illustration.

## Tech stack

- **TypeScript** everywhere
- **Next.js** (App Router) for the frontend and API routes in one repo
- **Tailwind CSS** for styling
- **PostgreSQL + Prisma** for the database and schema
- **Docker Compose** to run everything locally with one command
- **Vitest** for tests, **GitHub Actions** for CI

## Run locally

### With Docker (recommended)

```bash
git clone https://github.com/wxyz47/taskflow.git
cd taskflow
docker compose up --build
```

Migrations are applied automatically when the app container starts.
Open <http://localhost:3000>.

### Manually

You need Node.js 20+ and a PostgreSQL database.

```bash
git clone https://github.com/wxyz47/taskflow.git
cd taskflow
cp .env.example .env   # adjust DATABASE_URL if needed
npm install
npm run db:migrate
npm run dev
```

Open <http://localhost:3000>.

## Deploy

TaskFlow is a standard Next.js app backed by PostgreSQL, so it runs
anywhere Node.js 20+ and a Postgres database are available. Two
common setups:

### Vercel + hosted PostgreSQL

1. Create a PostgreSQL database (for example Neon, Supabase, or
   Vercel Postgres) and copy its connection string.
2. Import this repository into Vercel.
3. Set the environment variables:
   - `DATABASE_URL` — the PostgreSQL connection string.
   - `NEXT_PUBLIC_APP_URL` — your public URL, for example
     `https://taskflow.example.com` (used for metadata links).
4. Apply the database migrations against the production database:

   ```bash
   DATABASE_URL="postgresql://…" npm run db:deploy
   ```

5. Deploy. Re-run `db:deploy` whenever new migrations land.

### Railway (app + PostgreSQL in one project)

1. Create a Railway project and add a PostgreSQL service.
2. Add this repository as a service; Railway detects the Dockerfile.
   The container applies migrations on start
   (`prisma migrate deploy`).
3. Set `DATABASE_URL` to the PostgreSQL service's connection string
   (use a variable reference) and `NEXT_PUBLIC_APP_URL` to your
   public domain.
4. Deploy and open the generated domain.

### Deployment notes

- **HTTPS is required in production.** Session cookies are marked
  `Secure` outside development, so logins only persist over HTTPS
  (or on `localhost`). Put the app behind your platform's TLS
  termination — Vercel and Railway do this for you.
- Never commit a real `.env` file; set secrets in your platform's
  environment settings.
- The auth rate limiter is per instance (see Features). For a
  multi-instance deployment, add platform-level rate limiting.

## Environment variables

| Variable              | Required | Description                                             |
| --------------------- | -------- | ------------------------------------------------------- |
| `DATABASE_URL`        | Yes      | PostgreSQL connection string used by Prisma.            |
| `NEXT_PUBLIC_APP_URL` | No       | Public app URL for metadata/Open Graph links.           |
| `POSTGRES_*`          | No       | Docker Compose database name/user/password/port.        |
| `APP_PORT`            | No       | Host port for the app in Docker Compose (default 3000). |

See [`.env.example`](.env.example). Never commit a real `.env` file.

## Scripts

| Script              | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Start the development server              |
| `npm run build`     | Build for production                      |
| `npm start`         | Start the production server               |
| `npm run lint`      | Lint with ESLint                          |
| `npm run typecheck` | Type-check with TypeScript                |
| `npm test`          | Run the Vitest suite                      |
| `npm run test:e2e`  | End-to-end check against a running app    |
| `npm run db:migrate` | Create/apply migrations in development   |
| `npm run db:deploy` | Apply migrations in production            |
| `npm run db:studio` | Open Prisma Studio                        |

## Project structure

```text
taskflow/
├── src/
│   ├── app/            # pages and API routes (App Router)
│   ├── components/     # UI components (shell, board, forms)
│   └── lib/            # auth, sessions, workspaces, projects, board,
│                       # dashboard, rate limiting, db client
├── prisma/             # schema.prisma + migrations
├── tests/              # Vitest unit tests
├── docs/screenshots/   # README screenshots
├── docker-compose.yml
├── Dockerfile
└── .github/workflows/  # CI: lint, typecheck, test, build
```

## Roadmap

1. **Foundation** — repo, Next.js + TypeScript + Tailwind, Prisma schema,
   Docker, CI. ✅
2. **Auth** — register, log in, log out, protected pages. ✅
3. **Workspaces & roles** — create workspaces, invite members, permission
   checks. ✅
4. **Projects & tasks** — full CRUD through the API and UI. ✅
5. **Kanban** — drag-and-drop, saved order, search and filters. ✅
6. **Dashboard** — statistics and charts from real data. ✅
7. **Polish** — screenshots, complete README, deploy guide,
   accessibility, auth rate limiting. ✅
8. **Tests** — cross-workspace permission tests, task API tests, one
   end-to-end happy path. ✅

## Testing

```bash
npm test          # unit + permission integration tests (Vitest)
npm run test:e2e  # end-to-end happy path against a running instance
```

`npm test` is hermetic — no database or network needed — and runs in
CI on every push. It covers password hashing and session tokens,
input validation, workspace role rules, project/task/label rules,
Kanban positions and filters, dashboard aggregation, auth rate
limiting, and the server-side permission gates: membership, project,
board-move, dashboard, and session lookups run against an in-memory
fake of the Prisma client, so a guessed ID from another workspace is
proven to resolve to nothing and a non-member's board move writes
nothing.

`npm run test:e2e` drives the real HTTP surface of a running app
backed by a throwaway PostgreSQL database: register two accounts,
create a workspace, invite the second account, create a project and
a task, move the card to Done through the board API, verify the
dashboard numbers, and log out. It uses unique emails per run, so it
can be re-run safely. It is not part of the main CI suite because it
needs PostgreSQL and a built app; run it manually against a test
database (see the header of `scripts/e2e.mjs`).

## License

[MIT](LICENSE) © Wahyudi
