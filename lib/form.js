// Shared handling for the enquiry, order and review forms.
export const PHONE = "+92 315 4868534";
const MAX_PER_DAY = 300; // stops a spam run from filling the database

const LABELS = {
  name: "your name", phone: "phone number", shop: "shop or company", city: "city", address: "address",
  product: "product", quantity: "quantity", unit: "unit", message: "message", notes: "other details", review: "review", rating: "rating",
};

// fields: { key: [maxLength, required] }. save(row) stores it and returns extra data for the reply.
export async function handleForm({ request, env }, { fields, table, page, check, save }) {
  const url = new URL(request.url);
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const fail = (status, error) => wantsJson
    ? Response.json({ error }, { status })
    : new Response(error, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const done = (extra) => wantsJson
    ? Response.json({ ok: true, ...extra })
    : Response.redirect(`${url.origin}${page}?sent=1`, 303);

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return fail(403, "This form can only be used on our website.");
  if (Number(request.headers.get("Content-Length") || 0) > 20000) return fail(413, "The message is too long.");

  let data;
  try {
    data = (request.headers.get("Content-Type") || "").includes("application/json")
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {}
  if (!data || typeof data !== "object") return fail(400, "The form could not be read. Please try again.");
  if (data.website) return done(); // hidden field that only spam bots fill in

  const row = {};
  for (const [key, [max, required]] of Object.entries(fields)) {
    row[key] = typeof data[key] === "string" ? data[key].trim() : "";
    if (required && !row[key]) return fail(400, `Please fill in: ${LABELS[key]}.`);
    if (row[key].length > max) return fail(400, `Please shorten: ${LABELS[key]}.`);
  }
  if (row.phone && (!/^[+\d\s()-]+$/.test(row.phone) || row.phone.replace(/\D/g, "").length < 7)) {
    return fail(400, "Check the phone number. It should contain only digits.");
  }
  const problem = check && check(row);
  if (problem) return fail(400, problem);

  const attempt = async () => {
    const today = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM ${table.name} WHERE created_at > datetime('now', '-1 day')`
    ).first();
    if (today.n >= MAX_PER_DAY) return fail(429, `We cannot take more here today. Please call ${PHONE}.`);
    return done(await save(row));
  };
  try {
    try {
      return await attempt();
    } catch (err) {
      if (!String(err.message).includes("no such table")) throw err;
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ${table.name} (${table.columns})`).run();
      return await attempt();
    }
  } catch (err) {
    console.error(err);
    return fail(500, `This was not saved. Please try again or call ${PHONE}.`);
  }
}
