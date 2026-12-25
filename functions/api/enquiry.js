// Contact form. Saved in the D1 table "enquiries".
import { handleForm } from "../../lib/form.js";

export const onRequestPost = (context) => handleForm(context, {
  page: "/contact",
  fields: { name: [80, true], phone: [25, true], shop: [100], city: [60, true], message: [1200, true] },
  table: {
    name: "enquiries",
    columns: "id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, phone TEXT NOT NULL, shop TEXT, city TEXT NOT NULL, message TEXT NOT NULL",
  },
  save: async (r) => {
    await context.env.DB.prepare("INSERT INTO enquiries (name, phone, shop, city, message) VALUES (?, ?, ?, ?, ?)")
      .bind(r.name, r.phone, r.shop, r.city, r.message).run();
  },
});
