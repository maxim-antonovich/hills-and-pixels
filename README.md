# My website

Open `index.html` in your browser to preview.

## 1. Fill in your details
Search the files for `EDIT:` — every spot you need to change is marked.
- Your name: `index.html` (title, logo, footer)
- Your email: `index.html` (2 places) and `script.js` (`MY_EMAIL`)
- Portfolio: put images in `images/`, then replace each `<div class="thumb tX"></div>` with
  `<img src="images/your-file.jpg" alt="describe the image">`
- About me + experience: write in your own voice

## 2. Make the booking form send to your inbox (free)
The form uses Web3Forms (https://web3forms.com). It emails every booking to your inbox.
1. Go to https://web3forms.com and enter maxim.antonovich@icloud.com to get a free access key by email.
2. Open the email they send you and copy the long access key.
3. In `index.html`, find `name="access_key"` and replace `YOUR_ACCESS_KEY` with that key.

Until you do this, the form shows a message asking visitors to email you directly.

## 3. Put it online (free)
- **Netlify:** go to https://app.netlify.com/drop and drag this whole folder in. Done.
- Or **GitHub Pages** / **Vercel** if you prefer.
- Buy a domain (e.g. yourname.com, ~$10–15/yr) and connect it in Netlify's settings.
