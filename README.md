# CoreSupply Distribution website

Plain HTML, CSS and JavaScript on Cloudflare Pages. There is no build step.

- `public/`: the pages, with `css/style.css` (colours at the top) and `js/main.js` (menu and form)
- `public/sw.js`: saves the site in the visitor’s browser so pages open at once
- `functions/api/enquiry.js`: backend that saves enquiries in the D1 database `coresupply-distributioncoresupply-enquiries`
- `lib/products.js`, `functions/products/`: product cards and product pages, read from the `products` table in the same database
- `wrangler.toml`: connects the site to that database
- Photos load from Unsplash under the Unsplash License (free for commercial use)

This repository is public. Never put passwords or secret keys in it.
