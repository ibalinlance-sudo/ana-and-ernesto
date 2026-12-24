"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { nameKey, type GuestEntry, type Invite } from "@/lib/wedding";
import { statusOf } from "@/lib/entourage";
import type { FloorPlanData } from "@/lib/floorPlan";
import { Section } from "./fields";
import FloorPlan from "./FloorPlan";
import Seating, { type SeatRow } from "./Seating";
import DoorQr from "./DoorQr";

const isYes = (v: unknown) => /^(y|yes|attending|accept)/i.test(String(v ?? "").trim());
const time = (s: string) => { const t = Date.parse(s); return Number.isNaN(t) ? 0 : t; };

/**
 * The Table Plan tab: the floor plan, the tables list and the door QR code. Guests are the attending replies
 * from the sheet plus approved personal invites, the same people the RSVP Responses tab counts as attending.
 */
export default function TablePlan({ connected, invites, guestList, tables, onSetTable, plan, onPlan, couple }: {
  connected: boolean; invites: Invite[]; guestList: GuestEntry[];
  tables: Record<string, string>; onSetTable: (key: string, table: string) => void;
  plan: FloorPlanData; onPlan: (p: FloorPlanData) => void; couple: string;
}) {
  const [rows, setRows] = useState<{ name: string; attending: string; guests: number; submittedAt: string }[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!connected) return;
    try {
      const res = await fetch("/api/admin/rsvps", { cache: "no-store" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not load RSVPs");
      setRows(data.rows); setErr("");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not load RSVPs"); }
  }, [connected]);
  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  // newest reply first; approved personal invites count as attending before the sheet has their row
  const lines = useMemo<SeatRow[]>(() => {
    if (!rows) return [];
    const out: SeatRow[] = [...rows].sort((a, b) => time(b.submittedAt) - time(a.submittedAt))
      .map((r) => ({ name: String(r.name ?? ""), attending: isYes(r.attending) ? "yes" : "no", guests: Number(r.guests) || 1 }));
    const replied = new Set(out.map((r) => nameKey(r.name)));
    const pax = new Map(guestList.filter((g) => g.name.trim()).map((g) => [nameKey(g.name), g.pax]));
    for (const i of invites) {
      const k = nameKey(i.name);
      if (i.name.trim() && !replied.has(k) && statusOf(i) === "approved") out.push({ name: i.name.trim(), attending: "yes", guests: pax.get(k) || 1 });
    }
    return out;
  }, [rows, invites, guestList]);

  return (
    <Section id="tables" title="Table Plan" desc="Arrange the reception: add tables and chairs, drag them into place and seat your attending guests. Tables chosen here show in the RSVP Responses “Table” column, and guests find theirs at /table.">
      {!connected && <p className="db-hint">Connect your Google Sheet to load the guests who said yes.</p>}
      {err && <p className="db-status-err">{err} <button className="db-btn" onClick={load}>Try again</button></p>}
      {connected && !rows && !err && <p className="db-hint">Loading guests…</p>}
      <FloorPlan rows={lines} tables={tables} onSetTable={onSetTable} plan={plan} onPlan={onPlan} />
      {rows && <Seating rows={lines} tables={tables} />}
      <DoorQr couple={couple} origin={typeof window !== "undefined" ? window.location.origin : ""} />
    </Section>
  );
}
