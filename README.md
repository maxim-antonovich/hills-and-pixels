# My website

Open `index.html` in your browser to preview.

## 1. Fill in your details
Search the files for `EDIT:`. Every spot you need to change is marked.
- Your name: `index.html` (title, logo, footer)
- Your email: the booking page (`book.html`), the "Ready to start?" band on `index.html`, every page's footer, and the Privacy, Terms and Accessibility pages
- Portfolio: put images in `images/`, then replace each `<div class="thumb tX"></div>` with
  `<img src="images/your-file.jpg" alt="describe the image">`
- About me: write in your own voice

## 2. Make the booking form send to your inbox (free)
The form uses Web3Forms (https://web3forms.com). It emails every booking to your inbox.
Your access key is in `booking.js`, at the top under SITE SETTINGS (`WEB3FORMS_ACCESS_KEY`).
That key is public by design: it can only deliver form messages to your own inbox.
To change it, make a new key at web3forms.com and paste it there.

## 3. Put it online (free)
- **Netlify:** go to https://app.netlify.com/drop and drag this whole folder in. Done.
- Or **GitHub Pages** / **Vercel** if you prefer.
- Buy a domain (e.g. yourname.com, ~$10–15/yr) and connect it in Netlify's settings.

## 4. Good to know
- Fonts are stored in `fonts/` and `examples/fonts/`, not loaded from Google. Their licences are in `LICENSES.txt` in each folder.
- Each page has a security rule (Content-Security-Policy) that only allows files from this site, plus Web3Forms for the booking form. If you ever add something from another website (a video player, a map, analytics), that rule needs updating, or it will be blocked.
- The look of every page is in `site.css`, and the movement (ribbons, scroll effects, menus, pricing, random pictures) in `site.js`. The booking form and thank-you page also load `booking.js`. After changing one of them, raise the `?v=` number on its links in every page (for example `?v=5.1.0` to `?v=5.1.1`), so visitors' browsers fetch the new file instead of an old saved copy.
- The logo lives in `images/brand/`: `logo-black.svg` (for light backgrounds), `logo-white.svg` (for dark backgrounds), plus the original PNGs. The top bar on every page draws the same mark inline, in the text colour, so it turns white over dark sections. `favicon.svg` is the icon every page links to: black on light browsers, white on dark ones, with a see-through background. `favicon.ico` (16/32/48, white background) is not linked; it only sits at the site root as a fallback for older browsers and tools that look for it there, and `apple-touch-icon.png` (180×180) is the iPhone home-screen icon.
- Page addresses are clean: `hillsandpixels.ca/portfolio`, not `/portfolio.html`. The files still end in `.html`; the web host serves `portfolio.html` when someone visits `/portfolio`. So when you link to a page, leave `.html` off (`href="services"`, and `href="./"` for the home page). Previewing from the files on your computer still works: `site.js` adds `.html` back there. The Portfolio page's file is `portfolio.html`. `work.html`, `about.html` and `examples.html` are tiny pages that send old links on to `/portfolio`.
- `.gitignore` keeps private files (.env, notes, anything named "secret" or "private", .DS_Store) out of GitHub.
- `sitemap.xml` lists every page you want on Google, by its clean address. `robots.txt` points search engines to it. When you add or remove a page, update `sitemap.xml` too, and change a page's `<lastmod>` date when you make a real change to its content. Pages that shouldn't be on Google (`404`, `thank-you`, and the `work` and `about` redirects) are left out on purpose.
- Project labels: every website and logo says in its small grey line whether it's a **concept** (sample work I designed myself) or a **client project** (paid work), written as a phrase, for example `Café concept, styled like a hand-drawn sticker zine` or `Client project, an art school in London, Ontario`.
- House style (December 2026), so the site never looks generic: no arrows on buttons or links; no middle dots (·) or em dashes between words, use commas or full sentences; no small labels or numbers above section headings ("01 What I make"); no italic or coloured words inside headings; no pills or badges above headlines; no coloured rules down the left of quotes or lists; no checkmark or ring bullets (lists are plain lines split by thin rules); no rows of three cards (feature and service lists are lines with the heading on the left); no "Recommended" badge on prices; no line-style icon sets; no pure white (#fff) backgrounds (`--white` is an off-white); corners are crisp (`--r` 4px, `--r-sm` 2px), except pill buttons and round things. Avoid the words "quiet" and "real", and sentences of one or two words. Every picture needs real alt text, and each page has exactly one `<h1>`. Website buttons say "View concept" or "View project" to match. The labels live in `portfolio.html` and in the case rows on the home page and service pages. Projects have no dates.
- Business details for Google: every page has the same `application/ld+json` block in its `<head>` (name, email, phone, area served, prices, and a `sameAs` link to the Google Business Profile). If any of those details change, update the block on every page, and keep the phone and prices matching the Google Business Profile and `llms.txt`. `services.html` also has an FAQ block that must match the questions and answers on the page word for word. TODO: add social media links to `sameAs` when you have them.
- `llms.txt` is a plain-text summary of the business for AI search tools (ChatGPT, Perplexity, Google's AI answers). Update it when prices, services or contact details change.
- The concept websites in `examples/` have `noindex` so Google doesn't list made-up businesses under your name. The Portfolio page links to all of them, and each one's back button returns there.
- Graphic design (business cards, flyers, menus, social posts) is on the Portfolio's Graphic Design tab. The images are in `images/graphics/` (JPEG, 1600px on the long side). The 4 creative business cards are fixed in the top row (their tiles have no `cycle-tile` class, so they never swap). The 4 boxes below cycle like the Brand Logos tab, through the pieces waiting in `<template id="graphic-pool">`. To add one, save the image there, copy an `<article>` into the pool and set its `--logo-bg` to the colour around the edge of the picture.
- Town pages: `web-design-milton.html`, `web-design-georgetown.html` and `web-design-acton.html` are written for people searching "web design" plus a town. Each has its own text (Google ignores copy-paste town pages), a Service, Breadcrumb and FAQ block in its `<head>` (keep the FAQ word for word with the page), and links from the footer, the home page and Services. If your prices change, update them on these pages too.
- Google rating: the line "5.0 on Google" appears on the home page, the booking page and the three town pages, and in `llms.txt`. When your rating changes, search the files for "5.0 on Google" and update every spot.
- Care plan: $45 CAD a month, on the Services page (under Packages), in the schema offers on every page, and in `llms.txt`. Change all three if the price changes.
- Service pages: `website-design.html`, `logo-design.html` and `graphic-design.html` repeat the packages from `services.html`. If you change a price or package, change it on these pages too (and in their schema blocks).
- `website-cost-ontario.html` is a guide that quotes competitors' prices as of December 2026. Check and update it every few months, and change the "Updated" date at the top and `dateModified` in its schema.
- `websites-for-contractors.html` is for trades (renovators, roofers, landscapers) and repeats the website prices; update it if they change. `start-a-business-halton-hills.html` is a guide for new local businesses that links to Halton Region and Town programs. Check those links and the Starter Company Plus details once or twice a year.
- Contact preferences: texting is the preferred way to reach Maxim. The phone lines say "text or call" on the service and town pages, and "Text me, it's the quickest way" on the home and booking pages.
- Promise after launch: small website fixes are free for two weeks after launch. It's in `terms.html` (Revisions) and the website design FAQ. Hosting is on Cloudflare (website design FAQ).
- `mission.html` (My Mission) is in the top menu on every page, between "How it works" and "Services". It says Maxim is a Sheridan College student in Georgetown. Update it when that changes.
- `nonprofits.html`: Maxim designs for Halton Hills non-profits and community groups at no cost, a limited number of projects a year. On purpose, the page never uses the word "free" (it says "no cost" and "my contribution"); keep it that way. It has no booking button, only phone and email, including in its top menu.
- Opening hours: 9 a.m. to midnight every day, matching the Google Business Profile. They're in the business details for Google (`openingHoursSpecification`) on every page, and in `llms.txt`. If you change your hours on Google, change them here too.
