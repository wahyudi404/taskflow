# TaskFlow

Project management for small teams: workspaces with Owner/Admin/Member
roles, projects and tasks, a drag-and-drop Kanban board (To Do →
In Progress → Done), and a statistics dashboard computed from real data.

![TaskFlow landing page](docs/screenshots/landing.png)

## Features

- **Workspaces & roles** — each team gets its own workspace with
  Owner, Admin, and Member roles, and data stays isolated between
  workspaces.
- **Projects & tasks** — organize work into projects, assign tasks
  with due dates, priorities, and labels, and find anything with
  search and filters.
- **Kanban board** — drag tasks from To Do to In Progress to Done,
  with the card order saved.
- **Statistics dashboard** — progress, overdue work, upcoming
  deadlines, and a 14-day activity chart from your real data.
- **Notifications** — a bell with the workspace's real activity
  (projects, tasks, card moves, members joining) and an unread dot
  that clears once you have seen it.
- **Accounts & security** — email and password sign-in with secure
  sessions and rate-limited auth attempts.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

| Sign in | Dashboard |
| --- | --- |
| ![TaskFlow sign-in screen](docs/screenshots/login.png) | ![TaskFlow dashboard with statistics and activity chart](docs/screenshots/dashboard.png) |
| **Projects** | **Tasks** |
| ![TaskFlow project list](docs/screenshots/projects.png) | ![TaskFlow project detail with task form](docs/screenshots/task.png) |
| **Kanban board** | **Members & roles** |
| ![TaskFlow Kanban board with three columns](docs/screenshots/board.png) | ![TaskFlow members and roles](docs/screenshots/members.png) |
| **Settings** | **Dark mode** |
| ![TaskFlow workspace and account settings](docs/screenshots/settings.png) | ![TaskFlow dashboard in dark mode](docs/screenshots/dark.png) |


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
│                       # dashboard, notifications, rate limiting, db
├── prisma/             # schema.prisma + migrations
├── tests/              # Vitest unit tests
├── docs/screenshots/   # README screenshots
├── docker-compose.yml
├── Dockerfile
└── .github/workflows/  # CI: lint, typecheck, test, build
```

## Testing

```bash
npm test          # unit + permission integration tests (Vitest)
npm run test:e2e  # end-to-end happy path against a running instance
```

`npm test` needs no database or network and runs in CI on every
push. The end-to-end script drives a running app backed by a
throwaway PostgreSQL database; see the header of `scripts/e2e.mjs`.

## License

[MIT](LICENSE) © Wahyudi
