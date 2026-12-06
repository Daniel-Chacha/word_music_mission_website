# Word Mission Team

Website for Word Mission Team — reaching Kenyan high school students with the
Gospel through school missions, discipleship, media, and the Word of God.

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4 and TypeScript.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run lint
npm run build
```

---

## How to edit the site

**Once the dashboard is set up, edit content at `/dashboard`** (see *Team
dashboard* below). The files in `content/` are what the site shows without a
database, and what `npm run db:seed` copies in.

| File | What it controls |
|---|---|
| `content/site.ts` | **Every real-world detail** — WhatsApp, phone, email, M-Pesa, bank, socials, navigation |
| `content/ministry.ts` | Vision, mission, values, story, impact statistics, team members |
| `content/videos.ts` | Word Mission TV entries (YouTube IDs, titles, categories) |
| `content/gallery.ts` | Photo albums |
| `content/word.ts` | Devotionals, Bible studies, sermons, memory verses, teaching notes |
| `content/outreach.ts` | Outreach page: upcoming visits, mission reports, prayer requests, testimonies |
| `content/merch.ts` | Products, sizes and prices |

These files are type-checked. If you make a mistake — a missing field, a typo in
a category name — `npm run build` fails with a clear error instead of publishing
a broken page.

### Adding a video

Find the video on YouTube. The ID is the 11 characters after `watch?v=` in the
URL. Add an entry to `content/videos.ts`:

```ts
{
  slug: 'kabete-high-mission',          // becomes /tv/kabete-high-mission
  youtubeId: 'dQw4w9WgXcQ',
  title: 'Kabete High School Mission',
  description: 'What happened during the mission.',
  category: 'school-mission',           // or testimony | worship | interview | documentary
  date: '2026-09-14',                   // YYYY-MM-DD
  school: 'Kabete High School',
}
```

### Adding photos

Put the image files in `public/images/`, then add them to an album in
`content/gallery.ts`. **Every photo needs real `alt` text** — describe what is
happening in it. This is what blind visitors and search engines read.

### Prices

Prices are written in **cents**, so `150000` means KES 1,500. This avoids
rounding errors. Never write `1500.00`.

---

## Before launch: fill these in

Run this at any time to see everything still outstanding:

```bash
grep -rn "TODO" content/
```

### 1. Contact and payment details — `content/site.ts`

Everything here is placeholder and **must** be replaced:

- [ ] Real domain (`url`)
- [ ] WhatsApp number, phone number, email, base location
- [ ] YouTube, Facebook, Instagram, TikTok, X links
- [ ] M-Pesa paybill and account name (or till number)
- [ ] Bank name, branch, account name, account number, SWIFT code

The placeholder numbers use `+254700000000`, which is reserved for
documentation, so nothing real is ever dialled by accident.

### 2. Impact statistics — `content/ministry.ts`

All four figures ship as `0`. **This is deliberate.** Invented salvation counts
would be dishonest to publish. Replace each `value` with the real figure and
remove its `TODO` note.

There is a test enforcing this: a stat may not carry a non-zero value while its
note still says `TODO`.

### 3. Team members — `content/ministry.ts`

Replace the four placeholder names, roles, bios and photos.

### 4. The founding story — `content/ministry.ts`

Two paragraphs of the `story` array are placeholders.

### 5. Videos and sermons — `content/videos.ts`, `content/word.ts`

Every `youtubeId` is a placeholder (`AAAAAAAAAAA` and similar). A wrong ID
shows a blank thumbnail.

### 6. Outreach, testimonies and photos

- `content/outreach.ts` — real events, reports and prayer points
- `content/gallery.ts` — real photographs with real alt text

**Publish a student testimony only with that student's explicit permission**,
and use a first name or initials for anyone under 18.

### 7. Teaching notes

Upload the PDFs to `public/notes/` and update `fileUrl` and `fileSizeLabel` in
`content/word.ts`.

### 8. Merchandise

Confirm every price in `content/merch.ts` and replace the placeholder product
photos.

---

## Scripture translation

Verses are quoted from the **World English Bible**, which is public domain and
free to publish online.

If you prefer another translation, check its licence first — the NIV and ESV
both restrict how much text may be quoted on a public website.

---

## Email setup (shop orders and contact forms)

The site keeps no database. Shop orders and contact-page forms are sent to the
team by email, from a Gmail account, and a member of the team follows up.

1. Pick the Gmail account the site should send from and turn on
   **2-Step Verification** for it.
2. Create an **app password** at
   [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
3. Copy `.env.example` to `.env.local` and fill in `GMAIL_USER` (the address)
   and `GMAIL_APP_PASSWORD` (the 16-character app password).
4. Optionally set `MAIL_TO` to the inbox that should receive orders and
   messages. It defaults to the contact email in `content/site.ts`.

Without these the site still runs, but the contact forms show an "email us
instead" message. Shop orders do not use email: they go through WhatsApp.

### How an order flows

```
cart (browser)
  → checkout form: name, WhatsApp number, delivery location (email optional)
  → POST /api/order
  → server re-prices every line from the products   ← client prices ignored
  → order saved for the dashboard (Shop → Orders)
  → /merch/order-received: "Send order on WhatsApp" opens a chat with the
    ministry's number (contact.whatsapp) with the order already written out
  → the customer presses send; the team replies there with the delivery
    cost and how to pay
```

Set the real number under *Site details → WhatsApp number* in the dashboard
(or `contact.whatsapp` in `content/site.ts`): every order goes to it.

---

## Team dashboard

`/dashboard` is where the team runs the site without touching code:

- **Site content**: outreach posts, blog posts, videos (paste the YouTube link
  after uploading to the channel), photo albums
- **The Word**: devotionals, Bible studies, sermons, memory verses, teaching notes
- **Shop**: products with sizes, prices and stock, plus every order placed on the site
- **Pages & settings**: home page photos, ministry info, team, impact figures,
  contact and giving details
- **Visit reports**: the team files a report after each school mission or
  outreach. An editor approves it, and approved reports add to the public
  impact figures (schools visited, students reached, souls won) on top of the
  starting numbers set under *Ministry & team*. Download them as CSV.
  Reports are filled in on a form, not uploaded. Each one carries up to three
  described photos (shrunk in the browser before upload), which appear on the
  home page once approved. All other photos go in the ministry's Google
  Drive, which keeps storage small.

| Role | Can |
|---|---|
| Admin | Everything, including giving details and who has access |
| Editor | Publish content, run the shop, review reports |
| Reporter | File visit reports and see their own |

Only invited people can sign in, through Firebase Authentication. They get
an emailed sign-in link (no passwords) or use Google. Firebase checks who
they are; the dashboard's own team list decides whether they get in and
with which role.

### Setting it up (once)

1. Create a free project at [neon.tech](https://neon.tech) and copy its
   connection string into `DATABASE_URL`.
2. Create a Firebase project, enable the **Email link** and **Google**
   sign-in methods, add your domain to the authorized domains, then fill in
   the `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_*` settings and `ADMIN_EMAIL`
   (your own address). `.env.example` walks through each step. The Gmail
   settings above must be set too, because the site sends sign-in links from
   its own address.
3. For photo and PDF uploads, create a **public-read** bucket in Neon Object
   Storage (Neon console → Object storage) and a credential with the
   `storage:read` and `storage:write` scopes, then fill in the
   `NEON_STORAGE_*` settings — see `.env.example`. Files go straight from the
   browser to the bucket; the site only hands out short-lived upload
   permissions.
4. Create the tables and copy the current content in:

   ```bash
   npm run db:push    # creates/updates the tables
   npm run db:seed    # copies content/ into the database (safe to re-run)
   ```

5. Sign in at `/dashboard/login` with the `ADMIN_EMAIL` address, then invite
   the team from **Team & access**.

Once `DATABASE_URL` is set, the site reads from the database and the files in
`content/` are only the starting point for `db:seed`. Without it, the site
reads the files as before. For local development, use a separate Neon branch
so you never edit the live site by accident.

Run `npm run db:push` again after any change to `lib/db/schema.ts`.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new) — the Next.js settings
   are detected automatically.
3. Add the environment variables from `.env.example` under Settings → Environment Variables.
4. Update `url` in `content/site.ts` to your real domain.

Every push to `main` deploys. Every pull request gets a preview URL.

---

## Project structure

```
content/      All editable content. Start here.
lib/          Pure logic: pricing, cart, formatting, WhatsApp links, email
components/   layout/ ui/ media/ content/ forms/ commerce/
app/          Routes (Next.js App Router)
tests/        Unit tests for lib/ and content integrity
docs/superpowers/   Design spec and implementation plans
```

## Design

Two themes. **Dark is the default and the brand identity** — black ground, gold
hairlines, red reserved for giving. **Light is opt-in**, chosen with the toggle
in the header and remembered in `localStorage`.

The light theme is not an inversion. It is built from layered near-whites —
page white `#ffffff`, alternating sections and cards azure `#f0ffff` — where
separation between components comes from **shadow**, not from a border or a
darker fill. The `surface-card` / `surface-media` / `surface-panel` /
`surface-header` classes in `app/globals.css` carry that elevation; in dark
they resolve to `none`, because contrast between the ink shades already does
the job.

Three rules worth keeping if you extend the site:

- **Gold is a line, not a fill.** Hairlines, letterspaced small-caps labels and
  numerals — no gold gradients or glows.
- **Red means the blood of Christ, so it is reserved for giving actions.** Red
  anywhere other than a Support/Give button is a mistake.
- **Never use an opacity modifier on a themed colour.** Tailwind compiles
  `border-gold-700/40` to a literal hex, which will *not* follow a theme
  change. Every translucent value the design depends on is a named token
  (`border-rule`, `bg-veil`, `via-scrim-mid`, …) in `app/globals.css`.

Colour tokens live in `app/globals.css`: the `@theme` block is dark, and
`:root[data-theme="light"]` overrides it. No component knows which theme is
active. Typography is Archivo (headings and UI) with Crimson Pro for scripture.

### Contrast is tested

`tests/contrast.test.ts` parses `app/globals.css` and asserts WCAG AA (4.5:1)
for every text/background pair **in both themes**. Change a colour and the
tests tell you if you have made it unreadable.

The trap it exists to catch: the logo copper `#e19c65` is 2.2:1 on white and
unreadable as text, so the light theme darkens it to `#8f4a17`. Red has the
same problem in reverse, so it is split into two tokens — `--color-blood-bright`
is red *as text* on a dark ground, `--color-blood-hover` is a *fill* that must
stay dark enough to carry white text.
