import { checkPassword, makeToken, isAdmin, limited } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: "ADMIN_PASSWORD isn't set on Vercel yet" });
  const b = req.body || {};
  // already logged in? just check the saved pass
  if (b.check) return isAdmin(req) ? res.json({ ok: true }) : res.status(401).json({ error: "Logged out" });
  // 5 tries a minute and 20 an hour per IP, so nobody can guess the password by trying lots of them
  if ((await limited(req, "login", 5)) || (await limited(req, "loginh", 20, 3600)))
    return res.status(429).json({ error: "Too many tries. Wait a bit and try again." });
  if (!checkPassword(b.password)) return res.status(401).json({ error: "Wrong password" });
  res.json({ ok: true, token: makeToken(7) });
}
