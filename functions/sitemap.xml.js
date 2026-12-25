// List of pages for Google. New products are added by themselves.
import { listProducts, esc } from "../lib/products.js";

export async function onRequestGet(context) {
  const origin = "https://coresupply-distribution.pages.dev";
  const products = await listProducts(context).catch(() => []);
  const paths = ["/", "/products", ...products.map((p) => "/products/" + encodeURIComponent(p.slug)), "/about", "/contact", "/order"];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `<url><loc>${esc(origin + path)}</loc></url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
