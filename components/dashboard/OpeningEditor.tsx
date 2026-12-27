"use client";
import { useState } from "react";
import { defaultWedding, photoSlotInfo, type PhotoSlotKey, type Wedding } from "@/lib/wedding";
import { bouquetSrc, fillOf } from "@/lib/opening";
import { Card, Grid, PhotoGrid, PhotoPicker, Section, Text } from "./fields";
import DecorEditor from "./DecorEditor";
import EnvelopeEditor from "./EnvelopeEditor";
import EnvelopePreview, { type PreviewView } from "./EnvelopePreview";

type Up = (fn: (d: Wedding) => void) => void;
type Opening = Wedding["opening"];
// collage prints that are polaroids (the only ones with a caption strip) — see IntroScene's `collage`
const POLAROIDS = [0, 2, 4, 6, 7, 9, 11];
const TABS = [["envelope", "Envelope"], ["words", "Words"], ["photos", "Photos"], ["decor", "Decor"]] as const;

/** Dashboard → Opening: everything on the envelope screen guests see first, with a live preview beside it. */
export default function OpeningEditor({ c, up, connected }: { c: Wedding; up: Up; connected: boolean }) {
  const def = defaultWedding.opening;
  const o: Opening = { ...def, ...c.opening };
  o.bouquet = bouquetSrc(o.bouquet, def.bouquet);
  o.liner = fillOf(o.liner, def.liner);
  o.paper = fillOf(o.paper, def.paper);
  const set = (patch: Partial<Opening>) => up((d) => { d.opening = { ...def, ...d.opening, ...patch }; });
  const captions = Array.from({ length: 12 }, (_, i) => o.captions?.[i] ?? "");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("envelope");
  const [view, setView] = useState<PreviewView>("closed"); // the preview's envelope
  const go = (t: typeof tab) => { setTab(t); setView(t === "photos" ? "card" : "closed"); };

  return (
    <Section id="opening" title="Opening" desc="The envelope guests see first. Changes show in the preview right away, and on the site once you save.">
      <div className="op">
        <EnvelopePreview c={c} o={o} view={view} onView={setView} />

        <div className="op-main">
          <div className="op-tabs" role="tablist" aria-label="Opening settings">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => go(id)}>{label}</button>
            ))}
          </div>

          {tab === "envelope" && <EnvelopeEditor o={o} set={set} connected={connected} show={(open) => setView(open ? "open" : "closed")} />}

          {tab === "decor" && <DecorEditor o={o} set={set} connected={connected} />}

          {tab === "words" && (
            <>
              <p className="db-hint op-note">The names and date come from <b>Couple &amp; Date</b>; the time and venue from <b>Ceremony &amp; Reception</b>.</p>
              <Card title="Words">
                <Grid>
                  <Text label="Line above the names" value={o.eyebrow} onChange={(v) => set({ eyebrow: v })} hint="Leave empty to hide it." />
                  <Text label="Hint under the envelope" value={o.hint} onChange={(v) => set({ hint: v })} hint="Shown before the envelope is opened." />
                  <Text label="Card — first line" value={o.invited} onChange={(v) => set({ invited: v })} />
                  <Text label="Card — second line" value={o.to} onChange={(v) => set({ to: v })} />
                  <Text label="Button" value={o.button} onChange={(v) => set({ button: v })} placeholder="View Invitation" />
                  <Text label="Countdown words" value={o.countText} onChange={(v) => set({ countText: v })} hint={`Shown as “48 days ${o.countText || "…"}”.`} />
                  <Text label="On the wedding day" value={o.todayText} onChange={(v) => set({ todayText: v })} />
                </Grid>
                <label className="db-check">
                  <input type="checkbox" checked={o.countdown !== false} onChange={(e) => set({ countdown: e.target.checked })} />
                  <span>Show the countdown above the button</span>
                </label>
                <label className="db-check">
                  <input type="checkbox" checked={o.showTime !== false} onChange={(e) => set({ showTime: e.target.checked })} />
                  <span>Show the ceremony time on the card</span>
                </label>
                <label className="db-check">
                  <input type="checkbox" checked={o.showVenue !== false} onChange={(e) => set({ showVenue: e.target.checked })} />
                  <span>Show the church name on the card (only with two photos — the centre photo covers it)</span>
                </label>
              </Card>

              <Card title="Lower part of the card">
                <p className="db-hint">Seen while the card is drawn out of the envelope, and when it pops up after “{o.button || "View Invitation"}”.</p>
                <Grid>
                  <Text label="Line under the ornament" value={o.cardNote} onChange={(v) => set({ cardNote: v })} placeholder="Reception to follow" hint="Leave empty to hide it." />
                  <Text label="Closing line (script)" value={o.cardClosing} onChange={(v) => set({ cardClosing: v })} placeholder="We can't wait to celebrate with you" hint="At the bottom of the card. Leave empty to hide it." />
                </Grid>
                <label className="db-check">
                  <input type="checkbox" checked={o.showReception !== false} onChange={(e) => set({ showReception: e.target.checked })} />
                  <span>Show the reception venue ({c.reception.name || "set it in Ceremony & Reception"})</span>
                </label>
                <label className="db-check">
                  <input type="checkbox" checked={o.showHashtag !== false} onChange={(e) => set({ showHashtag: e.target.checked })} />
                  <span>Show the hashtag ({c.hashtag || "set it in Couple & Date"})</span>
                </label>
              </Card>
            </>
          )}

          {tab === "photos" && (
            <>
              <Card title="Photos">
                <p className="db-hint">The photo on the invitation card, and the three photos that slide out of the envelope (left, center and right). Portrait photos suit them best; remove one to show fewer.</p>
                <div className="db-slots">
                  {(["card", "envLeft", "envCenter", "envRight"] as const).map((k) => <SlotEditor key={k} c={c} slot={k} up={up} connected={connected} titled />)}
                </div>
              </Card>

              <Card title="Background collage">
                <PhotoGrid label="Collage prints" items={c.photos.collage} enabled={connected} fixed onChange={(v) => up((d) => { d.photos.collage = v; })}
                  hint="The 12 photos scattered behind the envelope. Use ⟳ to replace one. Prints 1, 3, 5, 7, 8, 10 and 12 are portrait polaroids; 2, 4, 6, 9 and 11 are landscape prints." />
                <span className="db-label">Polaroid captions</span>
                <Grid cols={3}>
                  {POLAROIDS.map((i) => (
                    <Text key={i} label={`Print ${i + 1}`} value={captions[i]} placeholder="No caption"
                      onChange={(v) => set({ captions: captions.map((x, k) => (k === i ? v : x)) })} />
                  ))}
                </Grid>
              </Card>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

/** Phone + computer photo for one of the fixed photo slots. */
export function SlotEditor({ c, slot, up, connected, titled }: { c: Wedding; slot: PhotoSlotKey; up: Up; connected: boolean; titled?: boolean }) {
  const s = c.photos.slots[slot] ?? {};
  const set = (k: "m" | "d", v: string) => up((d) => {
    const cur = { ...(d.photos.slots[slot] ?? {}) };
    if (v) cur[k] = v; else delete cur[k];
    d.photos.slots[slot] = cur;
  });
  return (
    <div className="db-slot">
      {titled && <h4>{photoSlotInfo[slot]}</h4>}
      <Grid>
        <PhotoPicker label="Phone (portrait)" value={s.m ?? ""} enabled={connected} maxEdge={1800} prefer="portrait" onChange={(v) => set("m", v)} />
        <PhotoPicker label="Computer (landscape)" value={s.d ?? ""} enabled={connected} maxEdge={2400} prefer="landscape" onChange={(v) => set("d", v)} />
      </Grid>
    </div>
  );
}
