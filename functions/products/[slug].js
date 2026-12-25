// One page per product, built from its row in the database
import { getProduct, picture, esc } from "../../lib/products.js";

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const origin = new URL(request.url).origin;
  let product;
  try {
    product = await getProduct(context, params.slug);
  } catch (err) {
    console.error(err);
    return new Response("Product details could not be loaded. Please try again in a moment.", { status: 500 });
  }
  if (!product) {
    const missing = await env.ASSETS.fetch(origin + "/404");
    return new Response(missing.body, { status: 404, headers: missing.headers });
  }

  let details = {};
  try { details = JSON.parse(product.details); } catch {}
  const rows = Object.entries(details)
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("");
  const main = `<section class="sec"><div class="wrap">
<a class="back" href="/products">All products</a>
<div class="item">${picture(product, 900, 675)}
<div><h1>${esc(product.name)}</h1><p>${esc(product.description)}</p>${rows ? `<dl>${rows}</dl>` : ""}
<a class="btn" href="/order?product=${encodeURIComponent(product.slug)}">Order now</a></div></div>
</div></section>`;

  const title = `${product.name} | CoreSupply Distribution`;
  const shell = await env.ASSETS.fetch(origin + "/products");
  const page = new Response(shell.body, { status: 200, headers: shell.headers });
  page.headers.delete("ETag");
  const content = (value) => ({ element: (el) => { el.setAttribute("content", value); } });
  return new HTMLRewriter()
    .on("title", { element: (el) => { el.setInnerContent(title); } })
    .on('meta[property="og:title"]', content(title))
    .on('meta[name="description"]', content(product.description))
    .on('meta[property="og:description"]', content(product.description))
    .on("main", { element: (el) => { el.setInnerContent(main, { html: true }); } })
    .transform(page);
}
