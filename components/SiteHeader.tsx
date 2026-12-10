"use client";

import Link from "next/link";
import AccountMenu from "@/components/AccountMenu";
import Nav from "@/components/Nav";

/** The mark: a magnifier on a rounded square, the same glyph as the app icon. */
function Mark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15.4 15.4L20 20" />
      </svg>
    </span>
  );
}

/**
 * The bar at the top of every screen: the wordmark, the sections, and whoever
 * is signed in. It sticks, so the way out is never more than a tap away.
 */
export default function SiteHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="site-head">
      <div className="site-head-inner">
        <Link href="/" className="brand" aria-label="Trace, home">
          <Mark />
          <span className="brand-name">
            Trace<span>.</span>
          </span>
        </Link>
        <Nav compact={compact} />
        <AccountMenu />
      </div>
    </header>
  );
}
