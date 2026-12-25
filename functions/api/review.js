// Client reviews. Saved in the D1 table "reviews" with approved = 0.
// A review appears on the home page only after its "approved" value is changed to 1.
import { handleForm } from "../../lib/form.js";

export const onRequestPost = (context) => handleForm(context, {
  page: "/review",
  fields: { name: [80, true], shop: [100], city: [60, true], phone: [25, true], rating: [1, true], review: [600, true] },
  table: {
    name: "reviews",
    columns: "id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, shop TEXT, city TEXT NOT NULL, phone TEXT NOT NULL, rating INTEGER NOT NULL, review TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0",
  },
  check: (r) => (/^[1-5]$/.test(r.rating) ? "" : "Choose a rating from 1 to 5."),
  save: async (r) => {
    await context.env.DB.prepare("INSERT INTO reviews (name, shop, city, phone, rating, review) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(r.name, r.shop, r.city, r.phone, Number(r.rating), r.review).run();
  },
});
