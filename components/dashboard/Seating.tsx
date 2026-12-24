"use client";
import { useMemo } from "react";
import { slugify } from "@/lib/wedding";

export type SeatRow = { name: string; attending: string; guests: number };

/** Who sits where, grouped by table. */
export default function Seating({ rows, tables }: { rows: SeatRow[]; tables: Record<string, string> }) {
  // one entry per attending guest (newest reply wins), grouped by table
  const { groups, unseated, seated } = useMemo(() => {
    const seen = new Set<string>();
    const by = new Map<string, { names: string[]; guests: number }>();
    const un: string[] = [];
    let n = 0;
    for (const r of rows) {
      const key = slugify(r.name);
      if (!key || seen.has(key) || r.attending !== "yes") continue;
      seen.add(key);
      const t = (tables[key] ?? "").trim();
      if (!t) { un.push(r.name); continue; }
      const g = by.get(t) ?? { names: [], guests: 0 };
      g.names.push(r.guests > 1 ? `${r.name} (+${r.guests - 1})` : r.name);
      g.guests += r.guests || 1;
      by.set(t, g);
      n++;
    }
    const sorted = [...by.entries()].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
    return { groups: sorted, unseated: un, seated: n };
  }, [rows, tables]);

  return (
    <div className="db-seating">
      <div className="db-card">
        <h3 className="db-seat-head">Tables <small>{seated} seated · {unseated.length} not yet</small></h3>
        {!groups.length && <p className="db-hint">Type a table in the “Table” column above (e.g. “Table 5” or “Family”). Guests with the same table are grouped here.</p>}
        <div className="db-seat-grid">
          {groups.map(([t, g]) => (
            <div key={t} className="db-seat-table">
              <b>{t}</b><small>{g.guests} {g.guests === 1 ? "guest" : "guests"}</small>
              <ul>{g.names.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          ))}
        </div>
        {!!unseated.length && <p className="db-hint db-seat-un"><b>No table yet:</b> {unseated.join(", ")}</p>}
      </div>
    </div>
  );
}
