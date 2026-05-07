"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { checkPassword } from "@/lib/password";

const STRENGTH_COLORS = [
  "bg-slate-200",
  "bg-red-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-emerald-500",
];

export default function ProfileClient({ email }: { email: string }) {
  const supabase = createClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const pwCheck = useMemo(() => checkPassword(newPassword), [newPassword]);
  const matches =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const sameAsCurrent =
    newPassword.length > 0 && newPassword === currentPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError("Introdu parola curentă.");
      return;
    }
    if (!pwCheck.ok) {
      setError("Noua parolă nu îndeplinește cerințele de securitate.");
      return;
    }
    if (!matches) {
      setError("Parolele noi nu coincid.");
      return;
    }
    if (sameAsCurrent) {
      setError("Noua parolă trebuie să fie diferită de cea curentă.");
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (signInError) {
        setError("Parola curentă este incorectă.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        setError(updateError.message || "Nu s-a putut actualiza parola.");
        return;
      }

      setSuccess("Parola a fost actualizată cu succes.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Eroare neașteptată. Încearcă din nou.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm shadow-indigo-100/40 overflow-hidden">
      <header className="px-6 py-5 border-b border-slate-100 flex items-start gap-3">
        <div className="grid place-items-center w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
          🔒
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Schimbă parola
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Confirmă parola curentă, apoi alege una nouă, suficient de puternică.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
        <div>
          <label
            htmlFor="currentPassword"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Parola curentă
          </label>
          <input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-900 transition"
            placeholder="Parola pe care o folosești acum"
          />
        </div>

        <div className="border-t border-dashed border-slate-200" />

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="newPassword"
              className="block text-sm font-medium text-slate-700"
            >
              Parola nouă
            </label>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="text-xs text-slate-500 hover:text-slate-700"
            >
              {showNew ? "Ascunde" : "Arată"}
            </button>
          </div>
          <input
            id="newPassword"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-900 transition"
            placeholder="Minim 8 caractere, literă mare + cifră"
          />

          {newPassword.length > 0 && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-colors ${
                        pwCheck.score >= i
                          ? STRENGTH_COLORS[pwCheck.score]
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-slate-600 w-24 text-right font-medium">
                  {pwCheck.label}
                </span>
              </div>
              {pwCheck.problems.length > 0 && (
                <ul className="text-xs text-slate-500 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                  {pwCheck.problems.map((p) => (
                    <li key={p} className="flex items-center gap-1.5">
                      <span className="text-slate-300">•</span> {p}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="confirmNewPassword"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Confirmă parola nouă
          </label>
          <input
            id="confirmNewPassword"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={`w-full px-3.5 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent text-slate-900 transition ${
              confirmPassword.length > 0 && !matches
                ? "border-red-300 focus:ring-red-500"
                : "border-slate-300 focus:ring-indigo-500"
            }`}
            placeholder="Repetă parola nouă"
          />
          {confirmPassword.length > 0 && !matches && (
            <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
              <span aria-hidden>✕</span> Parolele nu coincid.
            </p>
          )}
          {confirmPassword.length > 0 && matches && pwCheck.ok && (
            <p className="mt-1.5 text-xs text-emerald-600 flex items-center gap-1">
              <span aria-hidden>✓</span> Parolele coincid.
            </p>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 flex items-start gap-2">
            <span aria-hidden className="mt-0.5">⚠</span>
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg p-3 flex items-start gap-2">
            <span aria-hidden className="mt-0.5">✓</span>
            <span>{success}</span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading || !pwCheck.ok || !matches || sameAsCurrent}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-indigo-300 disabled:to-violet-300 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition shadow-sm shadow-indigo-200"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Se actualizează…
              </>
            ) : (
              <>Schimbă parola</>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
