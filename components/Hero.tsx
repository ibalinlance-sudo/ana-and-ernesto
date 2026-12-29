"use client";
import { useEffect, useRef, useState } from "react";
import { useWedding, useHiddenSections } from "./WeddingProvider";
import CoupleName from "./CoupleName";
import Ornament from "./Ornament";
import { weddingDate, weddingParts, weekdayOf } from "@/lib/date";
import { defaultWedding, type PhotoSlot } from "@/lib/wedding";

const SLIDE_MS = 6500;

function diff(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now());
  const s = Math.floor(ms / 1000);
  return { done: ms === 0, units: { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Minutes: Math.floor((s % 3600) / 60), Seconds: s % 60 } };
}

export default function Hero() {
  const wedding = useWedding();
  const ref = useRef<HTMLElement>(null);
  const [t, setT] = useState<ReturnType<typeof diff> | null>(null);
  const [play, setPlay] = useState(false);
  const [slide, setSlide] = useState(0);

  // slideshow photos, minus anything shown in Save the Date; falls back to the single hero photo
  const key = (u?: string) => { try { return u ? decodeURI(u) : ""; } catch { return u ?? ""; } };
  const sd = wedding.photos.slots.savedate ?? {};
  const taken = new Set([...(wedding.photos.savedateSlides ?? []), sd.m, sd.d].filter(Boolean).map(key));
  // only the built-in default slides are de-duplicated; a photo picked in the dashboard is always shown
  // (Save the Date's slides are phone photos, so de-duplicating picked ones hid them on phones only)
  const builtIn = new Set(defaultWedding.photos.heroSlides.flatMap((s) => [s.m, s.d]).filter(Boolean).map(key));
  const drop = (u?: string) => !!u && builtIn.has(key(u)) && taken.has(key(u));
  const slides = (wedding.photos.heroSlides ?? [])
    .map((s): PhotoSlot => ({ m: drop(s.m) ? undefined : s.m || undefined, d: drop(s.d) ? undefined : s.d || undefined }))
    .filter((s) => s.m || s.d);
  // a Hero photo picked in the dashboard (Section photos) leads the slideshow; otherwise it's only the fallback.
  // If only one of phone/computer was picked, it's used on both (as the dashboard says).
  const hero = wedding.photos.slots.hero ?? {};
  const defHero = defaultWedding.photos.slots.hero;
  const lead: PhotoSlot = { m: hero.m !== defHero.m ? hero.m : undefined, d: hero.d !== defHero.d ? hero.d : undefined };
  if (lead.m || lead.d) slides.unshift({ m: lead.m ?? lead.d, d: lead.d ?? lead.m });
  if (!slides.length) slides.push(hero);

  useEffect(() => {
    const target = weddingDate(wedding);
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [wedding]);

  // Start the entrance once the envelope intro has finished and the page unlocks.
  useEffect(() => {
    const check = () => !document.body.classList.contains("locked") && (setPlay(true), true);
    let mo: MutationObserver | undefined;
    const t0 = setTimeout(() => {
      if (check()) return;
      mo = new MutationObserver(() => { if (check()) mo?.disconnect(); });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }, 50);
    // or earlier: "View Invitation" reveals the hero while the envelope is still fading out
    const reveal = () => setPlay(true);
    window.addEventListener("wedding:reveal", reveal);
    return () => { clearTimeout(t0); mo?.disconnect(); window.removeEventListener("wedding:reveal", reveal); };
  }, []);

  // Crossfade loop (paused for reduced motion).
  useEffect(() => {
    if (!play || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [play, slides.length]);

  // Gentle scroll parallax.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty("--p", Math.min(1, Math.max(0, window.scrollY / el.offsetHeight)).toFixed(4)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);

  const rsvpOn = !useHiddenSections().includes("rsvp");
  // a custom link can leave out some of these details
  const show = (k: string) => !wedding.page?.off?.includes(`hero/${k}`);
  const c = wedding.celebration;
  const { year, month: m0, day } = weddingParts(wedding);
  const month = new Date(Date.UTC(year, m0, 1)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const units = Object.entries(t?.units ?? { Days: 0, Hours: 0, Minutes: 0, Seconds: 0 });

  return (
    <section id="home" ref={ref} className="hero" data-play={play} style={{ "--slide-ms": `${SLIDE_MS}ms` } as React.CSSProperties}>
      <div className="hero-bg">
        {slides.map((s, i) => (
          <picture key={i} className={`hero-slide ${i === slide ? "on" : ""}`}>
            {s.m && s.d && <source media="(min-width: 760px)" srcSet={s.d} />}
            <img src={s.m ?? s.d} alt={i === 0 ? `${wedding.groom} and ${wedding.bride}` : ""}
              loading={i < 2 ? "eager" : "lazy"} decoding="async" fetchPriority={i === 0 ? "high" : "auto"} />
          </picture>
        ))}
      </div>
      <span className="hero-frame" aria-hidden />

      {/* the couple's gold and ivory flowers in the four corners, like the printed invitation */}
      <div className="hero-flora" aria-hidden>
        {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map((f) => (
          <img key={f} className={`hflora hflora-${f}`} src={`/decoration/${f}.webp`} alt="" decoding="async" />
        ))}
      </div>

      <div className="hero-inner">
        <p className="hero-cordially">{c.cordially}</p>
        <h1 className="hero-title"><span className="hero-eyebrow">{c.heading}</span><span className="hero-script">{c.title}</span></h1>
        <Ornament />
        <p className="hero-honoring">{c.honoring}</p>
        <p className="hero-names"><CoupleName /></p>

        <div className="hero-miles">
          <Laurel />
          {c.milestones.map((m) => (
            <div key={m.number} className="hero-mile">
              <span className="hero-whose">{m.whose}</span>
              <span className="hero-num">{m.number}<sup>th</sup></span>
              <span className="hero-what">{m.label}</span>
            </div>
          ))}
          <Laurel flip />
        </div>
        <p className="hero-msg">{c.message}</p>
        <Ornament />

        {/* the date as it is engraved on a printed invitation: weekday | day | time under the month, then the venue */}
        <div className="hero-facts">
          {show("date") ? (
            <div className="hd">
              <p className="hd-month">{month}</p>
              <p className={`hd-row ${show("time") ? "" : "is-single"}`}>
                <span className="hd-side">{weekdayOf(wedding)}</span>
                <span className="hd-day">{day}</span>
                {show("time") && <span className="hd-side">{wedding.ceremony.time}</span>}
              </p>
              <p className="hd-year">{year}</p>
            </div>
          ) : show("time") && <p className="hd-month">{wedding.ceremony.time}</p>}
          {show("venue") && <p className="hd-venue"><span>{wedding.ceremony.name}</span><small>{wedding.ceremony.address}</small></p>}
        </div>

        {!show("countdown") ? null : t?.done ? (
          <p className="hero-today">Today, we celebrate!</p>
        ) : (
          <div className="countdown" role="timer" aria-label="Countdown to the celebration">
            {units.map(([label, n]) => (
              <div key={label} className="unit">
                <div className="num" suppressHydrationWarning>{t ? String(n).padStart(2, "0") : "--"}</div>
                <div className="lbl">{label}</div>
              </div>
            ))}
          </div>
        )}

        {rsvpOn && show("rsvp") && (
          <div className="hero-cta">
            <a className="hero-btn" href="#rsvp">Kindly RSVP</a>
          </div>
        )}
      </div>
    </section>
  );
}

/** A sprig of gold laurel beside the two milestones. */
function Laurel({ flip }: { flip?: boolean }) {
  return (
    <svg className={`hero-laurel ${flip ? "is-flip" : ""}`} viewBox="0 0 40 100" aria-hidden>
      <path d="M36 97 C 14 78, 8 44, 26 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      {[[29, 90, -62], [20, 77, -48], [15.5, 62, -34], [14.5, 46, -20], [17.5, 30, -6], [23, 15, 8]].map(([x, y, r]) => (
        <g key={y} transform={`translate(${x} ${y})`} fill="currentColor">
          <path transform={`rotate(${r})`} d="M0 0 C -5 -5, -5 -11, 0 -16 C 5 -11, 5 -5, 0 0 Z" />
          <path transform={`rotate(${r + 82})`} d="M0 0 C -4 -4, -4 -9, 0 -13 C 4 -9, 4 -4, 0 0 Z" opacity=".7" />
        </g>
      ))}
    </svg>
  );
}
