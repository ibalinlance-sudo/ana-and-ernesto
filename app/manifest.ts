import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content";

// "Add to Home Screen": the couple’s name and the AE monogram icon, in ivory and mocha.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const w = await getContent();
  const couple = `${w.groom} & ${w.bride}`;
  return {
    name: `${w.celebration.name} · ${couple}`,
    short_name: couple,
    description: w.meta.description,
    start_url: "/",
    display: "standalone",
    background_color: "#fbf4e9",
    theme_color: "#7c5430",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
