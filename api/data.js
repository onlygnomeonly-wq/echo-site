import { redis, str, parse } from "./_lib.js";

export default async function handler(req, res) {
  const vid = str(req.query.vid, 80);
  const all = (await redis.hgetall("products")) || {};
  const products = Object.values(all).map(parse);
  const downloads = {}, reviews = {};
  if (products.length) {
    const pipe = redis.pipeline();
    for (const p of products) { pipe.get("dl:" + p.id); pipe.hgetall("rv:" + p.id); }
    const out = await pipe.exec();
    products.forEach((p, i) => {
      downloads[p.id] = Number(out[i * 2]) || 0;
      const h = out[i * 2 + 1] || {};
      reviews[p.id] = Object.entries(h).map(([who, v]) => {
        const r = parse(v);
        return { name: r.name, s: r.s, t: r.t, at: r.at, v: r.v, verified: !!r.verified, mine: who === vid };
      });
    });
  }
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ products, downloads, reviews });
}
