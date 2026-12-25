# CoreSupply Distribution website

Plain HTML, CSS and JavaScript on Cloudflare Pages. There is no build step.

- `public/`: the pages, with `css/style.css` (colours at the top) and `js/main.js` (menu and form)
- `public/sw.js`: saves the site in the visitor’s browser so pages open at once
- `functions/api/`: backend for the contact, order and review forms. Everything is saved in the D1 database `coresupply-distributioncoresupply-enquiries`
- `google-sheet/Code.gs`: script inside the Google Sheet that receives orders; its address is `ORDER_SHEET_URL` in `wrangler.toml`
- Reviews appear on the home page after `approved` is set to 1 in the `reviews` table
- `lib/products.js`, `functions/products/`: product cards and product pages, read from the `products` table in the same database
- `wrangler.toml`: connects the site to that database
- Photos load from Unsplash under the Unsplash License (free for commercial use)

This repository is public. Never put passwords or secret keys in it.
