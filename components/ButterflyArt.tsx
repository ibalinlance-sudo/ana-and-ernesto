// The butterfly drawing, shared by the envelope (EnvButterflies) and the garden (ButterflyGarden).
// Wings flap in 3D through CSS (globals.css .bfly); --flap sets the wingbeat.
// Six tropical tones from the couple's palette, each a real-looking species: hibiscus pink, coral peach, butter yellow,
// powder blue (the ladies' gowns), a mossy-lime swallowtail and a blush one with a burgundy margin. Each wing deepens from
// the body out to a darker edge, with pale marginal spots and an eyespot, so they read clearly on ivory paper and on moss.

type Tone = {
  wing: [string, string, string, string, string]; // gradient from the body out to the wing edge
  stroke: string; band: string; vein: string; eye: string; spot: string;
};
export const BUTTERFLY_TONES: Tone[] = [
  { wing: ["#a57240", "#dbac65", "#e9cda3", "#f6ead8", "#d7a252"], stroke: "#7a542f", band: "#6b4a29", vein: "#5c4024", eye: "#6b4a29", spot: "#fff8f2" }, // hibiscus pink
  { wing: ["#d29841", "#dfb679", "#e9cca1", "#f6e9d6", "#d8a65a"], stroke: "#9b6c3c", band: "#805932", vein: "#6e4c2b", eye: "#4f371f", spot: "#fff8f2" }, // coral peach
  { wing: ["#c9962c", "#ebc260", "#f8dc95", "#fff3d4", "#d9a73e"], stroke: "#8e6a1c", band: "#503c1b", vein: "#6b5416", eye: "#503c1b", spot: "#fffaf0" }, // butter yellow
  { wing: ["#b89b5d", "#d4bb86", "#e8d7b2", "#f8f3e8", "#c6ad76"], stroke: "#91773f", band: "#745b2f", vein: "#856836", eye: "#6b4a29", spot: "#ffffff" }, // powder blue
  { wing: ["#674e22", "#a17d2e", "#cdab62", "#efe2c5", "#86652d"], stroke: "#4b3919", band: "#3a2c13", vein: "#403116", eye: "#e3bf8a", spot: "#fffbe8" }, // mossy swallowtail
  { wing: ["#d9b37a", "#ecd2ac", "#f5e7d2", "#fcf8f3", "#e5c390"], stroke: "#a06f3e", band: "#6b4a29", vein: "#8f6337", eye: "#503c1b", spot: "#fff8f2" }, // blush & burgundy
];
const toneOf = (i: number) => BUTTERFLY_TONES[((i % BUTTERFLY_TONES.length) + BUTTERFLY_TONES.length) % BUTTERFLY_TONES.length];

export function ButterflyArt({ id, tone = 0 }: { id: string; tone?: number }) {
  const t = toneOf(tone);
  return (
    <span className="bf">
      <span className="bf-wing bf-l"><Wing id={`l${id}`} t={t} /></span>
      <span className="bf-wing bf-r"><Wing id={`r${id}`} t={t} /></span>
      <Body />
    </span>
  );
}

// one wing (the left one; the right is the same, mirrored in CSS): forewing + hindwing, body edge at x=100
function Wing({ id, t }: { id: string; t: Tone }) {
  return (
    <svg viewBox="0 0 100 110" aria-hidden>
      <defs>
        <radialGradient id={`bfg-${id}`} cx="100" cy="52" r="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={t.wing[0]} />
          <stop offset=".2" stopColor={t.wing[1]} />
          <stop offset=".5" stopColor={t.wing[2]} />
          <stop offset=".82" stopColor={t.wing[3]} />
          <stop offset="1" stopColor={t.wing[4]} />
        </radialGradient>
        <linearGradient id={`bfs-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* hindwing (behind) */}
      <path d="M100 56 C 76 55, 48 62, 34 76 C 22 88, 26 104, 42 104 C 50 104, 56 99, 60 94 C 72 86, 88 74, 100 62 Z"
        fill={`url(#bfg-${id})`} stroke={t.stroke} strokeOpacity=".75" strokeWidth="1.2" />
      {/* forewing */}
      <path d="M100 48 C 82 22, 52 2, 14 1 C 4 1, 0 8, 3 18 C 8 34, 26 46, 48 51 C 66 55, 86 55, 100 54 Z"
        fill={`url(#bfg-${id})`} stroke={t.stroke} strokeOpacity=".8" strokeWidth="1.2" />
      {/* darker margin band along the forewing tip, with pale marginal spots */}
      <path d="M14 1 C 4 1, 0 8, 3 18 C 7 30, 13 36, 21 40 C 15 31, 12 21, 16 12 C 22 6, 32 4, 42 4 C 32 1, 22 1, 14 1 Z"
        fill={t.band} fillOpacity=".6" />
      <g fill={t.spot} fillOpacity=".85">
        <circle cx="10" cy="20" r="1.4" /><circle cx="14" cy="12" r="1.3" /><circle cx="21" cy="8" r="1.2" /><circle cx="9" cy="28" r="1.1" />
      </g>
      {/* veins */}
      <g fill="none" stroke={t.vein} strokeOpacity=".45" strokeWidth=".7" strokeLinecap="round">
        <path d="M100 50 C 76 34, 50 18, 24 8" /><path d="M100 51 C 74 40, 44 30, 12 22" /><path d="M100 52 C 76 46, 46 42, 20 36" />
        <path d="M100 53 C 80 52, 60 50, 42 49" /><path d="M100 58 C 80 64, 56 78, 40 98" /><path d="M100 59 C 84 70, 68 86, 56 98" />
        <path d="M100 57 C 78 60, 56 68, 36 82" />
      </g>
      {/* eyespots */}
      <circle cx="44" cy="28" r="5.2" fill={t.eye} fillOpacity=".55" />
      <circle cx="44" cy="28" r="2.4" fill={t.spot} fillOpacity=".9" />
      <circle cx="48" cy="86" r="4" fill={t.eye} fillOpacity=".45" />
      <circle cx="48" cy="86" r="1.7" fill={t.spot} fillOpacity=".85" />
      {/* soft sheen */}
      <path d="M100 48 C 82 22, 52 2, 14 1 C 4 1, 0 8, 3 18 C 8 34, 26 46, 48 51 C 66 55, 86 55, 100 54 Z" fill={`url(#bfs-${id})`} />
    </svg>
  );
}

function Body() {
  return (
    <svg className="bf-body" viewBox="0 0 20 110" aria-hidden>
      <defs>
        <linearGradient id="bf-body-g" x1="0" x2="1">
          <stop offset="0" stopColor="#3b2e20" /><stop offset=".45" stopColor="#6b5a48" /><stop offset="1" stopColor="#2e2318" />
        </linearGradient>
      </defs>
      {/* antennae with clubbed tips */}
      <g fill="none" stroke="#3b2e20" strokeWidth=".9" strokeLinecap="round">
        <path d="M9 30 C 7 20, 3 12, 0 4" /><path d="M11 30 C 13 20, 17 12, 20 4" />
      </g>
      <circle cx="0.6" cy="4.5" r="1.4" fill="#3b2e20" /><circle cx="19.4" cy="4.5" r="1.4" fill="#3b2e20" />
      <ellipse cx="10" cy="34" rx="3.6" ry="3.4" fill="url(#bf-body-g)" />
      <ellipse cx="10" cy="46" rx="3.8" ry="9" fill="url(#bf-body-g)" />
      <ellipse cx="10" cy="72" rx="2.8" ry="17" fill="url(#bf-body-g)" />
    </svg>
  );
}
