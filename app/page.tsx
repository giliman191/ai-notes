import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthForm from "./_components/AuthForm";

export default async function HomePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-violet-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full bg-indigo-300/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full bg-violet-300/30 blur-3xl"
      />

      <div className="relative max-w-5xl mx-auto px-4 py-10 lg:py-20 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <section className="order-2 lg:order-1">
          <div className="inline-flex items-center gap-2 mb-5 px-3 py-1 rounded-full bg-white/70 backdrop-blur border border-slate-200 text-xs text-slate-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Powered by Google Gemini
          </div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 grid place-items-center text-white text-xl font-semibold shadow-lg shadow-indigo-200">
              ✦
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900">
              AI Notes
            </h1>
          </div>
          <p className="text-lg text-slate-600 leading-relaxed mb-6 max-w-md">
            Întreabă orice. Răspunsurile generate de AI se salvează automat în
            jurnalul tău privat.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 grid place-items-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs">
                ✓
              </span>
              Istoric complet al conversațiilor cu AI
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 grid place-items-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs">
                ✓
              </span>
              Datele tale sunt private (Row Level Security)
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 grid place-items-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs">
                ✓
              </span>
              Sesiune persistentă — fără re-login după refresh
            </li>
          </ul>
        </section>

        <section className="order-1 lg:order-2 w-full max-w-md mx-auto lg:mx-0 lg:ml-auto">
          <AuthForm />
          <p className="mt-4 text-center text-xs text-slate-500">
            Proiect Cloud Computing — SIMPRE 2026
          </p>
        </section>
      </div>
    </main>
  );
}
