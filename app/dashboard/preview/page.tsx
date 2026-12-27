import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SectionPreview from "@/components/SectionPreview";
import { isAuthed } from "@/lib/auth";
import { getContent } from "@/lib/content";
import { momentsForPage } from "@/lib/guestPhotos";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

// The frame inside dashboard → Banners & Backgrounds (see components/SectionPreview.tsx).
export default async function PreviewPage() {
  if (!(await isAuthed())) notFound();
  return <SectionPreview photos={await momentsForPage((await getContent()).moments)} />;
}
