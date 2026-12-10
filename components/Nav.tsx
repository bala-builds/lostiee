"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/cases", label: "Board" },
  { href: "/log", label: "Claims" },
  { href: "/trust", label: "Trust" },
];

export default function Nav() {
  const path = usePathname() || "/";
  // the verification screen owns the bottom of the screen for its composer
  if (path.startsWith("/verify")) return null;
  // the fifty variant demos are self-contained apps with their own chrome
  if (path === "/v" || path.startsWith("/v/")) return null;
  return (
    <nav className="nav">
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
