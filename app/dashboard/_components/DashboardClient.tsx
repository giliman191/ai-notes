"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type Note = {
  id: string;
  prompt: string;
  response: string;
  created_at: string;
};

const SUGGESTIONS = [
  "Explică-mi pe scurt ce este Row Level Security în Postgres.",
  "Dă-mi 5 idei de proiecte cu Next.js și Supabase.",
  "Cum funcționează un index B-tree în baze de date?",
];

function formatRelative(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffSec = Math.max(1, Math.round((now - then) / 1000));
  if (diffSec < 60) return `acum ${diffSec} secunde`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60)
    return diffMin === 1 ? "acum 1 minut" : `acum ${diffMin} minute`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return diffH === 1 ? "acum 1 oră" : `acum ${diffH} ore`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 30) return diffD === 1 ? "acum 1 zi" : `acum ${diffD} zile`;
  return new Date(iso).toLocaleDateString("ro-RO");
}

function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._-]/).filter(Boolean);
  const a = parts[0]?.[0] ?? local[0] ?? "?";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase();
}

export default function DashboardClient({
  email,
  initialNotes,
}: {
  email: string;
  initialNotes: Note[];
}) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Scrie o întrebare înainte de a trimite.");
      return;
    }
    if (trimmed.length > 2000) {
      setError("Promptul este prea lung (maxim 2000 caractere).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Nu s-a putut genera răspunsul.");
        return;
      }
      setNotes((prev) => [data as Note, ...prev]);
      setPrompt("");
    } catch {
      setError("Eroare de rețea. Verifică conexiunea și încearcă din nou.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Sigur vrei să ștergi această notiță?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Nu s-a putut șterge notița.");
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch {
      setError("Eroare de rețea la ștergere.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/auth/signout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function handleSubmitOnEnter(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      const form = e.currentTarget.form;
      if (form) form.requestSubmit();
    }
  }

  const initials = initialsFromEmail(email);
  const charCount = prompt.length;
  const overLimit = charCount > 2000;

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/40 via-white to-white">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/80 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 grid place-items-center text-white font-semibold shadow-sm shadow-indigo-200">
              ✦
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-slate-900 leading-tight">
                AI Notes
              </h1>
              <p className="text-xs text-slate-500 truncate">{email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
              title="Profil"
            >
              <span className="grid place-items-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-semibold">
                {initials}
              </span>
              <span className="hidden sm:inline">Profil</span>
            </Link>
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:text-slate-400 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              {signingOut ? "Se deconectează..." : "Deconectare"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Ce vrei să întrebi astăzi?
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Răspunsul de la Gemini se salvează automat în istoricul tău.
          </p>
        </div>

        <form
          onSubmit={handleAsk}
          className="bg-white border border-slate-200 rounded-2xl shadow-sm shadow-indigo-100/40 overflow-hidden mb-8"
        >
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleSubmitOnEnter}
            placeholder="Scrie aici întrebarea ta…"
            rows={4}
            disabled={loading}
            className="w-full px-4 py-3 border-0 focus:outline-none focus:ring-0 text-slate-900 resize-y disabled:bg-slate-50 placeholder-slate-400"
          />
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/60">
            <span
              className={`text-xs ${
                overLimit ? "text-red-600 font-medium" : "text-slate-500"
              }`}
            >
              {charCount}/2000 · <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">⌘/Ctrl</kbd> + <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono">Enter</kbd> pentru trimitere
            </span>
            <button
              type="submit"
              disabled={loading || !prompt.trim() || overLimit}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-indigo-300 disabled:to-violet-300 disabled:cursor-not-allowed text-white font-medium px-4 py-2 rounded-lg transition shadow-sm shadow-indigo-200"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Se generează…
                </>
              ) : (
                <>
                  Întreabă AI-ul
                  <span aria-hidden>→</span>
                </>
              )}
            </button>
          </div>
          {error && (
            <div className="mx-4 mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}
        </form>

        {notes.length === 0 && !loading && (
          <div className="mb-8">
            <p className="text-xs uppercase tracking-wide text-slate-500 font-medium mb-2">
              Sugestii
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPrompt(s)}
                  className="text-left text-sm bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 px-3 py-2 rounded-xl transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Istoric
            </h3>
            {notes.length > 0 && (
              <span className="text-xs text-slate-400">
                {notes.length} {notes.length === 1 ? "notiță" : "notițe"}
              </span>
            )}
          </div>

          {notes.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-100 grid place-items-center text-2xl mx-auto mb-3">
                💡
              </div>
              <p className="text-slate-700 font-medium">
                Încă nu ai notițe.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Pune prima întrebare sau alege o sugestie de mai sus.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-slate-100">
                    <div className="flex items-start gap-3">
                      <span className="grid place-items-center w-7 h-7 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold shrink-0 mt-0.5">
                        {initials}
                      </span>
                      <p className="font-medium text-slate-900 whitespace-pre-wrap break-words leading-relaxed flex-1">
                        {note.prompt}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-4 bg-gradient-to-b from-indigo-50/40 to-transparent">
                    <div className="flex items-start gap-3">
                      <span className="grid place-items-center w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-semibold shrink-0 mt-0.5 shadow-sm shadow-indigo-200">
                        ✦
                      </span>
                      <p className="text-slate-700 whitespace-pre-wrap break-words leading-relaxed flex-1">
                        {note.response}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      {formatRelative(note.created_at)}
                    </span>
                    <button
                      onClick={() => handleDelete(note.id)}
                      disabled={deletingId === note.id}
                      className="text-xs font-medium text-slate-500 hover:text-red-600 disabled:text-slate-300 transition"
                    >
                      {deletingId === note.id ? "Se șterge…" : "Șterge"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
