# Performance

## The stack

| | |
|---|---|
| Framework | None. Hand-written HTML, CSS and JavaScript |
| Build tool / package manager | None. No `package.json`, files are served exactly as written |
| Hosting | GitHub Pages (remote `maxim-antonovich/my-website2`). The README also mentions Netlify |
| Rendering | Static HTML. Small scripts add effects. The home page builds its featured cards and "Selected work" from `work.html` in the browser |
| CSS | One shared `styles.css` (69 KB, 17 KB gzipped), plus one `style.css` per example site |
| JavaScript | `boot.js` (theme, in `<head>`), `script.js`, `a11y.js`, `work.js` (Portfolio only). No libraries |
| Third parties | Only Web3Forms, called when the booking form is sent. Nothing loads from other sites |
| Fonts | Self-hosted WOFF2 with `font-display: swap`, split into Latin and Latin-extended files |
| Backend / database | None |

## Phase 1 baseline (December 7, 2026)

### How it was measured
- **Lighthouse could not be run.** Node.js isn't installed on this Mac, and Lighthouse needs it.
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

## Biggest problems, ranked by expected impact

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

## Not applicable to this site
- **Bundle analysis, tree-shaking, code splitting, removing unused dependencies:** there's no bundler and no libraries; three small scripts load where they're needed.
- **Framework image components, re-render tuning, hydration:** there's no framework.
- **Third-party scripts, YouTube/map embeds, Partytown:** there are none.
- **Animated GIFs, video, icon fonts:** there are none (icons are already inline SVG).
- **Backend, database, API speed:** there are none. It's a static site.
- **HTML rendering strategy:** pages are already static HTML.
