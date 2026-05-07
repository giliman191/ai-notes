import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient, { type Note } from "./_components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: notes } = await supabase
    .from("notes")
    .select("id, prompt, response, created_at")
    .order("created_at", { ascending: false });

  return (
    <DashboardClient
      email={user.email ?? ""}
      initialNotes={(notes ?? []) as Note[]}
    />
  );
}
