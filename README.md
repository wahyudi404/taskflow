# TaskFlow

Project management for teams: workspaces with Owner/Admin/Member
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
- **Accounts & security** — email and password sign-in with secure
  sessions and rate-limited auth attempts.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

<table>
  <tr>
    <th width="50%">Sign in</th>
    <th width="50%">Dashboard</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/login.png" alt="TaskFlow sign-in screen" width="100%"></td>
    <td><img src="docs/screenshots/dashboard.png" alt="TaskFlow dashboard with statistics and activity chart" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Projects</th>
    <th width="50%">Tasks</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/projects.png" alt="TaskFlow project list" width="100%"></td>
    <td><img src="docs/screenshots/task.png" alt="TaskFlow project detail with task form" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Kanban board</th>
    <th width="50%">Members &amp; roles</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/board.png" alt="TaskFlow Kanban board with three columns" width="100%"></td>
    <td><img src="docs/screenshots/members.png" alt="TaskFlow members and roles" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Settings</th>
    <th width="50%">Dark mode</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/settings.png" alt="TaskFlow workspace and account settings" width="100%"></td>
    <td><img src="docs/screenshots/dark.png" alt="TaskFlow dashboard in dark mode" width="100%"></td>
  </tr>
</table>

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
git clone https://github.com/wahyudi404/taskflow.git
cd taskflow
docker compose up --build
```

Migrations are applied automatically when the app container starts.
Open <http://localhost:3000>.

### Manually

You need Node.js 20+ and a PostgreSQL database.

```bash
git clone https://github.com/wahyudi404/taskflow.git
cd taskflow
cp .env.example .env   # adjust DATABASE_URL if needed
npm install
npm run db:migrate
npm run dev
```

Open <http://localhost:3000>.

## Production

Build and run the production server against your PostgreSQL database:

```bash
npm run build
npm run db:deploy
npm start
```

The included `Dockerfile` does the same in a container and applies
migrations on start. Serve the app over HTTPS in production: session
cookies are marked `Secure` outside development, so logins only
persist over HTTPS (or on `localhost`).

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
