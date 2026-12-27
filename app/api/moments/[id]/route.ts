import { getContent } from "@/lib/content";
import { applyLink } from "@/lib/linkContent";
import { GUEST_PHOTO_ID, guestPhotoBytes, listGuestPhotos, publicPhotos } from "@/lib/guestPhotos";

// Public: one guest photo, only while it is shown in "Shared Moments".
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!GUEST_PHOTO_ID.test(id)) return new Response("Not found", { status: 404 });
  const content = await getContent();
  const list = await listGuestPhotos();
  // on the main page, or on a custom link that shows the wall
  const pages = [content, ...(content.links ?? []).map((l) => applyLink(content, l))];
  if (!pages.some((c) => publicPhotos(list.photos, c.moments).some((p) => p.id === id))) return new Response("Not found", { status: 404 });
  const f = await guestPhotoBytes(id);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.buf), {
    headers: { "Content-Type": f.type, "Cache-Control": "public, max-age=3600, s-maxage=3600", "X-Content-Type-Options": "nosniff" },
  });
}
