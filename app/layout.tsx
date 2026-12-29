import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, EB_Garamond, Great_Vibes, Luxurious_Script } from "next/font/google";
import { getContent } from "@/lib/content";
import { shareMeta, siteUrl } from "@/lib/seo";
import { themeCss } from "@/lib/theme";
import { backgroundsCss } from "@/lib/backgrounds";
import "./globals.css";
import "./gala.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-display" });
const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body" });
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script" });
const title = Luxurious_Script({ subsets: ["latin"], weight: "400", variable: "--font-title" }); // "Life & Love"
const caps = Cinzel({ subsets: ["latin"], variable: "--font-caps" }); // the cover's engraved capitals

export async function generateMetadata(): Promise<Metadata> {
  const w = await getContent();
  const couple = `${w.groom} & ${w.bride}`;
  return {
    metadataBase: new URL(siteUrl),
    applicationName: couple,
    keywords: [...new Set([couple, `${w.groom} and ${w.bride}`, w.celebration.name, "70th birthday", "50th wedding anniversary", "golden wedding anniversary", "invitation", w.dateLabel, w.ceremony.name, w.hashtag].filter(Boolean))],
    authors: [{ name: couple }],
    creator: couple,
    category: "celebration",
    appleWebApp: { capable: true, title: couple, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false, email: false, address: false },
    ...shareMeta(w),
  };
}

export const viewport: Viewport = { themeColor: "#fbf4e9", colorScheme: "light", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // fonts & colours chosen in the dashboard (validated in lib/theme.ts)
  const content = await getContent();
  const theme = themeCss(content.theme);
  // the dashboard keeps the original fonts, whatever the site uses
  const fonts = theme && `${theme}html:root:has(.db){--font-display:${cormorant.style.fontFamily};--font-body:${garamond.style.fontFamily};--font-script:${script.style.fontFamily}}`;
  const css = fonts + backgroundsCss(content.backgrounds); // section backgrounds, checked in lib/backgrounds.ts
  return (
    <html lang="en" className={`${cormorant.variable} ${garamond.variable} ${script.variable} ${caps.variable} ${title.variable}`}>
      {css && <head><style id="wedding-theme" dangerouslySetInnerHTML={{ __html: css }} /></head>}
      <body>{children}</body>
    </html>
  );
}
