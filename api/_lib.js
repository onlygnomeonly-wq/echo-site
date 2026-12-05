import crypto from "node:crypto";
import { Redis } from "@upstash/redis";

// Works with the Upstash Redis integration on Vercel (either env var naming)
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

// Admin login: the password is only ever sent once, to /api/login.
// After that the browser keeps a signed pass that expires after 7 days and isn't the password.
const secret = () => process.env.ADMIN_PASSWORD || "";
const sign = (exp) => crypto.createHmac("sha256", secret()).update("echo-admin:" + exp).digest("hex");
const same = (a, b) => typeof a === "string" && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function checkPassword(pw) {
  return !!secret() && same(pw, secret());
}
export function makeToken(days = 7) {
  const exp = Date.now() + days * 864e5;
  return exp + "." + sign(exp);
}
export function validToken(t) {
  if (!secret() || typeof t !== "string") return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return same(sig, sign(exp));
}
export function isAdmin(req) {
  return validToken(req.headers["x-admin-token"]);
}

export const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const https = (v) => (typeof v === "string" && /^https:\/\//.test(v) ? v.slice(0, 1000) : "");
export const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

export async function getProduct(id) {
  const raw = await redis.hget("products", id);
  return raw ? parse(raw) : null;
}

// The visitor's IP as Vercel reports it (Vercel sets these headers itself, so visitors can't fake them)
export const ipOf = (req) => String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "x").split(",")[0].trim().slice(0, 64);

// per-IP limit: at most `max` calls per `seconds` for an action
export async function limited(req, action, max, seconds = 60) {
  const key = `rl:${action}:${seconds}:${ipOf(req)}`;
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, seconds);
  return n > max;
}

// Stops review text from turning into hidden links or pings in Discord
export const discordSafe = (s) => String(s || "").replace(/([\\`*_~|>\[\]()#])/g, "\\$1").replace(/@/g, "@\u200b");
