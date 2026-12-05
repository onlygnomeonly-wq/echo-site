import { del } from "@vercel/blob";
import { redis, isAdmin, str, https, getProduct } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!isAdmin(req)) return res.status(401).json({ error: "Admin login needed" });
  const b = req.body || {};

  if (b.action === "delete") {
    const id = str(b.id, 80), p = await getProduct(id);
    if (!p) return res.status(404).json({ error: "Not found" });
    await redis.hdel("products", id);
    await redis.del("dl:" + id, "dlv:" + id, "rv:" + id);
    const files = [p.fileUrl, p.bannerUrl, ...(p.screenshots || [])].filter((u) => u && u.includes(".blob.vercel-storage.com"));
    if (files.length) await del(files).catch(() => {});
    return res.json({ ok: true });
  }

  if (b.action === "save") {
    const x = b.product || {};
    const id = str(x.id, 60);
    if (!/^[a-z0-9-]{1,60}$/.test(id)) return res.status(400).json({ error: "Bad id" });
    const n = Date.now();
    const p = {
      id,
      name: str(x.name, 40) || "Untitled",
      tagline: str(x.tagline, 110),
      categories: Array.isArray(x.categories) ? x.categories.filter((v) => typeof v === "string").slice(0, 10).map((v) => v.slice(0, 30)) : [],
      category: str(x.category, 30),
      mc: str(x.mc, 40),
      version: str(x.version, 20) || "1.0.0",
      desc: str(x.desc, 20000),
      platforms: Array.isArray(x.platforms) ? x.platforms.filter((v) => typeof v === "string").slice(0, 10).map((v) => v.slice(0, 20)) : [],
      link: https(x.link),
      fileUrl: https(x.fileUrl),
      fileName: str(x.fileName, 120),
      bannerUrl: https(x.bannerUrl),
      screenshots: Array.isArray(x.screenshots) ? x.screenshots.map(https).filter(Boolean).slice(0, 12) : [],
      createdAt: Number(x.createdAt) || n,
      updatedAt: Number(x.updatedAt) || n,
      updates: Array.isArray(x.updates) ? x.updates.slice(-100).map((u) => ({ v: str(u.v, 20), n: str(u.n, 3000), at: Number(u.at) || n })) : [],
    };
    await redis.hset("products", { [id]: JSON.stringify(p) });
    return res.json({ ok: true, product: p });
  }
  res.status(400).json({ error: "Unknown action" });
}
