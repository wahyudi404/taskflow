#!/usr/bin/env node
// End-to-end happy path against a RUNNING TaskFlow instance backed by a
// throwaway test database. It drives the real HTTP surface — register,
// create a workspace, invite a second account, create a project and a
// task, move the card to Done through the board API, check the
// dashboard numbers, and log out — using unique emails per run, so it
// can be re-run against the same database.
//
// It deliberately does NOT run in the main CI suite: `npm test` stays
// hermetic (unit + in-memory permission tests), while this script needs
// PostgreSQL and a built app. Run it manually:
//
//   DATABASE_URL=postgresql://… npm run build
//   DATABASE_URL=postgresql://… npm start          # terminal 1
//   npm run test:e2e                                # terminal 2
//
// E2E_BASE_URL overrides the default http://127.0.0.1:3000.

const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const run = Date.now().toString(36);
const owner = {
  name: "E2E Owner",
  email: `e2e-owner-${run}@example.com`,
  password: "e2e-password-123",
};
const member = {
  name: "E2E Member",
  email: `e2e-member-${run}@example.com`,
  password: "e2e-password-123",
};

let checks = 0;
let failures = 0;
function check(label, condition) {
  checks += 1;
  if (condition) {
    console.log(`  ok ${label}`);
  } else {
    failures += 1;
    console.error(`  FAIL ${label}`);
  }
}

class Jar {
  constructor() {
    this.cookies = new Map();
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  absorb(response) {
    for (const line of response.headers.getSetCookie?.() ?? []) {
      const [pair] = line.split(";");
      const eq = pair.indexOf("=");
      if (eq > 0) this.cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
    }
  }
}

async function request(jar, path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    ...options,
    headers: {
      ...(jar.cookies.size ? { cookie: jar.header() } : {}),
      ...options.headers,
    },
  });
  jar.absorb(response);
  return { status: response.status, headers: response.headers, body: await response.text() };
}

// Pick the <form> containing `marker`, then collect its server-action
// fields and hidden inputs so the POST looks like a browser submit.
function formFields(html, marker) {
  const forms = html.match(/<form[\s\S]*?<\/form>/g) ?? [];
  const form = forms.find((f) => f.includes(marker));
  if (!form) throw new Error(`no form containing ${marker}`);
  const fields = {};
  for (const input of form.match(/<input[^>]*>/g) ?? []) {
    const name = input.match(/name="([^"]*)"/)?.[1];
    if (!name) continue;
    if (name.startsWith("$ACTION") || input.includes('type="hidden"')) {
      fields[name] = (input.match(/value="([^"]*)"/)?.[1] ?? "")
        .replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&");
    }
  }
  return fields;
}

async function submit(jar, path, marker, data) {
  const page = await request(jar, path);
  const fields = { ...formFields(page.body, marker), ...data };
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  return request(jar, path, {
    method: "POST",
    body,
    headers: { origin: BASE },
  });
}

async function register(jar, account) {
  return submit(jar, "/register", 'name="confirmPassword"', {
    name: account.name,
    email: account.email,
    password: account.password,
    confirmPassword: account.password,
  });
}

console.log(`TaskFlow e2e against ${BASE} (run ${run})`);

const ownerJar = new Jar();
const memberJar = new Jar();
const anonJar = new Jar();


// Next.js streams some redirects as a 200 page carrying a
// NEXT_REDIRECT marker instead of an HTTP redirect status.
function isLoginRedirect(response) {
  return (
    ([302, 303, 307, 308].includes(response.status) &&
      (response.headers.get("location") ?? "").includes("/login")) ||
    response.body.includes("NEXT_REDIRECT;replace;/login")
  );
}

const rootPage = await request(anonJar, "/");
check("root shows the landing page to anonymous users",
  rootPage.status === 200 &&
    rootPage.body.includes("Project management for small teams, without the clutter.") &&
    rootPage.body.includes("Features") &&
    rootPage.body.includes("Built with") &&
    !rootPage.body.includes("Roadmap"));

const protectedPage = await request(anonJar, "/dashboard");
check(
  "dashboard redirects anonymous users to login",
  isLoginRedirect(protectedPage),
);

const ownerRegister = await register(ownerJar, owner);
check("owner registers and lands on the dashboard",
  [302, 303].includes(ownerRegister.status) && ownerJar.cookies.has("taskflow_session"));

const memberRegister = await register(memberJar, member);
check("member registers", [302, 303].includes(memberRegister.status));

await submit(ownerJar, "/dashboard", 'name="name"', { name: `E2E Team ${run}` });
const dashboardAfterWorkspace = await request(ownerJar, "/dashboard");
check("workspace created and shown on the dashboard",
  dashboardAfterWorkspace.body.includes(`E2E Team ${run}`));

await submit(ownerJar, "/dashboard/members", 'name="email"', {
  email: member.email,
  role: "MEMBER",
});
const membersPage = await request(ownerJar, "/dashboard/members");
check("invited member is listed", membersPage.body.includes(member.email));

const memberDashboard = await request(memberJar, "/dashboard");
check("member sees the shared workspace",
  memberDashboard.body.includes(`E2E Team ${run}`));

await submit(ownerJar, "/dashboard/projects", 'name="description"', {
  name: `E2E Project ${run}`,
  description: "Created by scripts/e2e.mjs",
});
const projectsPage = await request(ownerJar, "/dashboard/projects");
const projectId = projectsPage.body.match(/\/dashboard\/projects\/([a-z0-9]+)/)?.[1];
check("project created", Boolean(projectId) && projectsPage.body.includes(`E2E Project ${run}`));

const taskTitle = `E2E task ${run}`;
await submit(ownerJar, `/dashboard/projects/${projectId}`, 'name="title"', {
  title: taskTitle,
  description: "",
  status: "TODO",
  priority: "HIGH",
  assigneeId: "",
  dueDate: "",
});
const projectPage = await request(ownerJar, `/dashboard/projects/${projectId}`);
check("task created in the project", projectPage.body.includes(taskTitle));

const boardPage = await request(ownerJar, `/dashboard/board?project=${projectId}`);
check("board shows the task card", boardPage.body.includes(taskTitle));
// The board payload is embedded as escaped JSON; the task id sits just
// before its title field in the same object. Match the title FIELD so
// the notification feed's "Task created: …" entry is not picked up.
const titleIndex = boardPage.body.indexOf(`title\\":\\"${taskTitle}`);
const beforeTitle = boardPage.body.slice(Math.max(0, titleIndex - 600), titleIndex);
const taskId = [...beforeTitle.matchAll(/\\?"id\\?":\\?"([a-z0-9]{20,})\\?"/g)].at(-1)?.[1];
check("board payload carries the task id", Boolean(taskId));
if (!taskId) {
  console.error("  board payload near title:", beforeTitle.slice(-300));
}

const move = await request(ownerJar, "/api/board/move", {
  method: "POST",
  headers: { "content-type": "application/json", origin: BASE },
  body: JSON.stringify({
    taskId,
    projectId,
    status: "DONE",
    beforeTaskId: null,
    afterTaskId: null,
  }),
});
const moveResult = JSON.parse(move.body);
if (!moveResult.ok) console.error("  board move response:", move.status, move.body.slice(0, 300));
check("board move to Done succeeds and stamps completion",
  move.status === 200 && moveResult.ok === true && Boolean(moveResult.task?.completedAt));

const outsiderMove = await request(anonJar, "/api/board/move", {
  method: "POST",
  headers: { "content-type": "application/json", origin: BASE },
  body: JSON.stringify({
    taskId,
    projectId,
    status: "TODO",
    beforeTaskId: null,
    afterTaskId: null,
  }),
});
check("anonymous board move is rejected", outsiderMove.status === 401);

const projectsList = await request(ownerJar, "/dashboard/projects");
check("projects page matches the app layout (tabs, New Project, View tasks, search)",
  projectsList.body.includes("All + Archived") &&
    projectsList.body.includes("+ New Project") &&
    projectsList.body.includes("View tasks") &&
    projectsList.body.includes('placeholder="Search tasks..."') &&
    projectsList.body.includes("+ New Task") &&
    !projectsList.body.includes(">Switch<"));

const searchBoard = await request(
  ownerJar,
  `/dashboard/board?project=${projectId}&q=${encodeURIComponent(taskTitle)}`,
);
check("task search lands on the board with the query applied",
  searchBoard.status === 200 &&
    searchBoard.body.includes(taskTitle) &&
    searchBoard.body.includes(`value="${taskTitle}"`));

const dashboard = await request(ownerJar, "/dashboard");
check("notification bell shows the unread dot from real activity",
  dashboard.body.includes('data-testid="notification-dot"') &&
    /Notifications, \d+ unread/.test(dashboard.body));
check("dashboard counts the completed task",
  dashboard.body.includes("Total tasks") && dashboard.body.includes("100% of all tasks"));

await submit(ownerJar, "/dashboard", "Log out", {});
const afterLogout = await request(ownerJar, "/dashboard");
check("logout returns to the login redirect", isLoginRedirect(afterLogout));

console.log(`\n${checks - failures}/${checks} e2e checks passed`);
process.exit(failures === 0 ? 0 : 1);
