"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkPassword } from "@/lib/password";

type Mode = "login" | "register";

function translateError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email sau parolă incorectă.";
  if (m.includes("invalid email")) return "Adresa de email este invalidă.";
  if (m.includes("password should be at least"))
    return "Parola trebuie să aibă minim 8 caractere.";
  if (m.includes("user already registered"))
    return "Există deja un cont cu acest email.";
  if (m.includes("email not confirmed"))
    return "Contul nu este confirmat. Verifică emailul.";
  return message || "A apărut o eroare. Încearcă din nou.";
}

const STRENGTH_COLORS = [
  "bg-slate-200",
  "bg-red-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-emerald-500",
];

export default function AuthForm() {
  const router = useRouter();
  const supabase = createClient();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isRegister = mode === "register";
  const accent = isRegister ? "emerald" : "indigo";

  const pwCheck = useMemo(() => checkPassword(password), [password]);
  const passwordsMatch =
    !isRegister || (confirmPassword.length > 0 && password === confirmPassword);

  const accentClasses = useMemo(() => {
    if (isRegister) {
      return {
        button:
          "bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 focus:ring-emerald-500",
        ring: "focus:ring-emerald-500",
        link: "text-emerald-700 hover:text-emerald-800",
        chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    }
    return {
      button:
        "bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 focus:ring-indigo-500",
      ring: "focus:ring-indigo-500",
      link: "text-indigo-700 hover:text-indigo-800",
      chip: "bg-indigo-50 text-indigo-700 border-indigo-200",
    };
  }, [isRegister]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setConfirmPassword("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email || !password) {
      setError("Completează emailul și parola.");
      return;
    }

    if (isRegister) {
      if (!pwCheck.ok) {
        setError("Parola nu îndeplinește toate cerințele.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Parolele nu coincid.");
        return;
      }
    } else if (password.length < 8) {
      setError("Parola este prea scurtă.");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          setError(translateError(error.message));
          return;
        }
        if (!data.session) {
          setInfo(
            "Cont creat. Dacă confirmarea pe email este activă, verifică inboxul. Altfel, conectează-te."
          );
          switchMode("login");
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setError(translateError(error.message));
          return;
        }
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="grid grid-cols-2 text-sm font-medium border-b border-slate-200">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`py-3 transition ${
            !isRegister
              ? "bg-white text-slate-900 border-b-2 border-indigo-600 -mb-px"
              : "bg-slate-50 text-slate-500 hover:text-slate-700"
          }`}
        >
          Conectare
        </button>
        <button
          type="button"
          onClick={() => switchMode("register")}
          className={`py-3 transition ${
            isRegister
              ? "bg-white text-slate-900 border-b-2 border-emerald-600 -mb-px"
              : "bg-slate-50 text-slate-500 hover:text-slate-700"
          }`}
        >
          Cont nou
        </button>
      </div>

      <div className="p-6">
        <div className="mb-5">
          {isRegister ? (
            <>
              <h2 className="text-xl font-semibold text-slate-900">
                Creează un cont
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Câteva secunde și ai propriul jurnal de conversații cu AI.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-slate-900">
                Bun venit înapoi
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Conectează-te ca să continui de unde ai rămas.
              </p>
            </>
          )}
        </div>

        {isRegister && (
          <ul className="mb-5 grid grid-cols-1 gap-1.5 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span> Notițe nelimitate,
              salvate în cloud
            </li>
            <li className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span> Răspunsuri de la
              Google Gemini
            </li>
            <li className="flex items-center gap-2">
              <span className="text-emerald-600">✓</span> Datele tale sunt
              private (Row Level Security)
            </li>
          </ul>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 ${accentClasses.ring} focus:border-transparent text-slate-900`}
              placeholder="nume@exemplu.ro"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700"
              >
                Parolă
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                {showPassword ? "Ascunde" : "Arată"}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 ${accentClasses.ring} focus:border-transparent text-slate-900`}
              placeholder={isRegister ? "Minim 8 caractere, literă mare + cifră" : "Parola ta"}
            />

            {isRegister && password.length > 0 && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded ${
                          pwCheck.score >= i
                            ? STRENGTH_COLORS[pwCheck.score]
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-slate-600 w-20 text-right">
                    {pwCheck.label}
                  </span>
                </div>
                {pwCheck.problems.length > 0 && (
                  <ul className="text-xs text-slate-500 space-y-0.5">
                    {pwCheck.problems.map((p) => (
                      <li key={p} className="flex items-center gap-1.5">
                        <span className="text-slate-400">•</span> {p}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {isRegister && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Confirmă parola
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  confirmPassword.length > 0 && !passwordsMatch
                    ? "border-red-300 focus:ring-red-500"
                    : `border-slate-300 ${accentClasses.ring}`
                } focus:border-transparent text-slate-900`}
                placeholder="Repetă parola"
              />
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="mt-1 text-xs text-red-600">Parolele nu coincid.</p>
              )}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}
          {info && (
            <div className={`text-sm rounded-lg p-3 border ${accentClasses.chip}`}>
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              (isRegister && (!pwCheck.ok || !passwordsMatch))
            }
            className={`w-full ${accentClasses.button} disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-offset-2`}
          >
            {loading
              ? isRegister
                ? "Se creează contul..."
                : "Se conectează..."
              : isRegister
              ? "Creează cont"
              : "Conectare"}
          </button>

          <p className="text-xs text-center text-slate-500 pt-2">
            {isRegister ? (
              <>
                Ai deja cont?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`font-medium ${accentClasses.link}`}
                >
                  Conectează-te
                </button>
              </>
            ) : (
              <>
                Nou pe AI Notes?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className="font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Creează cont
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
