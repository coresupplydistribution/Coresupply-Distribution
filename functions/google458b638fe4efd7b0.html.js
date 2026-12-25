// Proves to Google Search Console that this site is ours. Do not remove.
// It is a function because Cloudflare redirects plain .html files, and Google does not accept a redirect.
export const onRequestGet = () =>
  new Response("google-site-verification: google458b638fe4efd7b0.html", { headers: { "Content-Type": "text/html; charset=utf-8" } });
