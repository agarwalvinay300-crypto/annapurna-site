# Annapurna website

The real website for Annapurna, wholesale kitchen supplies in Guwahati.
It is plain HTML, CSS and JavaScript: no build step and nothing to install.
Open `index.html` in a browser to see it.

## What to change, and where

| To change | Edit this file |
|---|---|
| Phone numbers (WhatsApp and the second call number) | `js/site-config.js` (the page fills them in everywhere, including the WhatsApp buttons and Google's shop details) |
| Shop photos | `js/site-config.js`, the `photo:` line of each shop |
| Catalog items and category photos | `js/catalog.js` |
| Colours | the top of `css/style.css` (`:root`) |
| Words on the page | `index.html` |

See `images/README.md` for photo sizes and file names. Until photos are added, the site shows drawings.

## Put it online for free

### Option 1: Netlify (easiest, about 2 minutes)
1. Go to https://app.netlify.com/drop and sign up free.
2. Drag this whole `annapurna-site` folder onto the page.
3. Netlify gives you a link like `something.netlify.app`. The site is live.
4. To update later: open the site in Netlify, go to Deploys, and drag the folder in again.
5. Own domain (optional): in Netlify, Domain management > Add a domain, and follow its steps.

### Option 2: GitHub Pages
1. Make a free GitHub account and a new public repository, for example `annapurna-site`.
2. Upload every file and folder from this folder (Add file > Upload files), keeping the folders as they are.
3. In the repository: Settings > Pages > Source: Deploy from a branch > `main`, folder `/ (root)` > Save.
4. After a minute the site is at `https://YOUR-USERNAME.github.io/annapurna-site/`.

## After it is live on your own domain
1. In `index.html`, near the top, follow the note to add your full address (canonical and og:url) and the full address of `images/og-image.png`, so WhatsApp shows the sharing picture.
2. In `robots.txt` and `sitemap.xml`, replace `YOUR-DOMAIN` with your address.
3. Add the site to Google Search Console and your Google Business Profile for both shops.

## Notes
- Fonts load from Google Fonts. If they can't load, the page uses the phone's own font.
- The shop details for Google (name, address and phone for both shops) are added by `js/main.js` from `js/site-config.js`.
- Credit terms are never shown as a number of days. The FAQ says credit is agreed one to one for regular hotel and restaurant clients.
- The delivery map is an illustration of the areas you serve, drawn from approximate locality positions. It doesn't mark any client's location.
