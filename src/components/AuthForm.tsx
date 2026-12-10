"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useI18n } from "./I18nProvider";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/recipes";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isSignup = mode === "signup";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const res = await fetch(`/api/auth/${isSignup ? "signup" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSignup ? { name, email, password } : { email, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? t.common.somethingWrong);
        setBusy(false);
        return;
      }

      router.replace(next);
      router.refresh();
    } catch {
      setError(t.common.networkError);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {isSignup && (
        <div>
          <label className="label" htmlFor="name">
            {t.auth.name}
          </label>
          <input
            id="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.auth.namePlaceholder}
            autoComplete="name"
          />
        </div>
      )}

      <div>
        <label className="label" htmlFor="email">
          {t.auth.email}
        </label>
        <input
          id="email"
          type="email"
          required
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          {t.auth.password}
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={isSignup ? 8 : 1}
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={isSignup ? t.auth.passwordHint : "••••••••"}
          autoComplete={isSignup ? "new-password" : "current-password"}
        />
      </div>

      {error && <p className="notice notice-error">{error}</p>}

      <button type="submit" className="btn btn-accent w-full" disabled={busy}>
        {busy ? t.auth.oneMoment : isSignup ? t.auth.createAccount : t.auth.signIn}
      </button>

      <p className="text-center text-[14px] text-muted">
        {isSignup ? (
          <>
            {t.auth.haveAccount}{" "}
            <Link href="/login" className="link">
              {t.auth.signIn}
            </Link>
          </>
        ) : (
          <>
            {t.auth.newHere}{" "}
            <Link href="/signup" className="link">
              {t.auth.createAnAccount}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
