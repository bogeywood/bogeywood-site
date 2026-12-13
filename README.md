# bogeywood.com

The website of Bogeywood Studios LLC. Plain HTML and CSS: no frameworks, no build step, no cookies, no trackers, nothing loaded from other sites.

- `index.html`: home (studio intro and the Heartlands card)
- `privacy.html`: privacy policy (App Store Connect "Privacy Policy URL")
- `support.html`: support email and FAQ (App Store Connect "Support URL")
- `404.html`: page not found
- `styles.css`: the one stylesheet (Heartlands colours)
- `img/`: pixel art. `img/emblem.svg` (v2, Bogey beside the oak) is the emblem source; `node tools/make-art.mjs` redraws the wordmark and makes the PNG icons from the emblem; `heartlands-icon.png` comes from the game's `scripts/brand-pixel-icon.ts --preview`.
- `CNAME`: the custom domain for GitHub Pages. `.nojekyll`: serve the files as they are.

To preview locally, open `index.html` in a browser.

Hosted on GitHub Pages from the `main` branch, root folder.
