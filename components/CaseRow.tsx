import Link from "next/link";
import type { Item } from "@/lib/types";
import { timeAgo } from "@/lib/format";

export default function CaseRow({
  item,
  matchScore,
  href,
}: {
  item: Item;
  matchScore?: number;
  href?: string;
}) {
  const to = href ?? `/case/${item.id}`;
  return (
    <Link href={to} className="case">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="thumb" src={item.photo} alt="" />
      <div className="case-body">
        <div className="case-title">{item.title}</div>
        <div className="case-meta">
          <span className={item.role === "found" ? "role found" : "role"}>{item.role}</span>
          {item.placeLabel} · {timeAgo(item.occurredAt)}
        </div>
      </div>
      {matchScore !== undefined && (
        <span className="badge match">{Math.round(matchScore * 100)}%</span>
      )}
    </Link>
  );
}
