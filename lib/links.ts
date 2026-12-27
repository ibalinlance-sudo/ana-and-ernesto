// Extra links to the invitation (/inviteOne, /inviteTwo, …), each showing its own choice of sections.
// Made in the dashboard (Custom Links); opened by app/[link]/page.tsx.
export type PageLink = {
  slug: string;
  /** sections left out */
  hidden: string[];
  /** its own order of the sections (empty = as on the main page) */
  order?: string[];
  /** invited to one part of the day only (empty = both) */
  only?: "ceremony" | "reception";
  /** how guests reply here (empty = as on the main page) */
  rsvp?: "input" | "search";
  /** things left out inside the sections, see sectionParts in lib/linkContent.ts */
  off?: string[];
  /** things shown here even when they are switched off on the main page (same keys as `off`) */
  on?: string[];
};

/** Does this link show that part? Its own choice wins; otherwise as on the main page. */
export const showsPart = (l: PageLink, key: string, site: boolean) => (l.on?.includes(key) ? true : l.off?.includes(key) ? false : site);
/** The link with those parts switched on or off. */
export const withParts = (l: PageLink, keys: string[], show: boolean): PageLink => {
  const rest = (list: string[] | undefined) => (list ?? []).filter((k) => !keys.includes(k));
  return { ...l, on: show ? [...rest(l.on), ...keys] : rest(l.on), off: show ? rest(l.off) : [...rest(l.off), ...keys] };
};

// addresses that are already pages of the site
const RESERVED = new Set(["dashboard", "invites", "table", "api", "_next"]);
const VALID = /^[a-z0-9_-]{1,60}$/i;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** What is typed in the address box, kept to characters that are safe in a link. */
export const cleanSlug = (s: string) => s.normalize("NFD").replace(/\s+/g, "-").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60);

/** Why a link can't work, or "" when it is fine. */
export function linkProblem(links: PageLink[], i: number): string {
  const slug = links[i].slug;
  if (!slug) return "Type an address for this link.";
  if (!VALID.test(slug)) return "Use only letters, numbers and dashes.";
  if (RESERVED.has(slug.toLowerCase())) return `/${slug} is already a page of the site. Choose another address.`;
  if (links.some((l, k) => k < i && same(l.slug, slug))) return `/${slug} is already used by another link.`;
  return "";
}

const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
/** The next free address: inviteOne, inviteTwo, … inviteTen, invite11, … */
export function nextSlug(links: PageLink[]): string {
  for (let i = 0; ; i++) {
    const slug = `invite${WORDS[i] ?? i + 1}`;
    if (!links.some((l) => same(l.slug, slug))) return slug;
  }
}

/** The link behind an address (capital letters don't matter). */
export function findLink(links: PageLink[] | undefined, slug: string): PageLink | undefined {
  if (!VALID.test(slug) || RESERVED.has(slug.toLowerCase())) return undefined;
  return (links ?? []).find((l) => typeof l?.slug === "string" && same(l.slug, slug));
}
