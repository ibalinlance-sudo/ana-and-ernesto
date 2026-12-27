import { unstable_cache } from "next/cache";
import { appsScriptConfigured, scriptPost } from "./appsScript";
import { getContent } from "./content";
import { contentFor } from "./linkContent";

export const WISHES_TAG = "wishes";
export type Wish = { id: string; name: string; message: string };

type Row = { submittedAt: string; name: string; message: string; attending?: string; guests?: number };

// RSVP rows are read with the admin secret on the server; only the guest's name and message leave it.
export const loadRows = unstable_cache(
  async (): Promise<Row[]> => {
    const res = await scriptPost("rsvps");
    return res.ok && Array.isArray(res.rows) ? (res.rows as Row[]) : [];
  },
  ["rsvp-rows"],
  { revalidate: 60, tags: [WISHES_TAG] }
);

const fullName = (name: string) => String(name || "").trim().replace(/\s+/g, " ") || "A guest";

export async function getWishes(link?: string | null): Promise<Wish[]> {
  if (!appsScriptConfigured()) return [];
  const content = contentFor(await getContent(), link);
  if (content.rsvp.showWishes === false) return [];
  const hidden = new Set(content.rsvp.hiddenWishes ?? []);
  try {
    const rows = await loadRows();
    return rows
      .filter((r) => String(r.message || "").trim() && !hidden.has(String(r.submittedAt)))
      .reverse()
      .slice(0, 80)
      .map((r) => ({ id: String(r.submittedAt), name: fullName(r.name), message: String(r.message).trim().slice(0, 500) }));
  } catch (e) {
    console.error("Could not load wishes", e);
    return [];
  }
}
