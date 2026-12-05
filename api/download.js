import { redis, str, getProduct } from "./_lib.js";

// Counts the download, remembers who downloaded (for "Verified download"), then sends them to the file
export default async function handler(req, res) {
  const id = str(req.query.id, 80), vid = str(req.query.vid, 80);
  const p = id && (await getProduct(id));
  const url = p && (p.fileUrl || p.link);
  if (!url) return res.status(404).send("Not found");
  await redis.incr("dl:" + id);
  if (vid) {
    await redis.sadd("dlv:" + id, vid);
    const raw = await redis.hget("rv:" + id, vid);
    if (raw) {
      const r = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!r.verified) await redis.hset("rv:" + id, { [vid]: JSON.stringify({ ...r, verified: true }) });
    }
  }
  res.setHeader("Cache-Control", "no-store");
  res.redirect(302, p.fileUrl ? p.fileUrl + (p.fileUrl.includes("?") ? "&" : "?") + "download=1" : url);
}
