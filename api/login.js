import { isAdmin, limited } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (await limited(req, "login", 10)) return res.status(429).json({ error: "Too many tries. Wait a minute." });
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: "ADMIN_PASSWORD isn't set on Vercel yet" });
  if (!isAdmin(req)) return res.status(401).json({ error: "Wrong password" });
  res.json({ ok: true });
}
