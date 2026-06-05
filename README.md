# Annie Home Help

A small mobile (web) app to coordinate the **evening visit rota** for Annie,
shared between four carers: **Colin, Nicola, Dan, Jane**.

- Shows who is on duty each evening of the week, with their photo.
- Any carer can **request to swap** one of their days with someone else's; that
  person gets the request and **accepts or declines** it.
- Each carer can **change their own photo**.
- It's a **PWA** — open it in your phone browser and "Add to Home Screen" so it
  behaves like an installed app (works on iPhone and Android, no app store).

The starting rota:

| Day | Carer |
|-----|-------|
| Monday | Jane |
| Tuesday | Nicola |
| Wednesday | Jane |
| Thursday | Dan |
| Friday | Colin |
| Saturday | Jane |
| Sunday | Colin |

---

## Run it locally (try it out)

```bash
npm install
npm run icons      # generate the app icons (one-off)
npm run dev
```

Open the printed URL (e.g. `http://localhost:5173`). With no Supabase keys it
runs in **local mode**: everything is saved on that one device. Great for a
quick look, but phones won't sync with each other.

---

## Turn on real sync across everyone's phones (Supabase)

Local mode keeps data on a single device. To let each carer use their own phone
and have swap requests reach each other live, connect a free **Supabase** project:

1. Go to <https://supabase.com>, sign up (free), and **New project**. Pick any
   name and a database password; wait ~2 minutes for it to provision.
2. In the project, open **SQL Editor → New query**, paste the entire contents of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates
   the tables, seeds the rota, sets up the photo storage bucket, and enables live
   updates.
3. Open **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** API key
4. In this project, copy `.env.example` to `.env` and paste them in:
   ```
   VITE_SUPABASE_URL=https://YOURPROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
5. Restart `npm run dev` (or rebuild). The app now reads "Cloud sync is on" in
   Settings, and all four phones share the same rota.

> **Security note:** this is a private four-person family rota using a shared
> anonymous key, so the database is set up to allow read/write to anyone holding
> that key — don't post the key publicly. It's fine to share within the family.

---

## Put it on phones

Build the static site and host it anywhere (all have generous free tiers):

```bash
npm run build      # outputs to dist/
```

- **Easiest:** drag the `dist` folder onto <https://app.netlify.com/drop>, or run
  `npx vercel` / connect the repo to Vercel / Cloudflare Pages.
- Make sure your `.env` values are set in the host's environment variables too
  (so the deployed build talks to Supabase).
- On each phone, open the hosted URL and **Add to Home Screen**:
  - **iPhone (Safari):** Share → *Add to Home Screen*.
  - **Android (Chrome):** menu → *Install app* / *Add to Home screen*.

The first time each carer opens it, they tap their photo on the "Who are you?"
screen. They can switch user or change their photo any time from **Settings**
(tap their photo, top-right).

---

## How a swap works

1. Colin is on duty Friday. He taps **Request swap** under Friday and picks the
   day he'd like instead — say **Monday** (currently Jane's).
2. Jane opens the app and sees a request: *"Colin wants to take your Monday and
   give you their Friday."*
3. Jane taps **Accept** → Monday becomes Colin's and Friday becomes Jane's,
   instantly on everyone's phone. Or **Decline** → nothing changes.

---

## Tech

Vite + React + TypeScript, `vite-plugin-pwa`, and `@supabase/supabase-js`
(Postgres + Storage + Realtime). The data layer (`src/lib/data.ts`) has one
interface with two implementations — Supabase when keys are present, otherwise
`localStorage` — so the UI code is identical in both modes.
