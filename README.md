# HIKARI ./DESK — LITE

A lightweight personal portfolio inspired by the HIKARI ./DESK workspace UI. Built with plain HTML, CSS, and JavaScript. No framework, build step, backend, or dependencies.

## Deploy to GitHub Pages

1. Create a GitHub repository (for example `portfolio`).
2. Upload the contents of this folder to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. Wait for the Pages deployment URL.

For a user site, name the repository `YOUR-USERNAME.github.io`.

## Personalize

Edit `config.js`:
- `profile.name`
- `profile.location`
- `profile.focus`
- `links.github`
- `links.email`
- `timeZone`

Then edit `index.html` to change the biography, project descriptions, project links, toolkit, or availability status. Replace the sample project cards with your actual work before publishing.

## Files

- `index.html` — page structure and content
- `style.css` — responsive theme and layout
- `app.js` — clock, navigation, and profile config binding
- `config.js` — personal details and social links
- `assets/favicon.svg` — HIKARI-inspired favicon

## Notes

- Static-only portfolio. No analytics, tracking, server, or form backend.
- Google Fonts are loaded remotely; system fallback fonts are provided.
- The contact button uses a `mailto:` link. Update it to your real email.
- Project descriptions and links are starter content; verify and customize them before publishing.

## License

MIT. See `LICENSE`.
