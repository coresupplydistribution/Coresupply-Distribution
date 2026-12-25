// Saves contact form enquiries in the Cloudflare D1 database (binding: DB).
const LIMITS = { name: 80, phone: 25, shop: 100, city: 60, message: 1200 };
const REQUIRED = ["name", "phone", "city", "message"];
const MAX_PER_DAY = 300; // stops a spam run from filling the database

export async function onRequestPost({ request, env }) {
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const url = new URL(request.url);
  const reply = (status, error) => {
    if (wantsJson) return Response.json(error ? { error } : { ok: true }, { status });
    if (error) return new Response(error, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    return Response.redirect(url.origin + "/contact?sent=1", 303);
  };

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return reply(403, "This form can only be used on our website.");
  if (Number(request.headers.get("Content-Length") || 0) > 20000) return reply(413, "The message is too long.");

  let data;
  try {
    data = (request.headers.get("Content-Type") || "").includes("application/json")
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return reply(400, "The form could not be read. Please try again.");
  }
  if (!data || typeof data !== "object") return reply(400, "The form could not be read. Please try again.");

  // Hidden field: people leave it empty, spam bots fill it in
  if (data.website) return reply(200);

  const row = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    row[key] = typeof data[key] === "string" ? data[key].trim() : "";
    if (row[key].length > max) return reply(400, `Please shorten the ${key} field.`);
  }
  if (REQUIRED.some((key) => !row[key])) return reply(400, "Fill in your name, phone, city and what you need.");
  if (!/^[+\d\s()-]+$/.test(row.phone) || row.phone.replace(/\D/g, "").length < 7) {
    return reply(400, "Check the phone number. It should contain only digits.");
  }

  try {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS enquiries (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, phone TEXT NOT NULL, shop TEXT, city TEXT NOT NULL, message TEXT NOT NULL)"
    ).run();
    const today = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM enquiries WHERE created_at > datetime('now', '-1 day')"
    ).first();
    if (today.n >= MAX_PER_DAY) return reply(429, "We cannot take more enquiries here today. Please call +92 315 4868534.");
    await env.DB.prepare("INSERT INTO enquiries (name, phone, shop, city, message) VALUES (?, ?, ?, ?, ?)")
      .bind(row.name, row.phone, row.shop, row.city, row.message).run();
  } catch (err) {
    console.error(err);
    return reply(500, "Your enquiry was not saved. Please call +92 315 4868534.");
  }
  return reply(200);
}
