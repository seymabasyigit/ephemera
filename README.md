# ephemera

*For moments that deserve to stay.* A digital stationery studio.

![Tickets fanned behind an airmail envelope](docs/images/cover.jpg)

Turn a plan into a vintage-style ticket, record a voice message on its stub and send it as a link. The person who receives it opens an envelope, tears the stub off along the perforation and hears you.

![The create panel, phone screens, stamps and envelope](docs/images/screens.jpg)

Concept, logo, visual identity and product design by Şeyma Başyiğit.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

That is all. With no environment variables the site runs in **preview mode**: everything works, but tickets are saved in your browser only, so links cannot be opened by anyone else. The site says so where it matters.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run test:db` | In-memory stand-in for Supabase on port 54999, to try real links without an account |

## Turn on real links (optional)

Sharing uses [Supabase](https://supabase.com) for the ticket text and the recordings.

1. Create a project.
2. Open the SQL editor, paste `supabase/schema.sql` and run it. It creates the table and the private `voices` bucket.
3. Copy `.env.example` to `.env.local` and fill it in:

| Variable | Where it comes from |
| --- | --- |
| `SUPABASE_URL` | Project settings, API |
| `SUPABASE_SERVICE_ROLE_KEY` | Project settings, API. Server only: never give it a `NEXT_PUBLIC_` prefix |
| `SITE_URL` | The address people will visit, for link previews in WhatsApp and others |

4. Restart. The preview notice disappears and links work on any device.

`.env.local` is ignored by git. To try this path without an account, run `npm run test:db` and set `SUPABASE_URL=http://localhost:54999` and `SUPABASE_SERVICE_ROLE_KEY=test-service-key`; that key works only with the stand-in.

Recording needs `https` or `localhost`.

## Folders

```
src/
  app/                 routes, API, icons
  assets/fonts/        self-hosted fonts and their licences
  components/
    brand/             logo, registration mark
    envelope/          airmail envelope: address side, flap, opening
    recipient/         what the recipient sees
    sent/              ready page and success illustration
    shell/             storage and routing context, shared hooks
    studio/            front page and the five-step create panel
    ticket/            ticket, tear interaction, ticket stack
  lib/
    audio/             recorder, player, paper sounds
    server/            Supabase access, server only
    storage/           browser and remote stores
    ticket/            drawing, paper texture, colours, stamps, validation
  styles/              tokens, base and one file per area
public/
  brand/               logo, monogram and house stamp as SVG
  stamps/              24 illustrated stamps
supabase/schema.sql    table, policies and storage bucket
tests/                 in-memory Supabase stand-in
tools/                 scripts that redraw the stamps, illustration and icons
docs/design-system.md  tokens, components, states
```

- **Ticket.** `lib/ticket/scene.ts` describes a ticket as one drawing. The SVG on screen, the canvas used for the tear and the PNG download all come from it.
- **Texture.** Paper grain, fibres, worn ink and toned edges are generated in `lib/ticket/paint.ts`, so there are no texture files to load.
- **Colours and lettering.** Add an entry to `lib/ticket/papers.ts`. A new typeface also needs its file in `assets/fonts` and a rule in `styles/fonts.css`.
- **Illustrations.** `tools/stamps/scenes.js` holds the drawings. To redraw: `pip install playwright pillow`, `playwright install chromium`, then `python3 tools/stamps/render.py` or `python3 tools/icon/render.py`.

## Privacy

- Invitation ids are 22 random characters (about 131 bits), and invitation pages ask search engines not to index them.
- Row level security is on with no policies, so the public Supabase keys can read nothing. Only this app's server reaches the data, one id at a time.
- Each ticket has a private edit token. The database keeps only its SHA-256 hash. In links the token sits after `#`, so it does not appear in server logs.
- The voice bucket is private. Each play gets a signed address that lasts one hour.
- Uploads are limited to 4 MB and checked by file header; ticket text is rebuilt from known fields.

Anyone who has an invitation link can open it, hear the message and answer it. There is no rate limiting: add your host's on `/api/*` before a public launch.

## Fonts

DM Serif Display, DM Sans, Prata, Caprasimo, Limelight, League Gothic, Cutive Mono and Mynerve, all under the SIL Open Font License. Their licence texts are in `src/assets/fonts/licenses`.
