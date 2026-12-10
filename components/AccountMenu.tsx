"use client";

import { useState } from "react";
import { useSession } from "@/hooks/useSession";
import { initials } from "@/lib/services/session/session";

/**
 * Who is signed in, and the way out.
 *
 * On a phone it is a small round chip that opens a card; the name is spelled
 * out beside it once there is room for it.
 */
export default function AccountMenu() {
  const { session, signOut } = useSession();
  const [open, setOpen] = useState(false);
  if (!session) return null;

  return (
    <div className="account">
      <button
        type="button"
        className="account-btn"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Signed in as ${session.name}. Open account menu`}
      >
        <span className="avatar" aria-hidden="true">
          {initials(session.name)}
        </span>
        <span className="account-name">{session.name}</span>
      </button>

      {open && (
        <div className="account-pop" role="menu">
          <p className="who">{session.name}</p>
          <p className="handle mono">{session.handle}</p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
