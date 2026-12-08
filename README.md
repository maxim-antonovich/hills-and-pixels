# My website

Open `index.html` in your browser to preview.

## 1. Fill in your details
Search the files for `EDIT:`. Every spot you need to change is marked.
- Your name: `index.html` (title, logo, footer)
- Your email: the contact section of `index.html`, every page's footer, and the Privacy, Terms and Accessibility pages
- Portfolio: put images in `images/`, then replace each `<div class="thumb tX"></div>` with
  `<img src="images/your-file.jpg" alt="describe the image">`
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
- Fonts are stored in `fonts/` and `examples/fonts/`, except the four fonts of the rotating word in the home page hero, which `script.js` loads from Google Fonts (only the letters it needs). The font rules for the main site are at the top of `styles.css`. Licences are in `LICENSES.txt` in each folder.
- Each page has a security rule (Content-Security-Policy) that only allows files from this site, plus Web3Forms for the booking form (and, on the home page, Google Fonts for the hero's rotating word). If you ever add something from another website (a video player, a map, analytics), that rule needs updating, or it will be blocked.
- Before putting changes online, run `python3 size-check.py`. It warns if a file has grown past its size budget, or if a photo is missing its smaller `.avif` copy. `PERFORMANCE.md` has the measurements behind it.
- New photos for an example site: save the `.jpg`; if you also make an `.avif` copy (smaller and sharper per KB), keep `data-avif` on its box, otherwise remove it.
- After changing `styles.css` or a script, raise the `?v=` number on its links in every page (for example `?v=4.1.0` to `?v=4.1.1`), so visitors' browsers fetch the new file instead of an old saved copy.
- `.gitignore` keeps private files (.env, notes, anything named "secret" or "private", .DS_Store) out of GitHub.
