// Copies new orders to the Google Sheet through its Apps Script address (ORDER_SHEET_URL in wrangler.toml).
// Only the order number and its key are sent. The script then reads the order from /api/order-check.
// If Google does not answer, the order stays in the database and is sent again with the next order.
export async function sendOrdersToSheet(env) {
  if (!env.ORDER_SHEET_URL) return;
  const { results } = await env.DB.prepare(
    "SELECT id, check_key FROM orders WHERE in_sheet = 0 ORDER BY id DESC LIMIT 10"
  ).all();
  for (const order of results.reverse()) {
    try {
      const res = await fetch(env.ORDER_SHEET_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, key: order.check_key }),
      });
      if ((await res.text()).trim() === "saved") {
        await env.DB.prepare("UPDATE orders SET in_sheet = 1 WHERE id = ?").bind(order.id).run();
      }
    } catch (err) {
      console.error(err);
    }
  }
}
