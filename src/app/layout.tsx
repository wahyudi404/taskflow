import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const description =
  "TaskFlow is a project management app for small teams: workspaces with Owner/Admin/Member roles, projects and tasks, a drag-and-drop Kanban board, and a statistics dashboard.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "TaskFlow — Project management for small teams",
    template: "%s · TaskFlow",
  },
  description,
  applicationName: "TaskFlow",
  authors: [{ name: "Wahyudi" }],
  keywords: [
    "project management",
    "Kanban",
    "workspaces",
    "team tasks",
    "open source",
    "self-hosted",
  ],
  openGraph: {
    type: "website",
    siteName: "TaskFlow",
    title: "TaskFlow — Project management for small teams",
    description,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "TaskFlow — Project management for small teams",
    description,
  },
  robots: { index: true, follow: true },
};

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

// Runs before first paint so a saved dark preference never flashes light.
const themeScript = `(function(){try{var t=localStorage.getItem("taskflow-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <body className="bg-[#eceef1] text-zinc-950 dark:bg-[#111318] dark:text-zinc-50">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
