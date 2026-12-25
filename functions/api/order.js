// Orders. Saved in the D1 table "orders", then copied to the Google Sheet.
import { handleForm } from "../../lib/form.js";
import { sendOrdersToSheet } from "../../lib/sheet.js";

export const onRequestPost = (context) => handleForm(context, {
  page: "/order",
  fields: {
    product: [120, true], quantity: [6, true], unit: [10, true], notes: [600],
    name: [80, true], shop: [100], phone: [25, true], city: [60, true], address: [250, true],
  },
  table: {
    name: "orders",
    columns: "id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, product TEXT NOT NULL, quantity INTEGER NOT NULL, unit TEXT NOT NULL, notes TEXT, name TEXT NOT NULL, shop TEXT, phone TEXT NOT NULL, city TEXT NOT NULL, address TEXT NOT NULL, check_key TEXT NOT NULL, in_sheet INTEGER NOT NULL DEFAULT 0",
  },
  check: (r) => {
    if (!/^[1-9]\d*$/.test(r.quantity)) return "Quantity should be a whole number, 1 or more.";
    if (!["Packs", "Cartons"].includes(r.unit)) return "Choose packs or cartons.";
    return "";
  },
  save: async (r) => {
    const { meta } = await context.env.DB.prepare(
      "INSERT INTO orders (product, quantity, unit, notes, name, shop, phone, city, address, check_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(r.product, Number(r.quantity), r.unit, r.notes, r.name, r.shop, r.phone, r.city, r.address, crypto.randomUUID()).run();
    context.waitUntil(sendOrdersToSheet(context.env));
    return { number: "CSD-" + (1000 + meta.last_row_id) };
  },
});
