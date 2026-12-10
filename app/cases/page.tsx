"use client";

import { useEffect, useState } from "react";
import CaseRow from "@/components/CaseRow";
import { useSession } from "@/hooks/useSession";
import type { Item, Match } from "@/lib/models";
import { listItems, listMatches } from "@/lib/repositories/board-repository";
import { seedIfEmpty } from "@/lib/repositories/seed";
import { ownsItem } from "@/lib/services/session/session";

type Filter = "all" | "lost" | "found" | "mine";

export default function CasesPage() {
  const { session } = useSession();
  const [items, setItems] = useState<Item[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      setItems(await listItems());
      setMatches(await listMatches());
    })();
  }, []);

  const bestFor = (id: string) =>
    matches
      .filter((m) => (m.lostId === id || m.foundId === id) && m.score.total >= 0.62)
      .sort((a, b) => b.score.total - a.score.total)[0];

  const shown = items.filter((i) => {
    if (filter === "mine") return ownsItem(session, i);
    return filter === "all" || i.role === filter;
  });

  const mineCount = items.filter((i) => ownsItem(session, i)).length;

  return (
    <>
      <div className="board-head">
        <div>
          <p className="eyebrow">Everything on campus</p>
          <h1 className="h1 page-title">The board</h1>
          <p className="lede">Everything reported on campus, newest first.</p>
        </div>
        <div className="chips" role="group" aria-label="Filter the board">
          {(["all", "lost", "found", "mine"] as Filter[]).map((f) => (
            <button key={f} className="chip" data-on={filter === f} onClick={() => setFilter(f)}>
              {f === "all"
                ? "Everything"
                : f === "lost"
                  ? "Lost"
                  : f === "found"
                    ? "Found"
                    : `Mine (${mineCount})`}
            </button>
          ))}
        </div>
      </div>

      <div className="cases">
        {shown.map((item) => {
          const match = bestFor(item.id);
          return (
            <CaseRow
              key={item.id}
              item={item}
              mine={ownsItem(session, item)}
              matchScore={match?.score.total}
              href={match ? `/match/${match.id}` : `/case/${item.id}`}
            />
          );
        })}
        {!shown.length && (
          <p className="small">
            {filter === "mine" ? "Nothing of yours on the board yet." : "Nothing here yet."}
          </p>
        )}
      </div>
    </>
  );
}
