# ephemera

*For moments that deserve to stay.* A digital stationery studio.

![Tickets fanned behind an airmail envelope](docs/images/cover.jpg)

Turn a plan into a vintage-style ticket, record a voice message on its stub and share it. Whoever receives it opens an envelope and tears the stub off along the perforation.

![The create panel, phone screens, stamps and envelope](docs/images/screens.jpg)

Concept, logo, visual identity and product design by Şeyma Başyiğit.

This is a fully static site: React and Vite, no server, no database, no accounts, no API keys. It runs on GitHub Pages.

## Publish on GitHub Pages

The finished site is already in this repository: `index.html` and the `site/` folder. GitHub Pages opens `index.html` before any README, so there is nothing to build. Choose one way.

### A. Straight from the branch (simplest)

1. Put the contents of this folder at the **top level** of your repository, not inside another folder. `index.html` must be next to `README.md`.
2. Open **Settings → Pages**. Under **Source** choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
3. Wait a minute or two and open `https://YOUR-NAME.github.io/YOUR-REPOSITORY/`.

If you upload in the browser, GitHub takes up to 100 files at a time. To get the site online first, upload only `index.html` and `site/`; add the rest afterwards. GitHub Desktop has no such limit.

### B. Automatically, with GitHub Actions

`.github/workflows/deploy.yml` builds the site from the source and publishes it on every push to `main`.

1. Upload everything, including the hidden `.github` folder. On a Mac, press Cmd + Shift + . in Finder to see it.
2. Open **Settings → Pages**. Under **Source** choose **GitHub Actions**.
3. Push a change, or open **Actions → Deploy to GitHub Pages → Run workflow**.

This way also adds the picture shown in link previews, which needs the site's full address.

### If you still see the README

- Check that `index.html` is at the top level of the branch chosen in **Settings → Pages**.
- Reload without the cache (Ctrl or Cmd + Shift + R). A new version can take a few minutes to appear.
- With way B, open the **Actions** tab. A red run says what went wrong; most often the source is not set to **GitHub Actions**.

## What works across devices

There is no server, so each thing lives in one place:

| | On the device that made it | On another device |
| --- | --- | --- |
| The ticket: words, colour, lettering, edges, stamp | Yes | Yes, it is written inside the link |
| Envelope opening, tearing the stub | Yes | Yes |
| Voice message | Yes | **No.** A recording is too large for a link. Use **Save voice message** and send the file with the link |
| The recipient's answer | Yes, in the same browser | **Not automatic.** They send it with **Answer on WhatsApp** |
| Editing | Yes | No. A link already sent keeps the old version, so send the new link after an edit |

- Tickets and recordings are kept in the browser (IndexedDB and local storage). Clearing site data, or using a private window, loses them.
- The ticket is in the part of the link after `#`, which browsers do not send to any server. Anyone who has the link can still read it.
- Recording needs `https`. GitHub Pages has it, and `localhost` works too.

## Work on it

You need Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Builds into `dist/`, then refreshes `index.html` and `site/` in the root |
| `npm run preview` | Serves the finished build |
| `npm run typecheck` | TypeScript check |

After changing the source, run `npm run build` and commit `index.html` and `site/` too if you publish with way A. Do not edit those two by hand. Opening `index.html` by double-clicking does not work; browsers need it served, so use `npm run preview`.

## Folders

```
index.html, site/      the finished site (generated)
src/
  index.html, main.tsx entry point
  assets/fonts/        self-hosted fonts and their licences
  components/
    brand/             logo, registration mark
    envelope/          airmail envelope: address side, flap, opening
    recipient/         what the recipient sees
    sent/              ready page and success illustration
    shell/             pages after the #, shared hooks
    studio/            front page and the five-step create panel
    ticket/            ticket, tear interaction, ticket stack
  lib/
    audio/             recorder, player, paper sounds
    storage/           browser storage, tickets inside links
    ticket/            drawing, paper texture, colours, stamps, validation
  styles/              tokens, base and one file per area
public/site/           stamps, logos as SVG, illustrations, icons
scripts/               copies the build to the root
tools/                 scripts that redraw the stamps, illustration and icons
docs/design-system.md  tokens, components, states
```

- **Ticket.** `lib/ticket/scene.ts` describes a ticket as one drawing. The SVG on screen, the canvas used for the tear and the PNG download all come from it.
- **Texture.** Paper grain, fibres, worn ink and toned edges are generated in `lib/ticket/paint.ts`, so there are no texture files to load.
- **Relative addresses.** `base: "./"` in `vite.config.ts` lets the site work under any repository name.
- **Illustrations.** `tools/stamps/scenes.js` holds the drawings. To redraw: `pip install playwright pillow`, `playwright install chromium`, then `python3 tools/stamps/render.py` or `python3 tools/icon/render.py`.

## Fonts

DM Serif Display, DM Sans, Prata, Caprasimo, Limelight, League Gothic, Cutive Mono and Mynerve, all under the SIL Open Font License. Their licence texts are in `src/assets/fonts/licenses`.
