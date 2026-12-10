import Link from "next/link";

export default function TopBar({ chip = "Campus pilot" }: { chip?: string }) {
  return (
    <header className="topbar">
      <Link href="/" className="wordmark">
        Trace<span>.</span>
      </Link>
      <span className="topchip">{chip}</span>
    </header>
  );
}
