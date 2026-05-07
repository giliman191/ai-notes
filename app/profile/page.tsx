import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ProfileClient from "./_components/ProfileClient";

export const dynamic = "force-dynamic";

function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._-]/).filter(Boolean);
  const a = parts[0]?.[0] ?? local[0] ?? "?";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase();
}

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { count } = await supabase
    .from("notes")
    .select("id", { count: "exact", head: true });

  const email = user.email ?? "";
  const initials = initialsFromEmail(email);
  const memberSince = new Date(user.created_at).toLocaleDateString("ro-RO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const lastSignIn = user.last_sign_in_at
    ? new Date(user.last_sign_in_at).toLocaleString("ro-RO", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/40 via-white to-white">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/80 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="grid place-items-center w-9 h-9 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-slate-600"
              title="Înapoi la dashboard"
            >
              <span aria-hidden>←</span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-slate-900 leading-tight">
                Profil
              </h1>
              <p className="text-xs text-slate-500 truncate">{email}</p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm shadow-indigo-100/40 overflow-hidden">
          <div className="bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur grid place-items-center text-white text-xl font-bold shadow-inner">
                {initials}
              </div>
              <div className="text-white min-w-0">
                <p className="text-xs uppercase tracking-wider text-white/70 font-medium">
                  Cont AI Notes
                </p>
                <p className="text-lg font-semibold truncate">{email}</p>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            <div className="px-6 py-4">
              <dt className="text-xs uppercase tracking-wide text-slate-500 font-medium">
                Notițe salvate
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900">
                {count ?? 0}
              </dd>
            </div>
            <div className="px-6 py-4">
              <dt className="text-xs uppercase tracking-wide text-slate-500 font-medium">
                Cont creat
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {memberSince}
              </dd>
            </div>
            <div className="px-6 py-4">
              <dt className="text-xs uppercase tracking-wide text-slate-500 font-medium">
                Ultima conectare
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {lastSignIn}
              </dd>
            </div>
          </dl>
        </section>

        <ProfileClient email={email} />
      </main>
    </div>
  );
}
