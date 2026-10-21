import type { NextRequest } from "next/server";
import { store } from "@/lib/analytics/store";

/** One visit in full, for the dashboard's replay. Behind the dashboard password. */

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sid = req.nextUrl.searchParams.get("sid");
  if (!sid) return new Response("Missing sid", { status: 400 });
  const session = await store.get(sid);
  if (!session) return new Response("Not found", { status: 404 });
  return Response.json(session);
}
