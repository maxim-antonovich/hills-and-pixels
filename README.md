# Hills & Pixels website

Open `index.html` in your browser to preview.

## 1. Fill in your details
Search the files for `EDIT:`. Every spot you need to change is marked.
- Your name: the business name Hills & Pixels is in every page's top bar and footer, and your own name is in the home page intro, the footer and the Portfolio page
- Your email: the contact section of `index.html`, every page's footer, and the Privacy, Terms and Accessibility pages
- Portfolio: new work goes in `work.html` (copy one `<li class="work-card">` and change it). Website pictures go in
  `images/work/` (960 × 600 pixels). For a new logo, put the full-size picture in `images/logos/` and a 600px copy
  with the same name in `images/logos/600/`
- About me + experience: write in your own voice

## 2. Make the booking form send to your inbox (free)
The form uses Web3Forms (https://web3forms.com). It emails every booking to your inbox.
Your access key is in `script.js`, at the top under SITE SETTINGS (`WEB3FORMS_ACCESS_KEY`).
That key is public by design: it can only deliver form messages to your own inbox.
To change it, make a new key at web3forms.com and paste it there.

## 3. Put it online (free)
- **Netlify:** go to https://app.netlify.com/drop and drag this whole folder in. Done.
- Or **GitHub Pages** / **Vercel** if you prefer.
- The site is set up for the domain **hillsandpixels.ca**: every page names its address there (for Google),
  and so do `sitemap.xml` and `robots.txt`. If you use a different domain, search the files for
  `hillsandpixels.ca` and change it.
- Once it's online, add the site to Google Search Console (https://search.google.com/search-console) and
  submit `https://hillsandpixels.ca/sitemap.xml`, so Google finds every page quickly.

## 4. Good to know
- Fonts are stored in `fonts/` and `examples/fonts/`, not loaded from Google, and listed at the top of `styles.css`. Their licences are in `LICENSES.txt` in each folder.
- Built to be simple and fast: flat colours, no shadows, blur or animations, and nothing moves on hover.
  The only thing that moves is the changing word in the home page headline. If you add effects, keep it that way.
- Search engines: every page has its own title, description, share image (`images/og-image.jpg`) and
  structured data (the `application/ld+json` block in the `<head>`), which tells Google about Hills & Pixels,
  your services and prices, and your FAQ. If you change prices or FAQ answers on `services.html`, change
  them in that block too.
- After changing `styles.css` or a script, raise the `?v=` number where the pages link to it (for example
  `styles.css?v=6.0.0` → `6.0.1`), so visitors' browsers fetch the new copy.
- Each page has a security rule (Content-Security-Policy) that only allows files from this site, plus Web3Forms for the booking form. If you ever add something from another website (a video player, a map, analytics), that rule needs updating, or it will be blocked.
- `.gitignore` keeps private files (.env, notes, anything named "secret" or "private", .DS_Store) out of GitHub.
