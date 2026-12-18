import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

// TaskFlow opens straight into the app, like the original Ruang
// version: signed-in users land on their dashboard, everyone else
// on the log-in screen. There is no marketing landing page.
export default async function Home() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/login");
}
