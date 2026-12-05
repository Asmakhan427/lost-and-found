# Lost & Found – FAST NUCES 

A campus lost-and-found web app built from our Figma hi-fi design (navy + orange design system).
Students search found items, report what they lost, post what they found, and claim an item by describing a hidden
detail. The **Lost & Found desk** – never the finder – checks every claim and gives the owner a pickup code.

## Output
Taken from the app in demo mode (`npm run dev:mock`), phone width 360 px.

| Welcome | Sign in | Home | Search |
|---|---|---|---|
| <img src="docs/screenshots/01-welcome.png" width="200" alt="Welcome screen"> | <img src="docs/screenshots/02-sign-in.png" width="200" alt="Sign in screen"> | <img src="docs/screenshots/03-home.png" width="200" alt="Home screen with campus map"> | <img src="docs/screenshots/04-search.png" width="200" alt="Search found items"> |

| Item details | Claim this item | Report an item | Report a lost item |
|---|---|---|---|
| <img src="docs/screenshots/05-item-details.png" width="200" alt="Item details"> | <img src="docs/screenshots/06-claim.png" width="200" alt="Claim bottom sheet with hidden detail"> | <img src="docs/screenshots/07-report-choice.png" width="200" alt="Report an item choice"> | <img src="docs/screenshots/08-report-lost.png" width="200" alt="Report a lost item, step 1"> |

| Report a found item | Report submitted | My Posts & Claims | Notifications |
|---|---|---|---|
| <img src="docs/screenshots/09-report-found.png" width="200" alt="Report a found item, step 1"> | <img src="docs/screenshots/10-report-submitted.png" width="200" alt="Report submitted with possible matches"> | <img src="docs/screenshots/11-activity.png" width="200" alt="My posts and claims"> | <img src="docs/screenshots/12-notifications.png" width="200" alt="Notifications"> |

| Account | Desk – claims to review | Desk – review claim |
|---|---|---|
| <img src="docs/screenshots/13-account.png" width="200" alt="Account"> | <img src="docs/screenshots/14-desk-queue.png" width="200" alt="Lost and Found desk queue"> | <img src="docs/screenshots/15-desk-review.png" width="200" alt="Desk reviewing a claim"> |

**Laptop layout**

<img src="docs/screenshots/16-laptop-home.png" width="700" alt="Home on a laptop">

## Run it

Needs Node.js 18 or newer.

```bash
cd lost-and-found     # the project folder
npm install
npm run dev          # with Supabase keys → http://localhost:5173
npm run dev:mock     # demo data only, no server → http://localhost:5174
```

`npm run build` makes a production build in `dist/`.

### Demo mode (no set-up)
With no Supabase keys (or with `npm run dev:mock`) the app runs on built-in demo data stored in your browser; a yellow bar
says “Demo data”. Sign in with **any** `@nu.edu.pk` email and a password of 8+ characters:

| Email | Password | Role |
|---|---|---|
| `asma@nu.edu.pk` | `demo12345` | Student |
| `desk@nu.edu.pk` | `demo12345` | Lost & Found desk staff (any email starting with `desk` or `admin`) |

*Account → Reset demo data* puts the demo data back. Add `?demo=1` to an address to open it already signed in as the demo
student. Campus emails such as `f240649@cfd.nu.edu.pk` are accepted.

### Real back end (Supabase)
1. Create a free project at supabase.com.
2. **SQL Editor → New query**: run `supabase/schema.sql`, then `fix_admin_review.sql`, then `fix_ask_detail.sql`
   (older projects also need `fix_campus_email.sql`, `fix_grants.sql`, `fix_claims.sql`, `fix_places.sql`).
3. Make a desk account: sign up in the app, then run the `insert into public.admins …` line at the end of `fix_admin_review.sql` with its user id.
4. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
5. In Supabase → Authentication → URL Configuration, add your app address (e.g. `http://localhost:5173`) so the
   verification and reset-password links open the app.

`.env.local` is in `.gitignore` – never commit keys, passwords or database credentials.

## Core tasks
- **T1 Report a lost item:** Home → *I lost* → 3 steps (what · where and when · details) → *Submit report* → Report submitted with possible matches
- **T2 Report a found item:** Report → *I found something* → 3 steps (photo · what and where · hand it in) → *Post item* → Item posted with the tag number
- **T3 Find and claim an item:** Search → item → *This is mine* → bottom sheet → hidden detail → *Send claim* → confirm → Claim sent
- **T4 Desk checks a claim:** desk account → Claims to review → *Review* → *Approve and send pickup code* (or *Ask for detail* / *Reject*) → *Mark as returned*

## Showing the states in a demo
| State | How to see it |
|---|---|
| Validation errors | Sign in with `asma.khan@gmail.com`; tap *Next* on an empty report step; *Post item* without ticking “I'll hand it in” |
| Empty | Search for `blue umbrella`; a new account's Activity |
| Loading | Every list shows tag-shaped skeletons while data loads |
| Error | Add `?fail=1` to a URL in demo mode, e.g. `/search?fail=1` |
| Offline | Turn off Wi-Fi (or DevTools → Network → Offline): banners, disabled send buttons, answers kept |
| Confirm / Undo | *Send claim* → “Send this claim?”; close the claim sheet with text → “Discard your answer?”; leave a report form → “Leave this report?”; *I found it myself* → Undo toast; *Log out* → “Log out?” |
| Session expired | Sign out in another tab (Supabase): the app returns to Sign in with “Your session has expired” |

## Who built what
| Member | Screens and code |
|---|---|
| **Asma Khan** (24F-0649, group leader) | S-01 Welcome, S-03 Sign in / Sign up / Forgot password / Set new password, S-04 Home, S-07 Search, S-08 Item details, S-09 Claim + Claim sent, S-12 Notifications, S-15 Account; shared components (`src/components/ui.jsx`, `Wave.jsx`), design tokens and motion (`src/styles.css`), data layer (`src/data/api.js`); joined both parts into one app, set up the Supabase project and desk account, deployed it on Vercel, full test pass (`TESTING.md`), README and demo video |
| **Bushra Khan** (24F-0837) | S-17 Report an item, S-06 Report a lost item + Report submitted, S-05 Report a found item + Item posted, S-11 My Posts & Claims, S-16 Lost & Found desk; step components (`src/components/Steps.jsx`); Supabase schema and SQL fixes (`supabase/`) |

## Tech
React 18 + Vite 5, React Router 6, Supabase (Auth + Postgres with Row Level Security and triggers), Leaflet + OpenStreetMap
(campus map, loaded only when opened), Material Symbols Rounded icons, Inter and Fraunces fonts.

## Accessibility and usability choices
- Navy + orange tokens from the Figma design system; every text pair passes WCAG AA (body 15.84 : 1, secondary text 5.71 : 1, white on navy 14.21 : 1).
- Body text 16 px; buttons 50 px high and every tap target at least 44 px (Fitts's law, WCAG 2.5.8).
- Labels above fields; errors have an icon, a red border and words, and are announced to screen readers; status badges always show a word.
- Dialogs and sheets trap focus, close with Cancel, Esc or a tap outside, and give focus back (Nielsen #3, WCAG 2.4.3).
- Search text, Lost/Found switch and filters stay in the URL, so they are kept when coming back from an item (Golden Rule 8).
- Motion is short (150–400 ms) and explains changes (a ball slides to the open tab, lists rise in order, success ticks draw);
  all of it stops when the device asks for reduced motion.
- Works from 320 px phones up, with its own layouts for tablet and laptop (two-column Home, grid search results).
