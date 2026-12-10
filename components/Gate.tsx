"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import SignIn from "@/components/SignIn";
import { useSession } from "@/hooks/useSession";

/**
 * The door to the app.
 *
 * Nothing renders until this device says who is holding it, which is what keeps
 * one person's reports out of the next person's hands on a shared browser.
 * Signing out drops straight back to the sign-in screen.
 */
export default function Gate({ children }: { children: ReactNode }) {
  const { session, ready, signIn } = useSession();
  const path = usePathname() || "/";
  // The individual demos are standalone, but the gallery that lists them is
  // part of the app, so it keeps the shared header and footer.
  const demo = path.startsWith("/v/");
  const focused = path.startsWith("/verify");

  if (!ready) return <div className="shell" aria-busy="true" />;

  if (!session) {
    return (
      <div className="shell">
        <SignIn onSignIn={signIn} />
      </div>
    );
  }

  return (
    <>
      {!demo && <SiteHeader compact={focused} />}
      <div className="shell">{children}</div>
      {!demo && (
        <footer className="site-foot">
          <b>Trace</b> · the lost and found detective · a campus pilot
        </footer>
      )}
    </>
  );
}
