import crypto from "node:crypto";
import { Redis } from "@upstash/redis";

// Works with the Upstash Redis integration on Vercel (either env var naming)
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

export function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD || "";
  const key = req.headers["x-admin-key"];
  if (!pw || typeof key !== "string" || key.length !== pw.length) return false;
  return crypto.timingSafeEqual(Buffer.from(key), Buffer.from(pw));
}

export const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const https = (v) => (typeof v === "string" && /^https:\/\//.test(v) ? v.slice(0, 1000) : "");
export const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

export async function getProduct(id) {
  const raw = await redis.hget("products", id);
  return raw ? parse(raw) : null;
}

// simple per-IP limit: `max` calls per minute for a given action
export async function limited(req, action, max) {
  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
  const key = `rl:${action}:${ip}`;
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, 60);
  return n > max;
}
