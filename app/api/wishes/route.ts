import { NextResponse } from "next/server";
import { getWishes } from "@/lib/wishes";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const wishes = await getWishes(new URL(req.url).searchParams.get("link")); // a custom link can show the wall on its own
  return NextResponse.json({ ok: true, wishes }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } });
}
