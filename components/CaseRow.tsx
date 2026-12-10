import Link from "next/link";
import type { Item } from "@/lib/models";
import { timeAgo } from "@/lib/format";
import Photo from "@/components/Photo";

/**
 * One report as a card on the board: the photo, which way it went, what it is,
 * where and when, and whether it belongs to whoever is reading.
 */
export default function CaseRow({
  item,
  matchScore,
  href,
  mine = false,
}: {
  item: Item;
  matchScore?: number;
  href?: string;
  mine?: boolean;
}) {
  const to = href ?? `/case/${item.id}`;
  const matched = matchScore !== undefined && matchScore >= 0.62;
  return (
    <Link href={to} className="case" data-matched={matched}>
      <div className="case-media">
        <Photo item={item} className="thumb" />
        <span className={item.role === "found" ? "role-pill found" : "role-pill"}>{item.role}</span>
        {mine && <span className="role-pill yours">yours</span>}
      </div>
      <div className="case-body">
        <p className="case-title">{item.title}</p>
        <p className="case-meta">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" />
            <circle cx="12" cy="10" r="2.6" />
          </svg>
          <span>{item.placeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{timeAgo(item.occurredAt)}</span>
        </p>
        <div className="case-foot">
          {matched ? (
            <span className="badge match">{Math.round((matchScore ?? 0) * 100)}% match</span>
          ) : (
            <span className="tiny">Open the case</span>
          )}
          <span className="case-go" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
