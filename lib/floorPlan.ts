// Reception floor plan, drawn in the dashboard (RSVP Responses → Floor plan).
// Positions are in a fixed 1000×700 room; a table's name is the same text guests are assigned to in
// `seating.tables`, so the plan, the RSVP "Table" column and the /table lookup always agree.

export const ROOM = { w: 1000, h: 700 } as const;

export type TableShape = "round" | "long";
/** `chairs[i]` = who sits in chair i: a guest's key, or "key+1", "key+2" for their companions ("" = empty). */
export type PlanTable = { id: string; name: string; shape: TableShape; seats: number; x: number; y: number; rot?: number; chairs?: string[] };

export const ITEM_KINDS = {
  head: { label: "Head table", w: 240, h: 56 },
  dance: { label: "Dance floor", w: 220, h: 170 },
  stage: { label: "Stage", w: 260, h: 90 },
  buffet: { label: "Buffet", w: 190, h: 50 },
  bar: { label: "Bar", w: 140, h: 50 },
  cake: { label: "Cake", w: 60, h: 60 },
  booth: { label: "Photo booth", w: 100, h: 90 },
  entrance: { label: "Entrance", w: 120, h: 24 },
  plant: { label: "Plant", w: 40, h: 40 },
} as const;
export type ItemKind = keyof typeof ITEM_KINDS;
export type PlanItem = { id: string; kind: ItemKind; label?: string; x: number; y: number; rot?: number };

export type FloorPlanData = { tables: PlanTable[]; items: PlanItem[] };

export const MIN_SEATS = 2, MAX_SEATS = 20;
export const clampSeats = (n: number) => Math.min(MAX_SEATS, Math.max(MIN_SEATS, Math.round(n) || MIN_SEATS));

/** Size of a table on the plan, without its chairs. */
export function tableSize(t: Pick<PlanTable, "shape" | "seats">) {
  if (t.shape === "round") { const r = 30 + t.seats * 2.2; return { w: r * 2, h: r * 2, r }; }
  return { w: Math.ceil(t.seats / 2) * 30 + 16, h: 50, r: 0 };
}

export const CHAIR_R = 11;

/** Chair centres around a table, relative to its centre (rotation applied), with the outward direction (ux, uy). */
export function chairSpots(t: Pick<PlanTable, "shape" | "seats" | "rot">): { x: number; y: number; ux: number; uy: number }[] {
  const s = tableSize(t);
  let out: { x: number; y: number; ux: number; uy: number }[];
  if (t.shape === "round") {
    const d = s.r + CHAIR_R + 5;
    out = Array.from({ length: t.seats }, (_, i) => {
      const a = (i / t.seats) * Math.PI * 2 - Math.PI / 2;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, ux: Math.cos(a), uy: Math.sin(a) };
    });
  } else {
    const top = Math.ceil(t.seats / 2), bottom = t.seats - top, off = s.h / 2 + CHAIR_R + 4;
    const row = (n: number, uy: number) => Array.from({ length: n }, (_, i) => ({ x: -s.w / 2 + 23 + i * 30, y: uy * off, ux: 0, uy }));
    out = [...row(top, -1), ...row(bottom, 1)];
  }
  return t.rot ? out.map((c) => ({ x: -c.y, y: c.x, ux: -c.uy, uy: c.ux })) : out;
}

/** One colour per party at a table (in seating order), so neighbours are easy to tell apart. White text reads on all. */
export const GUEST_COLORS = ["#c0603f", "#3d7c74", "#7a5ba8", "#b07d1f", "#4f74a8", "#a8486b", "#5b8a36", "#8a5a3c", "#2f6f8f", "#c0608c"];
export const guestColor = (i: number) => GUEST_COLORS[((i % GUEST_COLORS.length) + GUEST_COLORS.length) % GUEST_COLORS.length];

/** "Maria Santos" → "MS". */
export const initials = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};
/** "Maria Clara Santos" → "Maria S." */
export const shortName = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toUpperCase()}.` : p[0] ?? "";
};

/** One person in a chair: the guest, and 0 for them or 1, 2… for their companions. */
export type Sitter<G> = { g: G; extra: number; id: string };
export const sitterId = (key: string, extra: number) => (extra ? `${key}+${extra}` : key);

/**
 * Who sits in each chair of a table. Saved places (`table.chairs`) are kept while that person is still at the
 * table; everyone else fills the empty chairs in order, a party side by side where possible.
 */
export function seatMap<G extends { key: string; guests: number }>(table: Pick<PlanTable, "seats" | "chairs">, here: G[]): (Sitter<G> | null)[] {
  const people = here.flatMap((g) => Array.from({ length: Math.max(1, g.guests) }, (_, extra) => ({ g, extra, id: sitterId(g.key, extra) })));
  const byId = new Map(people.map((p) => [p.id, p]));
  const out: (Sitter<G> | null)[] = Array(table.seats).fill(null);
  const placed = new Set<string>();
  (table.chairs ?? []).slice(0, table.seats).forEach((id, i) => {
    const p = id && byId.get(id);
    if (p && !placed.has(id)) { out[i] = p; placed.add(id); }
  });
  let i = 0;
  for (const p of people) {
    if (placed.has(p.id)) continue;
    while (i < out.length && out[i]) i++;
    if (i >= out.length) break; // more people than chairs: not drawn
    out[i] = p; placed.add(p.id);
  }
  return out;
}

export const newId = () => Math.random().toString(36).slice(2, 9);

/** "Table N" with the lowest N not used yet. */
export function nextTableName(taken: string[]) {
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  let n = 1;
  while (used.has(`table ${n}`)) n++;
  return `Table ${n}`;
}

/** A free spot on a grid for a new table, away from the tables already placed. */
export function freeSpot(tables: PlanTable[]) {
  for (let y = 130; y < ROOM.h - 60; y += 140)
    for (let x = 110; x < ROOM.w - 60; x += 160)
      if (tables.every((t) => Math.hypot(t.x - x, t.y - y) > 120)) return { x, y };
  return { x: ROOM.w / 2, y: ROOM.h / 2 };
}

/** Saved plan, cleaned (bad entries dropped, values kept inside the room). */
export function normalizePlan(p: unknown): FloorPlanData {
  const o = (p && typeof p === "object" ? p : {}) as Partial<FloorPlanData>;
  const inRoom = (v: unknown, max: number) => Math.min(max, Math.max(0, Number(v) || 0));
  const tables = (Array.isArray(o.tables) ? o.tables : []).filter((t) => t && typeof t.name === "string").map((t) => ({
    id: String(t.id || newId()), name: t.name, shape: (t.shape === "long" ? "long" : "round") as TableShape,
    seats: clampSeats(t.seats), x: inRoom(t.x, ROOM.w), y: inRoom(t.y, ROOM.h), rot: t.rot ? 90 : 0,
    ...(Array.isArray(t.chairs) ? { chairs: t.chairs.slice(0, MAX_SEATS).map((c) => (typeof c === "string" ? c.slice(0, 200) : "")) } : {}),
  }));
  const items = (Array.isArray(o.items) ? o.items : []).filter((i) => i && i.kind in ITEM_KINDS).map((i) => ({
    id: String(i.id || newId()), kind: i.kind, label: typeof i.label === "string" ? i.label : undefined,
    x: inRoom(i.x, ROOM.w), y: inRoom(i.y, ROOM.h), rot: i.rot ? 90 : 0,
  }));
  return { tables, items };
}
