import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * A visitor's IP as a short keyed hash: the same address always gives the same
 * hash, so the dashboard can show which visits share one and the owner can
 * name it, but the address can't be read back from it. The key is a secret of
 * the deployment (IP_HASH_SECRET, or else the Redis token, which is already
 * secret); without either, on this machine, a fixed local key.
 */

const SECRET = process.env.IP_HASH_SECRET ?? process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "local";

export function ipHashOf(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "";
  if (!ip) return undefined;
  return createHmac("sha256", SECRET).update(ip).digest("hex").slice(0, 10);
}
