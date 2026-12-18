# TaskFlow

Project management for small teams: workspaces with Owner/Admin/Member
roles, projects, and a drag-and-drop Kanban board (To Do → In Progress →
Done).

> **Status: in development.** The foundation, auth, workspaces,
> projects & tasks, Kanban, and dashboard stages are in place — app shell,
> database schema, Docker setup, tests, CI, accounts with register,
> log in, and log out, workspaces with Owner/Admin/Member roles and
> invitations by email, projects with tasks, assignees, due dates,
> priorities, and labels, and a drag-and-drop Kanban board whose card
> order is saved to the database, and a statistics dashboard with
> totals, overdue work, deadlines, and a 14-day activity chart, all
> computed from real data and checked against workspace membership
> on the server. Polish and an online deploy come next; see the
> roadmap below.

## Features (planned MVP)

- Register and log in with email + password and secure sessions
  (available now). Passwords are hashed with scrypt; session cookies are
  httpOnly and the database stores only a hash of each session token.
  Register your own account to get started; you become the Owner of
  your workspace.
- Workspaces with member invitations and Owner/Admin/Member roles
  (available now). Owners and Admins invite registered accounts by
  email; only the Owner changes roles or deletes the workspace, and
  every query and action is checked against the signed-in user's
  membership on the server. Account settings include changing your
  email or password after confirming your current password.
- Projects inside a workspace: create, edit, archive, restore, and
  delete (available now). Every member can create and edit; deleting a
  project is reserved for the Owner and Admins.
- Tasks with assignees, due dates, priorities, and labels (available
  now), including workspace labels, completion timestamps, and
  search/filter by title, status, priority, and assignee.
- Kanban board with drag-and-drop (available now); card order is saved
  to the database as fractional positions, moving a card into Done
  stamps its completion time, and touch screens get move/reorder
  buttons on every card.
- Statistics dashboard (available now): totals, completed work,
  in-progress and overdue tasks, completion percentage, upcoming
  deadlines, tasks assigned to you, per-project progress, recent
  activity, and a 14-day completed/created activity chart (UTC days),
  all computed from real data in active projects.
- Search and filters by member, priority, and due date.
- Dark mode.

Data is strictly isolated per workspace: every query is scoped by the
signed-in user's membership, so one team can never see another team's
work — including by guessing IDs in the URL. Accounts and workspaces are
separate: deleting a workspace removes its projects and tasks, never the
user accounts or their membership in other workspaces.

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

## Environment variables

| Variable       | Required | Description                                            |
| -------------- | -------- | ------------------------------------------------------ |
| `DATABASE_URL` | Yes      | PostgreSQL connection string used by Prisma.           |
| `POSTGRES_*`   | No       | Docker Compose database name/user/password/port.       |
| `APP_PORT`     | No       | Host port for the app in Docker Compose (default 3000).|

See [`.env.example`](.env.example). Never commit a real `.env` file.

## Scripts

| Script            | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the development server              |
| `npm run build`   | Build for production                      |
| `npm start`       | Start the production server               |
| `npm run lint`    | Lint with ESLint                          |
| `npm run typecheck` | Type-check with TypeScript              |
| `npm test`        | Run the Vitest suite                      |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:deploy`  | Apply migrations in production         |
| `npm run db:studio`  | Open Prisma Studio                     |

## Project structure

```text
taskflow/
├── src/
│   ├── app/            # pages (App Router)
│   ├── components/     # UI components
│   └── lib/            # db client, auth, sessions, helpers
├── prisma/             # schema.prisma + migrations
├── tests/              # Vitest unit tests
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
7. **Polish** — screenshots, complete README, online deploy.
8. **Tests** — cross-workspace permission tests, task API tests, one
   end-to-end happy path.

## License

[MIT](LICENSE) © Wahyudi
