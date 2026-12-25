// The Google Sheet calls this to confirm that an order is real before adding it.
// Each order has its own random key, so nobody can read orders by guessing numbers.
export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const headers = { "Cache-Control": "no-store" };
  const order = await env.DB.prepare(
    "SELECT id, created_at, product, quantity, unit, notes, name, shop, phone, city, address FROM orders WHERE id = ? AND check_key = ?"
  ).bind(Number(params.get("id")) || 0, params.get("key") || "").first().catch(() => null);
  return order ? Response.json(order, { headers }) : Response.json({ error: "Not found" }, { status: 404, headers });
}
