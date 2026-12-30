import { DEFAULT_ORDER } from "./sections";
import type { PageLink } from "./links";
import type { Backgrounds } from "./backgrounds";
import type { CustomFont, FontRole, Sizes } from "./theme";
import type { PlanItem, PlanTable } from "./floorPlan";
import { LINER_DEFAULT, type CornerArt, type CornerPicture, type EnvFill, type EnvPicture, type DecorSpot } from "./opening";
// ─────────────────────────────────────────────────────────────
//  ALL INVITATION CONTENT LIVES HERE — edit this file per client.
// ─────────────────────────────────────────────────────────────

export const defaultWedding = {
  // Ana's 70th birthday and Ana & Ernesto's 50th wedding anniversary. `groom` / `bride` are just the template's names for
  // the first and second person: the site writes them in this order everywhere, as the lettering does ("Ana and Ernesto").
  groom: "Ana",
  bride: "Ernesto",
  groomFull: "Ana",
  brideFull: "Ernesto",
  monogram: ["A", "E"] as [string, string],
  monogramImage: "/monogram/monogram-web.png", // the AE monogram in gold (from monogram.png); used as a CSS mask, or as is
  // the couple's names as lettering (from "couples name.png"); "" = typed names instead
  nameImage: "/monogram/couple-name.webp",
  // ivory lettering for dark photos; "" = nameImage
  nameImageLight: "/monogram/couple-name-light.webp",
  hashtag: "", // "" hides it

  // The celebration itself: cover and invitation wording
  celebration: {
    name: "A Celebration of Life & Love",
    cordially: "You’re cordially invited to",
    heading: "A Celebration of",
    title: "Life & Love",
    honoring: "Honoring",
    tagline: "70 Years of Grace • 50 Years of Forever",
    milestones: [
      { whose: "Ana’s", number: "70", label: "Birthday" },
      { whose: "Their", number: "50", label: "Golden Wedding Anniversary" },
    ] as { whose: string; number: string; label: string }[],
    message: "With hearts filled with gratitude and joy, we invite you to share in this special celebration of a life well lived and a love that has endured for fifty golden years.",
    invited: "You’re Invited!",
    intro: "With hearts filled with gratitude and joy, we cordially invite you to celebrate two beautiful milestones in the lives of",
    first: "Ana",
    firstNote: "as she marks her 70th birthday",
    together: "and together with her beloved husband,",
    second: "Ernesto",
    secondNote: "as they celebrate 50 golden years of love, marriage, and togetherness.",
    subtitle: "Seventy years of grace for Ana",
    anniversary: "Fifty years of forever with Ernesto",
    saveTheDate: "Your presence will make this celebration even more meaningful as we gather with family and friends to share in this momentous occasion.",
  },

  // ISO date with Philippine timezone offset (+08:00). The weekday shown on the site is worked out from it.
  dateISO: "2027-01-30T10:00:00+08:00",
  dateLabel: "January 30, 2027",
  endISO: "", // end of the celebration, when known (for search engines' event listing)

  meta: {
    siteUrl: "", // the live site's address, filled in by itself when the live dashboard saves (for the invitation's QR code)
    title: "A Celebration of Life & Love · Ana & Ernesto · January 30, 2027",
    description: "70 Years of Grace • 50 Years of Forever. You’re cordially invited to celebrate Ana’s 70th birthday and Ana & Ernesto’s 50th wedding anniversary on January 30, 2027, 10:00 AM at The Village Royale - Bued, Calasiao, Pangasinan.",
    // link preview shown in Messenger, Viber, WhatsApp, iMessage… (made from og/LinkPreview.png by `pnpm images`; a new file name makes apps fetch it fresh)
    image: "/og/ana-ernesto-preview.jpg",
    imageWidth: 1200, // the real size of the picture above, sent with the preview so apps can lay it out before loading it
    imageHeight: 630,
  },

  // Background music: starts as the page loads, or at the first tap where the browser blocks sound until then; loops
  music: "/audio/Kahit%20Maputi%20Na%20Ang%20Buhok%20Ko%20-%20Moira%20Dela%20Torre%20The%20Hows%20of%20Us%20OST%20(Music%20Video)%20(mp3cut.net).mp3",

  // Ceremony and reception at the same venue: components/Venues.tsx shows one "Ceremony & Reception" card.
  ceremony: {
    label: "Ceremony",
    name: "The Village Royale - Bued",
    address: "Calasiao, Pangasinan",
    time: "10:00 AM",
    image: "ceremony",
    images: [] as string[],
    mapUrl: "https://www.google.com/maps/search/?api=1&query=The+Village+Royale+Bued+Calasiao+Pangasinan",
    wazeUrl: "https://waze.com/ul?q=The%20Village%20Royale%20Bued%20Calasiao%20Pangasinan&navigate=yes", // "" = no Waze button
  },
  reception: {
    label: "Reception",
    name: "The Village Royale - Bued",
    address: "Calasiao, Pangasinan",
    time: "10:00 AM",
    image: "reception",
    images: [] as string[],
    mapUrl: "https://www.google.com/maps/search/?api=1&query=The+Village+Royale+Bued+Calasiao+Pangasinan",
    wazeUrl: "https://waze.com/ul?q=The%20Village%20Royale%20Bued%20Calasiao%20Pangasinan&navigate=yes", // "" = no Waze button
  },

  // Save the Date film (YouTube), shown right after the calendar. Paste any YouTube link in the dashboard.
  // thumbnail: picture shown before playing (empty = YouTube's own thumbnail)
  video: {
    url: "https://youtu.be/Jn64yPt9rew", // "" hides the section
    thumbnail: "/images/landscape/couples%20(1).webp",
    eyebrow: "A little film for you",
    title: "Our Golden",
  },

  // Love story timeline (after the video). Each chapter: when, title, text and a photo. Edit in the dashboard.
  loveStory: {
    eyebrow: "Our love story",
    title: "Fifty Years of Forever",
    intro: "",
    chapters: [] as StoryChapter[], // the section appears once there is a chapter
  },

  // Order of the day (edit times in the dashboard)
  // (the programme is not set yet: the section appears once there is an item, e.g. { time: "10:00 AM", label: "Ceremony" })
  schedule: [] as { time: string; label: string; place?: string; note?: string; icon?: string }[], // place = location; icon: picked from the label (lib/timeline.ts), or name one

  // Where to Stay: recommended hotels for out-of-town guests (the section hides itself when the list is empty)
  accommodation: {
    eyebrow: "For Our Out-of-Town Guests",
    title: "Where to Stay",
    intro: "",
    note: "",
    hotels: [] as Hotel[],
  },

  // "Explore": sights near the venue, for guests staying a day or two.
  explore: {
    eyebrow: "While You’re in Town",
    title: "Explore Pangasinan",
    intro: "Staying a little longer? Here are a few places we love nearby.",
    spots: [] as Spot[],
  },

  // Guest attire color palette
  motif: [
    { name: "Ivory", hex: "#F6E9D9" },
    { name: "Champagne", hex: "#F5E5C5" },
    { name: "Beige", hex: "#D8B997" },
    { name: "Taupe", hex: "#B69477" },
    { name: "Gold", hex: "#EFD084" },
    { name: "Mocha", hex: "#7C5430" },
  ],

  dressCode: {
    subtitle: "Formal & Elegant Attire", // under the title; "" = none
    guideImage: "", // one attire illustration under the banner; "" = none
    showGuide: true,
    kind: "", // heading above the color circles; "" = none
    showMotif: true, // the color circles
    // one item per line = a bulleted list; a line in CAPITALS = its heading. "" = none
    intro:
      "To complement the grandeur of this milestone celebration, guests are kindly requested to observe the designated color palette.",
    closing: "Thank you for being part of our Golden Celebration!", // under the color circles; "" = none
    showGroups: false,
    layout: "cards" as "cards" | "accordion", // cards: every look shown at once; accordion: tap a title to open it
    groups: [] as DressGroup[],
  },

  // Personal letter shown when the link has ?to=<slug> (slug = full name, lowercased, dashes).
  // See /invites for every guest's personal link. The Entourage section is built from the invites
  // (role → group) and shows only Approved people.
  letter: {
    lines: [
      "As we look back on seventy years of grace and fifty years of forever, we keep thinking about the people who have loved us and walked with us along the way.",
      "You are one of them.",
    ],
    // a short paragraph for each kind of role, shown just before the question ({nickname} works here too)
    notes: {
      sponsors: "Our celebration would not be complete without you.",
      honor: "Our celebration would not be complete without you.",
      squad: "Our celebration would not be complete without you.",
      little: "We have a very special part for you in our celebration.",
      special: "You hold a special place in our hearts, and we would be honored to have you take part in our celebration.",
    },
    signoff: "With love,",
    // message the dashboard pre-fills when you share someone's link. {nickname} {name} {role} {couple} {link}
    shareMessage:
      "Hi {nickname}! 💌\n\n{couple} have a special question for you. Open your personal invitation here:\n{link}",
  },
  // Roles you add in the dashboard (Personal Invites → Roles), each with its own heading in the Entourage.
  // label = heading on the site, ask = the "Will you be …?" text. e.g. { label: "Candle Sponsors", ask: "our candle sponsor" }
  customRoles: [
    { label: "Seven Rhythms of Celebration", ask: "one of our Seven Rhythms of Celebration" },
    { label: "Seven Toasts of Gratitude", ask: "one of our Seven Toasts of Gratitude" },
    { label: "Seven Symbolic Gifts of Love", ask: "one of our Seven Symbolic Gifts of Love" },
  ] as CustomRole[],
  // Your own wording for the built-in Entourage headings (dashboard → Entourage), e.g. { flowerGirls: "Little Angels" }.
  // Missing or "" = the usual heading. Keys: see HEADINGS in lib/entourage.ts, or a bearer title ("Ring Bearer").
  entourageLabels: {} as Record<string, string>,
  // the heading over the approved people, and the line under it ("" = none)
  entourageTitle: "Our Circle of Love",
  entourageFamilies: "70 Years of Grace • 50 Years of Forever",
  // The approved Entourage. The "Invites" tab of the Google Sheet (lib/content.ts) wins as soon as it has anyone in it;
  // while it is empty, this list is shown.
  invites: [
    { name: "Rolly Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Renan Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Nelson Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Ronald Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Reynaldo Ranchez", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Charles Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Ernesto Sicat", nickname: "", role: "Seven Rhythms of Celebration", status: "approved" },
    { name: "Laiza Ramos", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Sinamar Sicat", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Janet Sicat", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Joyce Sicat", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Jorie Ann Sicat", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Maraiza Alexis Ramos", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Annika Sicat", nickname: "", role: "Seven Toasts of Gratitude", status: "approved" },
    { name: "Estrellita Sicat Lopez", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Elisabeth Sicat", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Arsenia Caoile", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Adoracion Caoile", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Clarissa Caoile", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Sofia Artiaga", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
    { name: "Lilian Bauzon", nickname: "", role: "Seven Symbolic Gifts of Love", status: "approved" },
  ] as Invite[],
  // Shown under the Entourage, each person with their part (not personal invites: some also have a role above).
  crew: [] as CrewGroup[],

  invitation:
    "A day of cherished memories, timeless love, and heartfelt thanksgiving awaits as we honor a lifetime of blessings and a love story that has gracefully stood the test of time.",

  rsvp: {
    deadline: "", // e.g. "January 15, 2027"; "" = no "kindly reply by" line
    message:
      "Your presence will make this celebration even more meaningful. Kindly let us know if you can join us.",
    maxGuests: 1,
    // "input": guests type their own name. "search": guests find their name in the guest list
    // (lib/guests.ts, or the list saved in the dashboard) and confirm pax, phone number and message. The list never reaches the browser.
    mode: "input" as RsvpMode,
    guestList: [] as GuestEntry[], // empty here on purpose: lib/content.ts fills it in on the server from lib/guests.ts
    // false: Entourage members also find themselves in the RSVP search (they are on the guest list with their seats)
    entourageReplyByLink: false,
    // wishes wall below the RSVP: guests' messages, newest first
    showWishes: true,
    hiddenWishes: [] as string[], // submittedAt of messages hidden from the dashboard
  },

  // Reception seating, set in the dashboard (RSVP Responses). Guests look themselves up at /table
  // (the QR code at the venue door). Keyed by the guest's name, slugified, so a re-sent RSVP keeps its table.
  seating: {
    tables: {} as Record<string, string>,
    // the floor plan drawn in the dashboard (lib/floorPlan.ts); table names match the values above
    plan: { tables: [] as PlanTable[], items: [] as PlanItem[] },
    note: "Our ushers will be happy to help you find your seat.",
  },

  // "FAQs" (the reminders section): a row of small photos, then the questions as cards. Edit them in the dashboard (Reminders).
  reminders: {
    title: "Everything You Need to Know",
    intro: "A few answers, so that all of us may simply be present and enjoy the day together.",
    photos: [
      "/images/portrait/couples%20(17).webp", "/images/portrait/couples%20(15).webp", "/images/portrait/couples%20(10).webp",
    ] as string[],
    items: [
      { title: "What are we celebrating?", text: "Two beautiful milestones: Ana’s 70th birthday, and Ana and Ernesto’s 50th wedding anniversary." },
      { title: "When is the celebration?", text: "January 30, 2027 at 10:00 AM." },
      { title: "Where will it be held?", text: "The ceremony and reception will both be at The Village Royale - Bued, Calasiao, Pangasinan." },
      { title: "What should I wear?", text: "Formal and elegant attire in our color palette: ivory, champagne, beige, taupe, gold or mocha." },
      { title: "How do I let you know I’m coming?", text: "Tap “Respond Now” in the RSVP section, type your name and send your answer." },
    ] as { title: string; text: string }[],
  },

  thanks: {
    title: ["Thank You,", "from the bottom of our hearts."],
    body:
      "Thank you for being part of our Golden Celebration! Your presence will make this celebration even more meaningful.",
  },

  gifts: {
    intro: "", // a gift note; "" with no accounts = the section stays off
    // accountNumber may be masked ("****7060"): it is then shown as is, without a "Copy number" button
    accounts: [] as { bank: string; accountName: string; accountNumber: string; qr: string }[], // account cards appear once one is added
  },

  // Wedding playlist: a few favourite songs (YouTube links). Playing one pauses the background song; pausing or
  // stopping the playlist lets the background song carry on. The section hides itself until a valid link is added.
  playlist: {
    intro: "A few of the love songs that carried us here. Press play — the background music will wait for you.",
    songs: [
    ] as { title: string; artist: string; url: string }[],
  },

  // Snap & Share: page QR, share buttons and guest photo uploads (saved privately to a "Guest Photos" Drive folder).
  // albumUrl (optional): a shared album link (Google Photos / Drive) shown as "Open the shared album".
  // Snap & Share section. Each part can be switched off in the dashboard (Photos & Video → Snap & Share).
  snap: {
    eyebrow: "Snap & Share",
    title: "Capture the Moments",
    intro: "Scan to open our invitation, share it with family and friends, and send us the photos you take on our day.",
    albumUrl: "",
    scan: true, // QR code + "Save QR"
    share: true, // share buttons, copy link, hashtag
    uploads: true, // guests send their photos
  },

  // "Shared Moments": photos guests sent from Snap & Share, shown on the site (dashboard → Snap & Share).
  // The section appears on its own as soon as there is a guest photo to show (and stays away while there is none).
  moments: {
    enabled: true, // false = never on the site
    approval: false, // true = only photos marked "Show" appear; false = every upload appears unless marked "Hide"
    eyebrow: "From our guests",
    title: "Shared Moments",
    intro: "Our day through your eyes — thank you for every photo you sent us.",
    count: "{n} photos shared", // the little badge under the intro ({n} = number of photos; empty = hidden)
    byLabel: "Shared by", // above the guest's name on each print (empty = just the name)
    cta: "Share your photos", // button under the wall, to Snap & Share's upload (empty = no button)
  },

  // Page layout: order of the sections between the hero and the footer, and which are switched off.
  layout: {
    order: [...DEFAULT_ORDER] as string[],
    hidden: ["explore"] as string[], // Explore: no places listed for this wedding
    // sections left out on personal invite links (?to=…). RSVP by default: their Yes/No on the letter is their reply.
    inviteHidden: ["rsvp"] as string[],
  },

  // Extra links (dashboard → Custom Links): /inviteOne, /inviteTwo, … each with its own hidden sections.
  links: [] as PageLink[],

  // Fonts & colours (dashboard → Fonts & Colors). Empty = the original design. See lib/theme.ts.
  theme: {
    fonts: { display: "", body: "", script: "" } as Partial<Record<FontRole, string>>,
    customFonts: [] as CustomFont[],
    colors: {} as Record<string, string>,
    sizes: {} as Sizes, // text sizes per part of the site, in % (Fonts & Colors → Text sizes)
  },

  // Background colour and pattern per section (dashboard → Banners & Backgrounds). None = the original design. See lib/backgrounds.ts.
  backgrounds: {} as Backgrounds,

  // Opening screen (the envelope). Dashboard → Opening. Names, date, time and venue come from the other tabs.
  opening: {
    eyebrow: "A Celebration of Life & Love",
    hint: "Tap the seal to open your invitation",
    invited: "You are invited",
    to: "to a celebration of life & love",
    showTime: true,
    showVenue: true,
    // lower part of the card (seen while it is drawn out, and when it pops up on "View Invitation")
    cardNote: "Ceremony & Reception", // the line under the ornament on the envelope's card
    showReception: false,
    cardClosing: "We can't wait to celebrate with you",
    showHashtag: true,
    button: "View Invitation",
    countdown: true,
    countText: "to go", // "48 days to go"
    todayText: "Today is the day",
    // handwritten captions on the 12 collage prints (only the polaroids — 1, 3, 5, 7, 8, 10, 12 — show one)
    captions: ["70 years of grace", "", "50 years", "", "forever", "", "Ana", "Ernesto", "", "♡", "", "01 · 30 · 27"] as string[],
    bouquet: "/decoration/bottom-left.webp", // transparent image over an envelope corner; "" = none (see BOUQUETS in lib/opening.ts)
    bouquetSide: "left" as "left" | "right",
    seal: "/monogram/seal.webp", // gold AE wax seal (cracks in two on opening); "" = the drawn seal stamped with monogram-web.png
    dust: true, // floating golden specks
    // decorations in the corners and at the sides of the scene (src "" = none); `sides` false hides the side ones
    corners: {
      "top-left": { src: "/decoration/top-left.webp", from: "top-left", mirror: false },
      "top-right": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
      "bottom-left": { src: "/decoration/bottom-left.webp", from: "bottom-left", mirror: false },
      "bottom-right": { src: "/decoration/bottom-right.webp", from: "bottom-right", mirror: false },
      "side-left": { src: "/decoration/bottom-left.webp", from: "bottom-left", mirror: false },
      "side-left-leaf": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
      "side-right": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
    } as Record<DecorSpot, CornerArt>,
    cornerSize: 100, // %
    sides: false,
    cornerPictures: [] as CornerPicture[], // uploaded in the dashboard
    // pattern inside the envelope (liner) and printed on its outside; pictures uploaded for either are kept in `pictures`
    liner: { src: LINER_DEFAULT, mode: "tile", size: 210, ratio: 1, strength: 100 } as EnvFill,
    paper: { src: "", mode: "cover", size: 100, ratio: 1, strength: 60 } as EnvFill,
    pictures: [] as EnvPicture[],
    colors: {} as Record<string, string>, // envelope / liner / seal colours, see lib/opening.ts ({} = original)
  },

  // Every photo on the site. Local defaults live in /public/images; dashboard uploads become /api/photo/<driveId>.
  // m = portrait crop for phones, d = landscape crop for desktop (either may be missing).
  photos: {
    slots: {
      hero: { m: "/images/hero-m.webp", d: "/images/hero-d.webp" },
      savedate: { m: "/images/savedate-m.webp", d: "/images/savedate-d.webp" },
      ceremony: { d: "/images/ceremony-d.webp" },
      reception: { d: "/images/reception-d.webp" },
      schedule: { d: "/images/landscape/couples%20(7).webp" }, // Order of the Day banner
      playlist: { m: "/images/portrait/couples%20(26).webp" }, // Wedding Playlist banner
      stay: { d: "/images/landscape/couples%20(8).webp" }, // landscape on phones too
      dresscode: { m: "/images/dresscode-m.webp", d: "/images/dresscode-d.webp" },
      entourage: { m: "/images/entourage-m.webp", d: "/images/entourage-d.webp" },
      rsvp: { m: "/images/rsvp-m.webp", d: "/images/rsvp-d.webp" },
      thanks: { m: "/images/thanks-m.webp", d: "/images/thanks-d.webp" },
      card: { d: "/images/card-d.webp" },
      // photos fanned out of the envelope, either side of the card (opening screen)
      envLeft: { m: "/images/portrait/couples%20(17).webp" },
      envRight: { m: "/images/portrait/couples%20(10).webp" },
      envCenter: { m: "/images/portrait/couples%20(16).webp" },
    } as Record<PhotoSlotKey, PhotoSlot>,
    // Save the Date top photo on phones: crossfades through these portrait photos (empty = use the slot above)
    savedateSlides: [
      "/images/portrait/couples%20(11).webp",
      "/images/portrait/couples%20(26).webp",
      "/images/portrait/couples%20(25).webp",
    ] as string[],
    gallery: [
      "/images/g1-m.webp", "/images/g2-d.webp", "/images/g3-m.webp", "/images/g4-d.webp",
      "/images/g5-m.webp", "/images/g6-d.webp", "/images/g7-m.webp", "/images/g8-d.webp",
      "/images/g9-m.webp", "/images/g10-d.webp", "/images/g11-m.webp", "/images/g12-d.webp",
    ] as string[],
    // hero background slideshow (crossfades in a loop); phone = portrait, computer = landscape.
    // Photos used in Save the Date are skipped automatically (components/Hero.tsx).
    heroSlides: [
      { m: "/images/hero-m.webp", d: "/images/hero-d.webp" },
      { m: "/images/portrait/couples%20(15).webp", d: "/images/landscape/couples%20(2).webp" },
      { m: "/images/portrait/couples%20(26).webp", d: "/images/landscape/couples%20(3).webp" },
    ] as { m?: string; d?: string }[],
    // opening-screen collage: exactly 12 prints (positions are fixed in CSS .c1 … .c12)
    collage: Array.from({ length: 12 }, (_, i) => `/images/c${i + 1}.webp`) as string[],
  },
};

export type PhotoSlot = { m?: string; d?: string };
/** A recommended place to stay (Where to Stay section). credit/creditUrl: photo attribution, shown on the card. */
export type Hotel = {
  name: string; address: string; mapUrl: string; note?: string; images: string[]; credit?: string; creditUrl?: string; hidden?: boolean;
  wazeUrl?: string; bookingCode?: string; phone?: string; phoneLabel?: string; // booking code: tap to copy; phone: tap to call
};
/** A place worth visiting near the venues (Explore section). credit/creditUrl: photo attribution, shown on the card. */
export type Spot = { name: string; kind?: string; distance?: string; address?: string; note?: string; images: string[]; mapUrl?: string; credit?: string; creditUrl?: string; hidden?: boolean };
/** One dropdown in the Dress Code section (Principal Sponsors, Guests, …). */
export type DressGroup = { title: string; gentlemen: string; ladies: string; colors: string[]; note?: string; image?: string; hidden?: boolean };
/** images: more photos for the chapter, shown after `image` (the frame turns through them gently). */
export type StoryChapter = { when: string; title: string; text: string; image: string; images?: string[]; side?: "auto" | "left" | "right" };
/** Which side a chapter's photo sits on: alternating, unless the chapter sets it. */
export const photoSide = (c: StoryChapter, i: number): "left" | "right" =>
  c.side === "left" || c.side === "right" ? c.side : i % 2 ? "right" : "left";
export type RsvpMode = "input" | "search";
/** A name the couple encoded for the RSVP search, with the number of seats reserved for them. */
export type GuestEntry = { name: string; pax: number };
export type InviteStatus = "pending" | "approved" | "declined";
export type CustomRole = { label: string; ask: string };
/** People listed under the Entourage with their part (singers, musicians, coordinators). */
export type CrewGroup = { title: string; people: { name: string; part?: string }[] };
export type Invite = { name: string; nickname: string; role: string; status?: InviteStatus; respondedAt?: string };
export const photoSlotInfo = {
  hero: "Hero (top of the page)",
  savedate: "Save the Date background",
  ceremony: "Ceremony venue",
  reception: "Reception venue",
  schedule: "Order of the Day banner",
  playlist: "Wedding Playlist banner",
  stay: "Where to Stay banner",
  dresscode: "Dress Code banner",
  entourage: "Entourage banner",
  rsvp: "RSVP background",
  thanks: "Thank You background",
  card: "Invitation card (inside the envelope)",
  envLeft: "Envelope photo — left of the card",
  envRight: "Envelope photo — right of the card",
  envCenter: "Envelope photo — center, in front",
} as const;
export type PhotoSlotKey = keyof typeof photoSlotInfo;

/** page: set only while a custom link is being shown (lib/linkContent.ts), never saved. */
export type Wedding = typeof defaultWedding & { page?: { slug: string; only?: "ceremony" | "reception"; off?: string[] } };

/** Tells an API which custom link the page is ("" on the main page). */
export const linkParam = (w: Wedding, first = "?") => (w.page ? `${first}link=${encodeURIComponent(w.page.slug)}` : "");

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A person's name as a key that ignores a leading title, so "Dr. Rinri Austria" and "Rinri Austria" are the same person
 *  (titles added to names later keep old invite links and guest-list matches working). */
const TITLES = /^(?:(?:dr|dra|mr|mrs|ms|miss|atty|engr|eng|arch|hon|rev|fr|prof|sir|gen|col|capt)-)+/;
export const nameKey = (s: string) => slugify(s).replace(TITLES, "");

export function findInvite(w: Wedding, slug: string | null) {
  if (!slug) return undefined;
  return w.invites.find((i) => slugify(i.name) === slugify(slug)) ?? w.invites.find((i) => nameKey(i.name) === nameKey(slug));
}

/** Content for the browser: the RSVP guest list stays on the server (guests search it through /api/rsvp). */
/** Content safe for the browser: no guest list, no who-sits-where (guests look themselves up through /api/table). */
export const forClient = <T extends Wedding>(w: T): T => ({
  ...w,
  links: [], // one link must not reveal the others
  rsvp: { ...w.rsvp, guestList: [] },
  seating: { ...w.seating, tables: {}, plan: { tables: [], items: [] } },
});

// Saved content wins; objects merge key by key so fields added later still get their defaults.
export function mergeContent<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (base && typeof base === "object") {
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(saved as Record<string, unknown>)) {
      out[k] = k in out ? mergeContent(out[k], v) : v;
    }
    return out as T;
  }
  return (saved === undefined || saved === null ? base : saved) as T;
}
