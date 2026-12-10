"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/cases", label: "Board" },
  { href: "/log", label: "Claims" },
  { href: "/trust", label: "Trust" },
];

/**
 * The four sections. One element, two homes: a bottom bar on a phone, links in
 * the header once there is a wide screen to put them on.
 */
export default function Nav({ compact = false }: { compact?: boolean }) {
  const path = usePathname() || "/";
  return (
    <nav className="nav" data-compact={compact ? "hide" : "show"} aria-label="Sections">
      <div className="nav-inner">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} data-active={path === l.href}>
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
