import Link from "next/link";
import type { Item } from "@/lib/models";
import { timeAgo } from "@/lib/format";
import { photoSrc } from "@/lib/services/photos/src";

/**
 * One report as a card on the board: which way it went, what it is, where and
 * when, and whether it belongs to whoever is reading.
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
  return (
    <Link href={to} className="case">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="thumb" src={photoSrc(item)} alt="" />
      <div className="case-body">
        <div className="case-eyebrow">
          <span className={item.role === "found" ? "role found" : "role"}>{item.role}</span>
          {mine && <span className="badge mine">yours</span>}
        </div>
        <div className="case-title">{item.title}</div>
        <div className="case-meta">
          <span>
            {item.placeLabel} · {timeAgo(item.occurredAt)}
          </span>
          {matchScore !== undefined && <span className="badge match">{Math.round(matchScore * 100)}%</span>}
        </div>
      </div>
      <span className="case-go">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          aria-hidden="true"
        >
          <path d="M5 12h13M12 5l7 7-7 7" />
        </svg>
      </span>
    </Link>
  );
}
