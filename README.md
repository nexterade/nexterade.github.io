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


## Motion & interaction
- Scroll-triggered reveal transitions with staggered timing
- Hero ambient glow, floating mark, and drifting orbit rings
- Subtle pointer-based hero depth and project-card 3D tilt (desktop)
- Layered hover states, button sheen, card highlight, and toolkit feedback
- Sticky topbar glass treatment on scroll
- Respects `prefers-reduced-motion`; touch devices avoid pointer-only effects


## v1.2 — Cinematic motion
- Thin scroll progress indicator with HIKARI gradient
- Ambient pointer aura and project-card spotlight (desktop)
- Magnetic micro-interactions for primary actions
- Section focus transitions and animated contact gradient
- Additional layered hover states and subtle scroll-linked depth
- No GSAP, no runtime dependency, no scroll hijacking

## v1.3 — Premium Workspace
- Intro HIKARI, transisi antar-section, command palette (Ctrl+K), terminal overlay
- Preview proyek, suara opsional (default mati), warna aksen
- File baru: `v13.js`, `v13.css`
- Card HIKARI /.LAB
\n## v1.4 — Real Content\n- Card DESK, /.CLASH, /.LAB dengan banner, cara pasang, dan data GitHub\n- Link langsung: `#desk`, `#clash`, `#lab`\n- Email dan meta Open Graph\n