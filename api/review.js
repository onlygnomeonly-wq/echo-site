import { redis, str, getProduct, limited, discordSafe } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if ((await limited(req, "review", 6)) || (await limited(req, "reviewh", 20, 3600)))
    return res.status(429).json({ error: "Slow down a bit and try again later." });
  const b = req.body || {};
  const id = str(b.id, 80), vid = str(b.vid, 80), s = Math.round(Number(b.s));
  if (!/^[\w-]{8,80}$/.test(vid) || !(s >= 0 && s <= 5)) return res.status(400).json({ error: "Bad review" });
  const p = await getProduct(id);
  if (!p) return res.status(404).json({ error: "Plugin not found" });

  if (s === 0) { await redis.hdel("rv:" + id, vid); return res.json({ ok: true }); }

  const name = str(b.name, 32) || "Anonymous", t = str(b.t, 1500);
  const existed = await redis.hexists("rv:" + id, vid);
  const verified = (await redis.sismember("dlv:" + id, vid)) === 1;
  await redis.hset("rv:" + id, { [vid]: JSON.stringify({ name, s, t, at: Date.now(), v: p.version, verified }) });

  // Send it to Discord
  const hook = process.env.DISCORD_WEBHOOK;
  if (hook) {
    try {
      await fetch(hook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "Echo Reviews",
          allowed_mentions: { parse: [] },
          embeds: [{
            title: `${existed ? "Updated review" : "New review"} · ${p.name}`,
            description: t ? discordSafe(t).slice(0, 3000) : "*No comment*",
            color: 0x3d8bff,
            fields: [
              { name: "Rating", value: "★".repeat(s) + "☆".repeat(5 - s), inline: true },
              { name: "By", value: discordSafe(name), inline: true },
              { name: "Version", value: "v" + (p.version || "?"), inline: true },
              { name: "Verified download", value: verified ? "Yes ✅" : "No", inline: true },
            ],
            timestamp: new Date().toISOString(),
          }],
        }),
      });
    } catch (e) { /* review is still saved even if Discord fails */ }
  }
  res.json({ ok: true });
}
