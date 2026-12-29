// The RSVP guest list (search mode): each invited name with the seats reserved for them. Server-only: lib/wedding.ts
// strips it before content reaches the browser (forClient), and guests find themselves through /api/rsvp.
import type { GuestEntry } from "./wedding";

export const guestList: GuestEntry[] = [
  // { name: "Juan Dela Cruz", pax: 2 },
];
