# bogeywood.com

The website of Bogeywood Studios LLC. Plain HTML and CSS: no frameworks, no build step, no cookies, no trackers, nothing loaded from other sites.

- `index.html`: home (studio intro, then the Starsworn and Heartlands cards)
- `privacy.html`: privacy policy for both games (App Store Connect "Privacy Policy URL")
- `support.html`: support email and a FAQ per game, at `#starsworn` and `#heartlands` (App Store Connect "Support URL")
- `404.html`: page not found
- `styles.css`: the one stylesheet (Heartlands colours)
- `img/`: pixel art. `img/emblem.svg` (v2, Bogey beside the oak) is the emblem source; `node tools/make-art.mjs` redraws the wordmark and makes the PNG icons from the emblem; `heartlands-icon.png` comes from the game's `scripts/brand-pixel-icon.ts --preview`; `starsworn-icon.png` is Starsworn's app icon (`assets/images/icon.png`, a 64 x 64 pixel grid) redrawn at 4x (256 px).
- `CNAME`: the custom domain for GitHub Pages. `.nojekyll`: serve the files as they are.

To preview locally, open `index.html` in a browser.

Hosted on GitHub Pages from the `main` branch, root folder.
