"use client";

import { useState } from "react";
import type { Session } from "@/lib/services/session/session";

/**
 * The first screen on a fresh device: a name and a phone, nothing else.
 *
 * The campus pilot has no passwords and no hosted accounts, so this is the
 * whole of sign-in. It is also the two fields the report form already asks
 * for, which is why the form can fill itself in afterwards.
 */
export default function SignIn({ onSignIn }: { onSignIn: (name: string, handle: string) => Session | null }) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const session = onSignIn(name, handle);
    if (!session) {
      setError("A name and a phone number with at least six digits, so a finder can reach you.");
      return;
    }
    setError(null);
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-mark" aria-hidden="true">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
            <circle cx="10.5" cy="10.5" r="6" />
            <path d="M15.4 15.4L20 20" />
          </svg>
        </div>

        <p className="eyebrow">Campus pilot</p>
        <h1 className="h1">Sign in to the board</h1>
        <p className="lede">
          Your name and phone, so the person who finds your things can reach you, and your reports stay yours.
          No password.
        </p>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label className="label" htmlFor="signin-name">
              Name
            </label>
            <input
              id="signin-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kiran Kumar"
              autoComplete="name"
              autoFocus
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="signin-phone">
              Phone
            </label>
            <input
              id="signin-phone"
              className="input"
              type="tel"
              inputMode="tel"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="+91 90000 66778"
              autoComplete="tel"
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button className="btn primary" type="submit">
            Enter the board
          </button>
        </form>

        <p className="auth-note">
          This device stays signed in until you sign out. Nothing you report is posted publicly.
        </p>
      </div>
    </div>
  );
}
