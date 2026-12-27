"use client";
// One section of the invitation by itself, drawn with the dashboard's unsaved changes (dashboard → Banners & Backgrounds, and Opening).
// It sits in a frame there: the dashboard sends the content, this draws the site's own component with it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BG_PARTS, backgroundsCss } from "@/lib/backgrounds";
import { autoHiddenSections } from "@/lib/autoHidden";
import { themeCss } from "@/lib/theme";
import { forClient, type Wedding } from "@/lib/wedding";
import { WeddingProvider } from "./WeddingProvider";
import RevealObserver from "./RevealObserver";
import IntroScene, { type Stage } from "./IntroScene";
import Hero from "./Hero";
import PersonalLetter from "./PersonalLetter";
import SaveTheDate from "./SaveTheDate";
import SaveTheDateVideo from "./SaveTheDateVideo";
import LoveStory from "./LoveStory";
import Venues from "./Venues";
import DressCode from "./DressCode";
import WhereToStay from "./WhereToStay";
import Explore from "./Explore";
import Entourage from "./Entourage";
import Gallery from "./Gallery";
import SnapShare from "./SnapShare";
import Moments from "./Moments";
import Playlist from "./Playlist";
import Invitation from "./Invitation";
import Rsvp from "./Rsvp";
import Wishes from "./Wishes";
import Reminders from "./Reminders";
import ThankYou from "./ThankYou";
import Gifts from "./Gifts";
import Footer from "./Footer";

const SECTION: Record<string, React.ComponentType> = {
  hero: Hero, letter: PersonalLetter, savedate: SaveTheDate, video: SaveTheDateVideo, story: LoveStory, venues: Venues, dresscode: DressCode,
  stay: WhereToStay, explore: Explore, entourage: Entourage, gallery: Gallery, snap: SnapShare, playlist: Playlist, invitation: Invitation,
  rsvp: Rsvp, wishes: Wishes, reminders: Reminders, thanks: ThankYou, gifts: Gifts, footer: Footer,
};

// The envelope screen (dashboard → Opening) at one step: closed, flap open, or the card drawn out. The site's own
// animation plays, only faster.
const SPEED = 2.5;
const nothing = () => {};
function OpeningScene({ view }: { view: string }) {
  const [stage, setStage] = useState<Stage>("closed");
  const now = useRef(stage);
  now.current = stage;
  useEffect(() => {
    if (view === "closed") { setStage("closed"); return; }
    if (view === "open") { setStage("opening"); return; }
    const wait = now.current === "closed" ? 2900 / SPEED : 0;
    if (wait) setStage("opening");
    const t = [setTimeout(() => setStage("rising"), wait), setTimeout(() => setStage("ready"), wait + 2600 / SPEED)];
    return () => t.forEach(clearTimeout);
  }, [view]);
  useLayoutEffect(() => {
    if (stage === "closed") return;
    document.getAnimations().forEach((a) => { if (a.effect?.getTiming().iterations === 1) a.playbackRate = SPEED; });
  }, [stage]);
  return <IntroScene stage={stage} onOpen={nothing} onView={nothing} />;
}

// one still screen: no scrollbar, and no Next.js badge while developing
const STILL = "html,body{overflow:hidden!important;scrollbar-width:none}nextjs-portal{display:none}";

export default function SectionPreview({ photos }: { photos: { id: string; guest: string }[] }) {
  const [got, setGot] = useState<{ content: Wedding; section: string; view: string }>();
  const section = got?.section;

  useEffect(() => {
    // the saved fonts, colours and backgrounds step aside for the ones being edited
    document.getElementById("wedding-theme")?.setAttribute("media", "not all");
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "preview:show") setGot({ content: forClient(e.data.content), section: String(e.data.section), view: String(e.data.view) });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // tell the dashboard whether the section has anything to show (no guest photos, no wishes yet…)
  useEffect(() => {
    if (!section || section === "opening") return;
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("wedding:reveal")); // the hero waits for the envelope
    const anchor = BG_PARTS.find((p) => p.key === section)?.anchor ?? "";
    let last: boolean | null = null;
    const check = () => {
      const shown = (document.getElementById(anchor)?.offsetHeight ?? 0) > 0;
      if (shown !== last) window.parent.postMessage({ type: "preview:shown", section, shown }, window.location.origin);
      last = shown;
    };
    const first = setTimeout(check, 250), every = setInterval(check, 700);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [section]);

  if (!got || !section) return null;
  const Part = SECTION[section];
  // the same sections left out as on the site (InvitationPage.tsx), so the menu links in the footer match
  const hidden = [...new Set([...(got.content.layout?.hidden ?? []), ...Object.keys(autoHiddenSections(got.content)), ...(photos.length ? [] : ["moments"])])];
  const content = { ...got.content, layout: { ...got.content.layout, hidden } };
  return (
    <WeddingProvider value={content}>
      <style dangerouslySetInnerHTML={{ __html: themeCss(got.content.theme) + backgroundsCss(got.content.backgrounds) + STILL }} />
      {/* only for looking: nothing in it can be tapped, so no reply or photo can be sent from here */}
      <main inert key={section}>{section === "opening" ? <OpeningScene view={got.view} /> : section === "moments" ? <Moments photos={photos} /> : Part && <Part />}</main>
      <RevealObserver />
    </WeddingProvider>
  );
}
