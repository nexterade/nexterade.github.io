# HIKARI ./HUB — PRO

The product page for HIKARI ./DESK, ./GLOSSARY, /.CLASH, ./GIT and ./GHOST, with a live demo. Plain HTML, CSS and JavaScript: no build step.

## Run locally
```
python -m http.server 8000
```
Open http://127.0.0.1:8000. The DESK demo needs a web server; it does not work from a `file://` path.

## Deploy to GitHub Pages
Upload the whole folder, including `.nojekyll`, to the `nexterade.github.io` repository root.

## Edit
- `config.js`: name, location, links, time zone
- `index.html`: text, products and versions
- `demo/desk/samples/`: files used by the DESK demo

## Update the DESK demo
Copy `index.html`, `reader.js`, `extras.js`, `icon.svg` and `lib/` from a new DESK release into `demo/desk/`, then update the version in `index.html`.

## Effects
- `fx.js` / `fx.css`: menu animation, gradual blur and parallax. Blur strength and layer count are at the top of `fx.js`.

- `deck.js` / `deck.css`: card carousel and headline morph. Cards are in `index.html`; morph phrases are in its `data-words`.

## Notes
- The DESK demo is the real app without its server: no folder tree and no saving into folders.
- The CLASH and GIT demos are simulations written for this page.
- The hero loads DM Sans and DM Mono from Google Fonts; other fonts are bundled.
- No analytics or tracking. Product cards ask the GitHub API for stars and last update.

## License
MIT, see `LICENSE`. Bundled fonts: OFL (`assets/fonts/OFL.txt`). Menu animation and gradual blur: `THIRD_PARTY_NOTICES.md`. DESK demo libraries: `demo/desk/THIRD_PARTY_NOTICES.md`.
