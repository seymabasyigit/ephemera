# ephemera design notes

## Tokens

Defined at the top of `app/globals.css`; ticket colours in `src/lib/papers.ts`.

| Token | Value | Use |
| --- | --- | --- |
| Archive | `#E9E3D5` | Page and panel paper |
| Ink | `#302E2B` | Text, completed steps |
| Sepia | `#60564D` | Support text |
| Wine | `#762F3B` | Logo, headings, field labels, main buttons, current step, errors |
| Ticket papers | Sage, Rose, Butter, Ochre, Light Olive, Light Teal, Blue, Archive, Petrol, Peach, Lilac, Stone, Mocha, Wine | One paper and one ink per ticket |
| Front-page headline | Prata, the logo's typeface | |
| Headings, fields | DM Serif Display | |
| Body, buttons | DM Sans Regular | 16px or larger in inputs |
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Presses, step changes |
| `--ease-drawer` | `cubic-bezier(.32, .72, 0, 1)` | Panel: 500 ms in, 300 ms out |

## Tickets

Always landscape. `wide` (1000 × 466) is used from 560 px. `compact` (720 × 436) is the same ticket with larger type, for phones. There is no portrait ticket. The stub carries a waveform and play button when there is a voice, otherwise a barcode.

## Logo

- Logo: two lines sharing one stem. Archive, Wine or Ink only.
- Envelope: the sender's stamp goes top right, under the postmark. The house stamp is fixed at bottom right, at about half that size.
- Favicon: the embossed monogram, Archive on Wine. The 16 to 48 px versions are flat and slightly heavier, so they stay legible.

## Create panel

Five steps: Personalize, Details, Voice, Envelope, Review. Each one is laid out as title, one line of help, a rule, then the content.

| State | Behaviour |
| --- | --- |
| Closed | Centred front page. An unfinished draft is still there when the panel opens again |
| Open, 900 px and up, or a phone held sideways | Side panel on the right; tickets stay beside it and update live |
| Open, portrait below 900 px | Bottom sheet; tickets stay above it. Closes by button, drag or Escape |
| Missing title | Stops at Details, marks the field and moves focus to it |
| Recording | Steps and Continue are locked until the recording stops |
| Recorded, not attached | The button reads "Attach and continue" |
| Saving | Button shows progress; the panel cannot be closed |
| Done | Success illustration, once; a reload shows the plain ready page |

Focus moves to each step's heading and returns to the button on close. The browser's Back button closes the panel. The draft is kept in the browser until the ticket is made.

## Ready page

| Group | Actions |
| --- | --- |
| Send | Copy link (main button), Send on WhatsApp, Download PNG |
| Below a rule | Open as recipient, Check for a reply, Share another way, Copy my private link |
| Top right, apart from the rest | Edit ticket |

## Accessibility

WCAG 2.2 AA is the target. Dragging always has a tap or key alternative, and all motion stops with `prefers-reduced-motion`.
