# My website

Open `index.html` in your browser to preview.

## 1. Fill in your details
Search the files for `EDIT:`. Every spot you need to change is marked.
- Your name: the business name Hills & Pixels is in every page's top bar and footer, and your own name is in the home page intro, the footer and the Portfolio page
- Your email: the contact section of `index.html`, every page's footer, and the Privacy, Terms and Accessibility pages
- Portfolio: new work goes in `work.html` (copy one `<article class="tile">` and change it). The home page
  picks its featured cards from there at random. For a new logo, put the full-size picture in
  `images/logos/` and a 600px copy with the same name in `images/logos/600/`
- About me + experience: write in your own voice

## 2. Make the booking form send to your inbox (free)
The form uses Web3Forms (https://web3forms.com). It emails every booking to your inbox.
Your access key is in `script.js`, at the top under SITE SETTINGS (`WEB3FORMS_ACCESS_KEY`).
That key is public by design: it can only deliver form messages to your own inbox.
To change it, make a new key at web3forms.com and paste it there.

## 3. Put it online (free)
- **Netlify:** go to https://app.netlify.com/drop and drag this whole folder in. Done.
- Or **GitHub Pages** / **Vercel** if you prefer.
- Buy a domain (e.g. yourname.com, ~$10–15/yr) and connect it in Netlify's settings.

## 4. Good to know
- Fonts are stored in `fonts/` and `examples/fonts/`, not loaded from Google, and listed at the top of `styles.css`. Their licences are in `LICENSES.txt` in each folder.
- Built to stay smooth: the background is one solid colour, nothing is blurred, and hover effects only move,
  grow or fade things. Nothing runs while you scroll or move the mouse. If you add effects, keep to
  `transform` and `opacity`, and avoid `filter: blur()`, `backdrop-filter` and animating sizes or positions.
- After changing `styles.css` or a script, raise the `?v=` number where the pages link to it (for example
  `styles.css?v=5.0.0` → `5.0.1`), so visitors' browsers fetch the new copy.
- Each page has a security rule (Content-Security-Policy) that only allows files from this site, plus Web3Forms for the booking form. If you ever add something from another website (a video player, a map, analytics), that rule needs updating, or it will be blocked.
- `.gitignore` keeps private files (.env, notes, anything named "secret" or "private", .DS_Store) out of GitHub.
