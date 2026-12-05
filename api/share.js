import { str, getProduct } from "./_lib.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// /p/<id> : gives Discord (and other apps) a preview card, then sends people to the plugin page
export default async function handler(req, res) {
  const id = str(req.query.id, 80);
  const p = /^[a-z0-9-]{1,80}$/.test(id) ? await getProduct(id) : null;
  const site = "https://" + (req.headers["x-forwarded-host"] || req.headers.host);
  const to = p ? `/#p-${id}` : "/";
  const img = p && (p.bannerUrl || (p.screenshots || [])[0]);
  const title = p ? `${p.name} v${p.version} · Echo Development` : "Echo Development";
  const desc = p ? (p.tagline || "Minecraft plugin by Echo Development") + " · Free download" : "Minecraft plugins by Echo Development";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=60");
  res.status(p ? 200 : 404).send(`<!doctype html><html><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Echo Development">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(site + "/p/" + id)}">
${img ? `<meta property="og:image" content="${esc(img)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="${esc(img)}">` : ""}
<meta name="theme-color" content="#3d8bff">
<meta http-equiv="refresh" content="0;url=${esc(to)}">
</head><body><script>location.replace(${JSON.stringify(to)})</script><a href="${esc(to)}">Open ${esc(p ? p.name : "Echo Development")}</a></body></html>`);
}
