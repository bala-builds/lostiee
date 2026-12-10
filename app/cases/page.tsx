"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import CaseRow from "@/components/CaseRow";
import type { Item, Match } from "@/lib/models";
import { listItems, listMatches } from "@/lib/repositories/board-repository";
import { seedIfEmpty } from "@/lib/repositories/seed";

type Filter = "all" | "lost" | "found";

export default function CasesPage() {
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

  const shown = items.filter((i) => filter === "all" || i.role === filter);

  return (
    <>
      <TopBar />
      <h1 className="h1" style={{ fontSize: 34, marginTop: 18 }}>
        The board
      </h1>
      <p className="lede">Everything reported on campus, newest first.</p>

      <div className="chips" style={{ marginBottom: 18 }}>
        {(["all", "lost", "found"] as Filter[]).map((f) => (
          <button key={f} className="chip" data-on={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "Everything" : f === "lost" ? "Lost" : "Found"}
          </button>
        ))}
      </div>

      <div className="cases">
        {shown.map((item) => {
          const match = bestFor(item.id);
          return (
            <CaseRow
              key={item.id}
              item={item}
              matchScore={match?.score.total}
              href={match ? `/match/${match.id}` : `/case/${item.id}`}
            />
          );
        })}
        {!shown.length && <p className="small">Nothing here yet.</p>}
      </div>
    </>
  );
}
