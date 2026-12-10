"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/cases", label: "Cases" },
  { href: "/trust", label: "Trust" },
];

export default function Nav() {
  const path = usePathname() || "/";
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
