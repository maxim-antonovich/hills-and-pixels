# Performance

Work done December 7, 2026. Each group of changes is its own git commit, so any one can be undone on its own.

## The stack

| | |
|---|---|
| Framework | None. Hand-written HTML, CSS and JavaScript |
| Build tool / package manager | None. No `package.json`, files are served exactly as written |
| Hosting | GitHub Pages (remote `maxim-antonovich/my-website2`). The README also mentions Netlify |
| Rendering | Static HTML. Small scripts add effects. The home page builds its featured cards and "Selected work" from `work.html` in the browser |
| CSS | One shared `styles.css` (font rules included), plus one `style.css` per example site |
| JavaScript | `boot.js` (theme, in `<head>`), `script.js`, `a11y.js`, `work.js` (Portfolio only), `examples/back-button.js` (example sites). No libraries |
| Third parties | Web3Forms (when the booking form is sent) and Google Fonts (the home page's rotating word only) |
| Fonts | Self-hosted WOFF2 with `font-display: swap`, except the rotating word's four fonts from Google Fonts |
| Backend / database | None |

## Results: before and after

### How it was measured
- **Tool:** Lighthouse 13 in headless Chrome.
- **Server:** a local server set up like GitHub Pages: gzip for text files, a 10-minute cache.
- **Conditions:** "Mobile" is Lighthouse's default: a slow 4G connection and a slowed-down phone processor. "Desktop" is its desktop preset.
- **What the scores leave out:** they don't include GitHub's real response time.
- **Home page:** its featured cards and "Selected work" are random on every load, so its mobile figures are the median of 5 runs.
- **Page weight:** what downloads while the page opens, before any scrolling.

**Before** = commit `c1a3586`, after the hero change and before the speed work. **After** = commit `001dadb`.

| Page | Mobile score | Mobile LCP | CLS (worst of mobile/desktop) | Desktop score | Desktop LCP | Page weight |
|---|---|---|---|---|---|---|
| Home | 93–96 → **99–100** | 3.15 s → **1.95 s** | 0.060 → **0.003** | 100 → 100 | 0.6 s → 0.4 s | 550–660 KB → **≈300 KB** |
| Portfolio | 65 → **94** | 4.7 s → **3.0 s** | 0.367 → **0.001** | 98 → **100** | 0.9 s → 0.6 s | 1,036 KB → **547 KB** |
| Examples | 98 → **100** | 1.2 s → 1.2 s | 0.079 → **0.002** | 100 → 100 | 0.3 s → 0.3 s | 569 KB → **209 KB** |
| Services | 100 → 100 | 1.2 s → 1.2 s | 0.003 → 0.001 | 100 → 100 | 0.3 s → 0.3 s | 63 KB → 63 KB |
| Music artist | 75 → 77 | 17.1 s → **7.1 s** | 0.197 → **0.000** | 75 → **95** | 2.8 s → **1.5 s** | 4,836 KB → **1,617 KB** |
| Restaurant | 68 → **87** | 9.8 s → **4.1 s** | 0.165 → **0.052** | 93 → **99** | 1.7 s → **0.8 s** | 2,716 KB → **569 KB** |
| Law firm | 75 → **96** | 8.8 s → **2.8 s** | 0.012 → 0.012 | 95 → **100** | 1.5 s → **0.6 s** | 2,288 KB → **459 KB** |
| Contractor | 100 → 100 | 1.0 s → 1.0 s | 0.001 → 0.001 | 97 → **100** | 1.3 s → **0.5 s** | 3,199 KB → **238 KB** |
| Dental clinic | 94 → **100** | 3.1 s → **1.5 s** | 0.013 → 0.013 | 100 → 100 | 0.2 s → 0.2 s | 1,102 KB → **116 KB** |
| Car dealership | 99 → **100** | 2.2 s → **1.7 s** | 0.008 → 0.008 | 100 → 100 | 0.5 s → 0.5 s | 729 KB → **227 KB** |
| Car detailing | 100 → 100 | 0.9 s → 0.9 s | 0.109 → **0.022** | 97 → **100** | 0.2 s → 0.2 s | 1,387 KB → **167 KB** |
| Café | 100 → 100 | 1.1 s → 0.9 s | 0.005 → 0.005 | 100 → 100 | 0.2 s → 0.2 s | 1,789 KB → **666 KB** |
| Medical clinic | 100 → 100 | 1.0 s → 1.0 s | 0.014 → 0.014 | 100 → 100 | 0.2 s → 0.2 s | 554 KB → **134 KB** |

- **Total Blocking Time** (how long scripts freeze the page) was 0–8 ms before and is 0–64 ms after on every page. The site's scripts are small, and none of them blocks the page long enough to matter.
- **Example sites after a full scroll** (everything downloaded), measured in Safari's engine:
  - music artist 4.8 MB → 3.5 MB
  - contractor 3.2 MB → 0.77 MB
  - restaurant 2.7 MB → 1.2 MB
  - law firm 2.3 MB → 0.93 MB
  - café 1.8 MB → 0.82 MB
  - car detailing 1.4 MB → 0.45 MB
  - dental 1.1 MB → 0.39 MB
  - car dealership 0.73 MB → 0.29 MB
  - medical 0.55 MB → 0.24 MB
- **Files on disk:** example photos 17.3 MB of JPEG, plus 7.0 MB of AVIF copies (the JPEGs stay as the fallback). Main-site fonts: 1.0 MB → 0.6 MB, and most of what's left is the OpenDyslexic font, which only loads when a visitor turns it on.

### Checks after the changes
- **Pixel comparison:** every page (8 main pages, 9 example sites) was screenshotted top to bottom at 1440 px and 390 px, before and after, in Safari's engine and in Chrome, and compared pixel by pixel.
  - The only differences: the new Google Fonts paragraph in the Privacy Policy, the random cards on the home page, and animations caught at a different moment.
  - The restaurant's booking dropdowns had grown 3 px in Chrome; that was found this way and fixed.
- **Hero word:** shown in its four fonts. The Google Fonts versions match the old local copies pixel for pixel.
- **Features clicked through in Chrome:**
  - Home: the card arrows, the light/dark switch, the rotating word and its fonts, and the booking form (it still refuses to send when empty).
  - Phones: the Menu panel, with all five links.
  - Portfolio: the AVIF portrait and the tiles.
  - Example sites: photos load as you scroll, in AVIF.
  - The dyslexia-friendly font still loads.
- **Errors:** no script errors, blocked requests or failed downloads on any page, and no sideways scrolling.

## What changed

### Images
- **Example-site photos:** all 59 now have an AVIF copy next to the JPEG.
  - Quality 0.85: it keeps fine detail like the line hatching in the restaurant drawings, which lower settings softened.
  - Browsers that can choose a format get the AVIF; others get the JPEG.
- **Photos load as their section nears the screen.** They used to all download when the page opened.
  - Photo boxes now name their picture in `data-img` (plus `data-avif`), and `examples/back-button.js` loads it when the box's section comes within a screen of view.
  - It watches the section, not the box, so sliding galleries are ready before they slide in.
  - Visitors with JavaScript turned off see the empty photo boxes (these are demo pages).
- **First photo:** each example site preloads its first photo, so the top of the page isn't held up.
- **Portfolio portrait:** a 1100 px AVIF copy (113 KB instead of 231 KB) through `<picture>`, with high download priority. It also holds its space while loading.
- **Removed:** `examples/car-detailing/images/hero.jpg`, which nothing used.

### Fonts
- **The rotating word's fonts** (Instrument Serif, Fraunces, Bricolage Grotesque, Playfair Display) now come from Google Fonts, as you asked.
  - Only the letters of "Websites / Graphics / Designs" are requested: 17 KB instead of 257 KB.
  - `script.js` adds the stylesheet, so it never holds up the first paint (the first word change is 3 s in).
  - The home page's security rule allows Google Fonts, and the Privacy Policy says that Google receives visitors' IP addresses.
- **Preview card fonts:** the names on the small website previews use cut-down copies of their fonts in `fonts/previews` (plain English characters, one weight each): 505 KB → 144 KB.
- **One less file blocking the first paint:** `fonts/fonts.css` was merged into the top of `styles.css`, and Space Grotesk is preloaded.
- **No jump when fonts arrive.** While a font loads, text shows in a common system font resized to take up the same space:
  - main site: Arial in place of Space Grotesk
  - music artist, restaurant and car detailing: Arial Black, Courier New, Georgia or Arial, plus a capitals-sized one for the restaurant's all-caps labels
  - This removed most of the layout shift.
- **Phone top bar:** it keeps one height before and after the Menu button is added. It used to shrink 10 px and jolt the page.

### Loading order
- **Featured cards:** the home page starts fetching `work.html` (which the cards are built from) straight away, and the front card's image gets high priority.
- **Prefetch on hover:** links to other pages of the site start downloading when the pointer rests on them, or a finger touches them. That works in Chrome, Edge and Firefox. Safari doesn't support it and skips it.

### Smoothness (earlier the same day, plus one fix)
- **Hero:** manual card deck. The shared 3-second clock, the countdown dots, the card-shadow animation and the blur inside the 3D stack are gone.
- **Buttons that swell toward the cursor:** they measure themselves once per frame, not several times, and do nothing on scroll when the mouse is off the page.
- **Portfolio:** the tile layout is recalculated at most once per frame while the window resizes.

### Keeping it fast
- **`size-check.py`:** it fails if a page's HTML, CSS or JS, a font or a photo grows past its budget, or if a photo box marked `data-avif` is missing its `.avif`. Run it with `python3 size-check.py` before putting changes online. The README says so too.

## Skipped, and why
- **Build step (minifying HTML, CSS and JS):** it would save about 8–10 KB gzipped. In return the site would need Node and a build command before every upload. That's not worth it for a hand-edited site.
- **Bundle analysis, tree-shaking, code splitting, unused dependencies:** there's no bundler and no libraries.
- **Framework image components, re-render tuning, hydration:** there's no framework.
- **Third-party scripts, embeds, Partytown, video, GIFs, icon fonts:** there are none (icons are already inline SVG).
- **Backend, database, API speed:** it's a static site.
- **`content-visibility: auto`:** pages have fewer than 520 elements, so the gain is tiny. It could also make the scroll bar jump and break returning to your place with Back.
- **Inlining the critical CSS:** `styles.css` is 19 KB gzipped and is shared, so it's cached from the second page on. Inlining it would make every page heavier on every visit.
- **Smaller photo versions for phones:** on Retina iPhones the music artist's full-width photos are displayed at about 1200 px, which is their actual size. A smaller copy would only help lower-resolution phones (and the Lighthouse score), at a visible cost on iPhones.
- **The music-artist photos stay heavy** (1.6 MB on opening, phone score 77). They are deliberately grainy, and random grain hardly compresses, even as AVIF. The real fix is a content change (see next steps).
- **Logos:** the logos are WebP, 15–50 KB each. Converting them would save about 100 KB on Portfolio, but the logo cards are built by script in three places, so the change isn't worth the risk yet.
- **Service worker:** it doesn't fit a small portfolio site. Repeat visits are already quick, and a service worker can serve stale pages after an update.
- **Speculation Rules:** they would need the inline-script permission added to every page's security rule. The hover prefetch does the same job without that.

## Next steps that need you
1. **Hosting.** GitHub Pages caches every file for only 10 minutes, uses gzip (not Brotli), and doesn't allow custom headers. Moving to Cloudflare Pages or Netlify (both free) would allow:
   - Brotli
   - a one-year cache for fonts and images (`Cache-Control: public, max-age=31536000, immutable`; the `?v=` numbers already handle updates)
   - a short cache for HTML

   I can add the `_headers` file if you switch.
2. **Custom domain.** When hillsandpixels.ca is connected, run Lighthouse or PageSpeed Insights on the live site. The numbers above are from a local server and don't include GitHub's real response time.
3. **Music-artist photos.** For a faster page, save these with less grain or at a smaller size (they're shown black-and-white with extra contrast, so softer originals would still look the part). Then make new `.avif` copies.
4. **New example photos.** Add a `.avif` copy next to each new `.jpg` and keep `data-avif` on its box, or remove `data-avif`. `size-check.py` catches a missing copy.
5. **Optional:** convert the logos to AVIF (about 100 KB saved on Portfolio). I'd do it as a separate change.

---

## Appendix: Phase 1 baseline (December 7, 2026, measured in Safari's engine)

This was recorded before Node.js and Lighthouse were installed; the Lighthouse "before" figures in the table above were taken afterwards, on the same version of the site.

### How it was measured
- **Lighthouse could not be run yet.** Node.js wasn't installed on this Mac, and Lighthouse needs it.
- **Instead:** every page was loaded in WebKit, Safari's engine, from a local server.
  - Viewports: 1440×900 (desktop) and 390×844 (phone), with Retina scaling.
  - Each page was scrolled top to bottom so that anything lazy-loaded would load.
- **Page weight** counts the bytes a visitor downloads. Text files (HTML, CSS, JS) are counted gzipped, the way GitHub Pages sends them.
- **Timings:** the local server answers instantly, so FCP and LCP below only show the browser's own work, not real network delays.
- **Download time** is an estimate at 1.6 Mbit/s, the mobile connection Lighthouse simulates.
- **CLS and INP** can't be read in WebKit (it doesn't report layout shifts or interaction timing).

### Main pages (desktop)

| Page | Requests | Weight | Images | Fonts | JS | CSS | FCP / LCP (local) | Est. download at 1.6 Mbit/s |
|---|---|---|---|---|---|---|---|---|
| Home | 23 | 622 KB | 188 KB | 385 KB (9 files) | 17 KB | 19 KB | ≈0.1 s / 0.15 s* | 3.1 s |
| Portfolio | 27 | 1,031 KB | 455 KB | 527 KB (10 files) | 22 KB | 19 KB | 0.07 s / 0.10 s | 5.2 s |
| Examples | 16 | 565 KB | 0 | 527 KB (10 files) | 17 KB | 19 KB | 0.03 s / 0.03 s | 2.8 s |
| Services, Accessibility, Privacy, Terms, 404 | 7 | ≈60 KB | 0 | 22 KB | 17 KB | 19 KB | ≈0.03 s | 0.3 s |

\* The first test run of the home page reported FCP 2.4 s. That was the test browser starting up cold; a repeat run on the phone viewport gave 0.08 s.

Phone figures are the same, except the home page: 20 requests, 532 KB.

### Example sites (desktop; phone is the same)

| Example | Requests | Weight | Photos | Fonts | Est. download at 1.6 Mbit/s |
|---|---|---|---|---|---|
| Music artist | 14 | **4,833 KB** | 4,761 KB (6) | 62 KB | 24 s |
| Contractor | 24 | **3,194 KB** | 3,012 KB (10) | 168 KB | 16 s |
| Restaurant | 14 | **2,713 KB** | 2,366 KB (5) | 335 KB | 14 s |
| Law firm | 13 | **2,285 KB** | 1,989 KB (4) | 286 KB | 11 s |
| Café | 13 | 1,786 KB | 1,602 KB (5) | 170 KB | 9 s |
| Car detailing | 16 | 1,384 KB | 1,306 KB (8) | 66 KB | 7 s |
| Dental clinic | 17 | 1,098 KB | 1,014 KB (9) | 71 KB | 5.5 s |
| Car dealership | 15 | 726 KB | 614 KB (7) | 95 KB | 3.6 s |
| Medical clinic | 13 | 551 KB | 442 KB (5) | 95 KB | 2.8 s |

### Page structure and scripts
- **Page size:** every page has fewer than 520 HTML elements, nested at most 12 deep. That's small.
- **Long tasks:** no script work long enough to freeze the page was seen. Script work while scrolling is light after the December 7 hero changes.
- **Images:** every `<img>` written in the HTML has a size or a fixed-shape box, so it can't shift the layout.
- **Unused files:** none. Every image and font in the folder is used somewhere.

### The 20 largest files a visitor can download

| Size | File | Pixels | Shown at (desktop, Retina) |
|---|---|---|---|
| 1,090 KB | examples/music-artist/images/cover.jpg | 1400×1400 | 1297×1297 |
| 975 KB | examples/music-artist/images/hero.jpg | 1200×1500 | 2880×1798 (full width) |
| 704 KB | examples/music-artist/images/merch-2.jpg | 1200×1200 | 958×1198 |
| 682 KB | examples/restaurant/images/dish-1.jpg | 1400×1400 | 1310×1382 |
| 672 KB | examples/music-artist/images/merch-3.jpg | 1200×1200 | 958×1198 |
| 667 KB | examples/music-artist/images/merch-4.jpg | 1200×1200 | 960×1200 |
| 654 KB | examples/music-artist/images/video.jpg | 1600×900 | 2739×1541 |
| 554 KB | examples/law-firm/images/office.jpg | 2400×800 | 2534×724 |
| 526 KB | examples/restaurant/images/dish-2.jpg | 1400×1400 | 1310×691 |
| 496 KB | examples/law-firm/images/partner-2.jpg | 1200×1500 | 791×989 |
| 479 KB | examples/restaurant/images/hero.jpg | 1200×1600 | 1055×1547 |
| 476 KB | examples/restaurant/images/dish-3.jpg | 1400×1400 | 655×1037 |
| 474 KB | examples/law-firm/images/partner-3.jpg | 1200×1500 | 791×989 |
| 465 KB | examples/law-firm/images/partner-1.jpg | 1200×1500 | 791×989 |
| 411 KB | examples/contractor/images/bath-2.jpg | 1600×1200 | 855×642 |
| 374 KB | examples/cafe/images/barista.jpg | 1600×1200 | 443×443 |
| 372 KB | examples/cafe/images/pastries.jpg | 1600×1200 | 346×346 |
| 335 KB | examples/cafe/images/hero-2.jpg | 1200×1200 | 482×482 |
| 326 KB | examples/contractor/images/before.jpg | 1600×1200 | 2652×1324 |
| 313 KB | examples/contractor/images/crew.jpg | 1600×1200 | 1130×848 |

On the main site the largest files are:
- `images/about-portrait.jpg`: 231 KB, 1500 px wide, shown at about 650 px.
- `examples/fonts/fraunces-italic-latin.woff2`: 146 KB, used only for the rotating word "Designs/Graphics/Websites".
- `examples/fonts/playfair-latin.woff2`: 107 KB.
- `fonts/bricolage-grotesque-latin.woff2`: 73 KB.


## Appendix: problems found in Phase 1, ranked by expected impact

What happened to each is under "What changed" and "Skipped, and why" above.

1. **Example-site photos are saved at a very high quality.** They add up to about 20 MB across the 9 sites, and 4.8 MB on the music-artist page alone. Most are already about the right pixel size, so the problem is how they're compressed, not their dimensions.
   - Test with macOS's own encoder:
     - restaurant dish-1: 682 KB → 115 KB as AVIF
     - law-firm office: 554 KB → 66 KB
     - contractor hero: 289 KB → 30 KB
     - music-artist cover: 1,089 KB → 449 KB (that photo is very grainy, so it saves less)
   - Expected: example pages 60–85% lighter.
2. **Every example photo downloads when the page opens, even ones far down the page.** They're CSS backgrounds (`--img`), which browsers can't lazy-load. For example, the contractor page fetches all 10 photos (3 MB) before anyone scrolls. A small script in the shared `examples/back-button.js` could load each photo only as it comes near the screen. That halves or better what an example page downloads up front.
3. **Fonts are most of the home, Portfolio and Examples pages' weight** (385–527 KB). They're display fonts used for a handful of words: the rotating hero word and the names on the small site previews. Cutting each file down to the letters it actually uses could save 300–450 KB per page with no visible change. That needs a font tool (`fonttools`) installed with `pip`.
4. **The home page's main image arrives late.** The front card in the hero is the largest thing on screen, but it only starts loading after this chain: `script.js` runs, downloads `work.html`, reads it, then adds the image. On a slow phone connection that's several round trips. Telling the browser to fetch `work.html` early (a preload), or writing the first card into `index.html`, would cut that wait.
5. **The Portfolio portrait and logo images are bigger than they're shown.**
   - Portrait: 1500 px wide, shown at about 650 px.
   - Logos: 1200 px, shown at 500–760 px.
   - Resizing and saving as AVIF would save about 250–350 KB on the Portfolio page and about 100 KB on the home page.
6. **GitHub Pages caching is short.** Every file is cached for only 10 minutes, compressed with gzip (not Brotli), and this can't be changed on GitHub Pages. The `?v=` numbers already make sure returning visitors get new files. Long-term caching would need a host that allows custom headers (Netlify, Cloudflare Pages). That's your decision, not a code change.
7. **The CSS and JS aren't minified.** That's about 40 KB gzipped in total; minifying would save roughly 8–10 KB. It would need a build step, which this project deliberately doesn't have. Low value.
8. **Two stylesheets block the first paint.** `fonts/fonts.css` is a separate request (1.4 KB gzipped) that has to arrive before anything shows. Merging it into `styles.css`, or preloading the main font (Space Grotesk, 22 KB), would save one round trip on first visit. Small.
9. **Text can shift when fonts load.** With `font-display: swap`, headings first appear in a fallback font and move slightly when the real font arrives. Fallback size settings (`size-adjust`) would reduce that. It couldn't be measured here (WebKit doesn't report layout shift). Low–medium.
10. **A few remaining effects cost drawing time.** The blurred word flip, the blur on non-hovered cards in "Selected work", and the highlight that follows the cursor on the cards are the leftovers. They measured smooth (60 fps) here. Low.

