import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TaskFlow — Project management for small teams",
  description:
    "TaskFlow is a project management app for small teams: workspaces with Owner/Admin/Member roles, projects, and a drag-and-drop Kanban board.",
};

// Runs before first paint so a saved dark preference never flashes light.
const themeScript = `(function(){try{var t=localStorage.getItem("taskflow-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-zinc-100 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
