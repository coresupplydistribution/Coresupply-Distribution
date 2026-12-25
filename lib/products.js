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

async function createTable(db) {
  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, name TEXT NOT NULL, image TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '{}', position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1)"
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
    await createTable(db);
    return run();
  }
}

export const listProducts = (db) =>
  query(db, async () => (await db.prepare("SELECT slug, name, image, alt FROM products WHERE visible = 1 ORDER BY position, name").all()).results);

export const getProduct = (db, slug) =>
  query(db, () => db.prepare("SELECT * FROM products WHERE slug = ? AND visible = 1").bind(slug).first());

export const esc = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function picture(product, width, height) {
  const src = product.image.startsWith(UNSPLASH)
    ? `${product.image}?auto=format&fit=crop&q=75&w=${width}&h=${height}`
    : product.image;
  return `<span class="pic"><img src="${esc(src)}" width="${width}" height="${height}" alt="${esc(product.alt)}"></span>`;
}

// Serves a page with its product cards filled in from the database
export async function pageWithProducts({ request, env }, limit) {
  const page = await env.ASSETS.fetch(request);
  if (!(page.headers.get("Content-Type") || "").includes("text/html")) return page;
  let products;
  try {
    products = await listProducts(env.DB);
  } catch (err) {
    console.error(err); // the page still works with the cards written in the HTML
    return page;
  }
  const cards = products.slice(0, limit)
    .map((p) => `<a class="good" href="/products/${encodeURIComponent(p.slug)}">${picture(p, 600, 400)}<h3>${esc(p.name)}</h3></a>`)
    .join("\n");
  const fresh = new Response(page.body, page);
  fresh.headers.delete("ETag"); // the content depends on the database, not only on the file
  return new HTMLRewriter()
    .on("[data-products]", { element: (el) => { el.setInnerContent(cards, { html: true }); } })
    .transform(fresh);
}
