import type { NextRequest } from "next/server";
import { store } from "@/lib/analytics/store";

/**
 * The names the owner gives visitors ("v:<id>") and IPs ("ip:<hash>") in the
 * Visits tab. Behind the dashboard password, like everything under /dashboard.
 */

export const dynamic = "force-dynamic";

const KEY = /^(v|ip):[a-z0-9]{1,40}$/;

export async function GET() {
  return Response.json(await store.names());
}

export async function POST(req: NextRequest) {
  let body: { key?: unknown; name?: unknown };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const key = typeof body.key === "string" ? body.key : "";
  if (!KEY.test(key)) return new Response("Bad key", { status: 400 });
  const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  await store.setName(key, name);
  return Response.json({ key, name });
}
