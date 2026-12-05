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
    const before = await getProduct(id);
    await redis.hset("products", { [id]: JSON.stringify(p) });
    // announce new plugins (and new versions) in Discord
    const isNew = !before, newVersion = before && before.version !== p.version;
    const hook = process.env.NEW_PLUGIN_WEBHOOK || process.env.DISCORD_WEBHOOK;
    if (hook && (isNew || newVersion)) {
      const site = "https://" + (req.headers["x-forwarded-host"] || req.headers.host);
      const last = (p.updates || [])[p.updates.length - 1];
      const fields = [
        { name: "Version", value: "v" + p.version, inline: true },
        p.categories.length && { name: "Category", value: p.categories.join(", "), inline: true },
        p.platforms.length && { name: "Works on", value: p.platforms.join(", "), inline: true },
        newVersion && last && last.n && { name: "What changed", value: last.n.slice(0, 1000) },
      ].filter(Boolean);
      try {
        await fetch(hook, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            username: "Echo Development",
            allowed_mentions: { parse: [] },
            embeds: [{
              title: (isNew ? "🆕 New plugin: " : "⬆️ Update: ") + p.name + (isNew ? "" : " v" + p.version),
              url: site + "/p/" + id,
              description: (p.tagline || "") + "\n\n[**Download here**](" + site + "/p/" + id + ")",
              color: 0x3d8bff,
              fields,
              ...(p.bannerUrl ? { image: { url: p.bannerUrl } } : {}),
              timestamp: new Date().toISOString(),
            }],
          }),
        });
      } catch (e) { /* plugin is saved even if Discord fails */ }
    }
    return res.json({ ok: true, product: p });
  }
  res.status(400).json({ error: "Unknown action" });
}
