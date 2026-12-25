// Products live in the D1 database (binding: DB), table "products".
// The list below is only used once, to fill the table when it does not exist yet.
const UNSPLASH = "https://images.unsplash.com/photo-";
const FIRST_PRODUCTS = [
  {
    slug: "taped-diapers",
    name: "Pampers taped diapers",
    image: UNSPLASH + "1544268211-ba72491bf350",
    alt: "Newborn baby’s legs in a white diaper",
    description: "Diapers with a tape on each side. The tapes open and close, so the fit can be adjusted while the baby is lying down.",
    details: { Brand: "Pampers", Type: "Taped diaper", "Suited to": "Newborns and younger babies" },
  },
  {
    slug: "pants",
    name: "Pampers pants",
    image: UNSPLASH + "1580835619786-7f0747475dc7",
    alt: "Baby in yellow clothes crawling",
    description: "Diapers that pull on like underwear, with a stretchy waistband. They are easier to put on a baby who will not lie still.",
    details: { Brand: "Pampers", Type: "Pull-up diaper pants", "Suited to": "Babies who are crawling or walking" },
  },
  {
    slug: "other-products",
    name: "Other products",
    image: UNSPLASH + "1766040923580-16ad32fae8b4",
    alt: "Pile of cardboard cartons",
    description: "We are starting with Pampers and plan to add products from more trusted brands. New products will be listed here as they arrive.",
    details: {},
  },
];

async function createTables(db) {
  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, name TEXT NOT NULL, image TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '{}', position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1)"
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, shop TEXT, city TEXT NOT NULL, phone TEXT NOT NULL, rating INTEGER NOT NULL, review TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0)"
    ),
    ...FIRST_PRODUCTS.map((p, i) =>
      db.prepare("INSERT OR IGNORE INTO products (slug, name, image, alt, description, details, position) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(p.slug, p.name, p.image, p.alt, p.description, JSON.stringify(p.details), i + 1)
    ),
  ]);
}

async function query(db, run) {
  try {
    return await run();
  } catch (err) {
    if (!String(err.message).includes("no such table")) throw err;
    await createTables(db);
    return run();
  }
}

// Keeps database answers close to the visitor for a minute, so most page views skip the database
async function remember({ env, waitUntil }, name, run) {
  const key = new Request("https://coresupply-distribution.pages.dev/_db/" + encodeURIComponent(name));
  const saved = await caches.default.match(key).catch(() => null);
  if (saved) return saved.json();
  const value = await query(env.DB, run);
  waitUntil(caches.default.put(key, Response.json(value, { headers: { "Cache-Control": "max-age=60" } })).catch(() => {}));
  return value;
}

export const listProducts = (context) =>
  remember(context, "list", async () =>
    (await context.env.DB.prepare("SELECT slug, name, image, alt FROM products WHERE visible = 1 ORDER BY position, name").all()).results);

export const getProduct = (context, slug) =>
  remember(context, "item-" + slug, () =>
    context.env.DB.prepare("SELECT * FROM products WHERE slug = ? AND visible = 1").bind(slug).first());

export const esc = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function picture(product, width, height) {
  const src = product.image.startsWith(UNSPLASH)
    ? `${product.image}?auto=format&fit=crop&q=75&w=${width}&h=${height}`
    : product.image;
  return `<span class="pic"><img src="${esc(src)}" width="${width}" height="${height}" alt="${esc(product.alt)}"></span>`;
}

export const listReviews = (context) =>
  remember(context, "reviews", async () =>
    (await context.env.DB.prepare("SELECT name, shop, city, rating, review FROM reviews WHERE approved = 1 ORDER BY id DESC LIMIT 6").all()).results);

const card = (p) =>
  `<a class="good" href="/products/${encodeURIComponent(p.slug)}">${picture(p, 600, 400)}<h3>${esc(p.name)}</h3></a>`;

const reviewCard = (r) => `<figure class="review">
<p class="stars" role="img" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}<span>${"★".repeat(5 - r.rating)}</span></p>
<blockquote>${esc(r.review)}</blockquote>
<figcaption><b>${esc(r.name)}</b>${esc([r.shop, r.city].filter(Boolean).join(", "))}</figcaption>
</figure>`;

// Serves a page with its product cards, order choices and reviews filled in from the database.
// If the database does not answer, the page still works with what is written in the HTML.
export async function pageFromDatabase(context, { limit, reviews: withReviews } = {}) {
  const orNull = (promise) => promise.catch((err) => { console.error(err); return null; });
  const [page, products, reviews] = await Promise.all([
    context.env.ASSETS.fetch(context.request),
    orNull(listProducts(context)),
    withReviews ? orNull(listReviews(context)) : null,
  ]);
  if (!(page.headers.get("Content-Type") || "").includes("text/html")) return page;
  const fresh = new Response(page.body, page);
  fresh.headers.delete("ETag"); // the content depends on the database, not only on the file
  const fill = (html) => ({ element: (el) => { el.setInnerContent(html, { html: true }); } });
  let rewriter = new HTMLRewriter();
  if (products) {
    rewriter = rewriter
      .on("[data-products]", fill(products.slice(0, limit).map(card).join("\n")))
      .on("[data-product-options]", fill(products.map((p) => `<option data-slug="${esc(p.slug)}">${esc(p.name)}</option>`).join("")));
  }
  if (reviews && reviews.length) rewriter = rewriter.on("[data-reviews]", fill(reviews.map(reviewCard).join("\n")));
  return rewriter.transform(fresh);
}
