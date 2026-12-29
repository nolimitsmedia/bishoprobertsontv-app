# Adding a ministry

Each ministry gets its own website at `https://tv.nolimitsmedia.com/<folder>/`. It
also gets its own server, database and Bunny video library, so no ministry can
see another's videos or members. All ministries run the same code: a push
updates every one of them.

Plan for about 1–2 hours of set-up, plus Bunny's encoding time for the first
videos. Steps 1–4 are the server and step 5 is the website.

Rehearsed from start to finish on Dec 23, 2026 with a sample ministry ("Grace
Church TV"). Every step below was run as written.

---

## 0. Gather from the ministry
Use the Onboarding Questionnaire. You need:
- Name, short name (12 characters max), one-line description, time zone.
- Logo plus a square icon (at least 512×512), and brand colours.
- Contact email, phone, address, office hours (for the Contact page).
- Owner: name and email (the first admin account).
- Payments: yes or no. If no, set `"payments": false` (see step 5).
- Any viewer groups (like BishopRobertson.TV's Partners), or none.

## 1. Database (Railway)
1. In Railway, open **New project › Database › PostgreSQL**.
2. Copy its connection address (`DATABASE_URL`, the public one) for step 2.

## 2. Server (Render)
1. In Render, choose **New › Web Service** and pick the same server repository
   (`bishoprobertsontv-app-backend`, branch `main`). Name it after the ministry,
   e.g. `grace-church-api`. Its address becomes the `api_url` in step 5.
2. Generate its settings from the ministry's profile (written in step 5; you
   can write the profile first):
   ```
   cd server-api
   node scripts/profile-env.js ../admin-panel/ministries/<folder>/profile.json --new
   ```
   Paste the output into **Render › Environment** (Add from .env). Then add
   `DATABASE_URL` from step 1.
   `JWT_SECRET` and `APP_ENCRYPTION_KEY` are created once. Never change them
   afterwards: changing them signs everyone out and loses saved passwords.
3. Add the ministry's own Bunny settings (step 3), and email settings if the
   ministry has them (Admin › Email Integration works too).
4. Deploy.

## 3. Bunny Stream (one video library per ministry)
In Bunny, open **Stream › Add Video Library**, then copy these into Render:

| Render setting | Where in Bunny |
|---|---|
| `BUNNY_STREAM_LIBRARY_ID` | Library › API › Video Library ID |
| `BUNNY_STREAM_API_KEY` | Library › API › API Key |
| `BUNNY_STREAM_CDN_HOST` | Library › API › **CDN Hostname** (`vz-xxxxxxxx-xxx.b-cdn.net`). Copy it, don't guess it, or free previews fail with 403 |
| `BUNNY_STREAM_TOKEN_KEY` | Library › Security › Token authentication key |

Then in **Library › Security**:
- Turn ON **Embed view token authentication**. This keeps full videos members-only.
- Under **Allowed domains**, add `tv.nolimitsmedia.com`. Remove `localhost` before launch.
- Leave **CDN token authentication** OFF.

## 4. Set up the database and check the server
Run these from your own computer, in PowerShell inside `server-api`. Render's free
plan has no Shell, and you don't need it.

1. Set up the database. Put the new ministry's Railway `DATABASE_URL` in this
   window only, then run setup:
   ```
   $env:DATABASE_URL = "<the new ministry's Railway DATABASE_URL>"
   node scripts/setup-customer.js --site-name "Grace Church TV" --owner-name "Pastor Ann" --owner-email ann@gracechurch.org
   ```
   - It creates every table from `db/base_schema.sql`, runs the migrations,
     creates the Owner account and sets the name.
   - It asks for the Owner's password. Type it there, never in chat or email.
   - It refuses a database that already has pages, so it can't overwrite another
     ministry.
   - Close this PowerShell window afterwards. The address set with `$env:` lasts
     only for that window, so nothing else can use it by mistake.
   - Your own `server-api/.env` (BishopRobertson.TV's) is never used for this:
     the `$env:DATABASE_URL` you set wins.
2. Check the server settings:
   - In Render › Environment, click **Export › Download .env**.
   - Save it OUTSIDE the project folder, e.g. `Downloads\grace.env`.
   - Run: `node --env-file="$HOME\Downloads\grace.env" scripts/check-env.js`
   - It must end with `0 problem(s)`. Warnings (!) are worth reading.
   - Delete the downloaded file afterwards: it holds the ministry's keys.

## 5. Website
1. Copy `ministries/bishoprobertson-tv` and rename the copy to the ministry's
   folder name (lowercase letters, digits, dashes), e.g. `grace-church`.
2. Edit `profile.json`. `profile.example.json` in this folder shows every field:
   - `site_url` = `https://tv.nolimitsmedia.com/<folder>`
   - `api_url` = the ministry's **own** Render address from step 2. The check
     refuses two ministries sharing a server.
   - `payments`: `false` = free accounts only, with no Subscribe or pricing
     pages. The starting Terms and Privacy pages then describe free accounts,
     with no billing or Stripe (`profile-env.js` turns this into the server
     setting `PAYMENTS=false`). Leave it out to keep payments on.
   - `contact_*`: the Contact page details (step 2's `profile-env.js` turns them
     into server settings).
   - Remove `community_channels` unless the ministry has its own channels.
3. Replace `icon-192.png` and `icon-512.png` (required, exact sizes). Optionally
   replace `logo.png`, the other icons and `content/` (pictures and default
   wording). Delete BishopRobertson.TV's `content/` folder if you don't replace
   it: without it, the site uses neutral wording.
4. Check it: `node scripts/check-ministries.js <folder>`
5. Commit and push. The "Deploy ministries" action builds the site and
   publishes `https://tv.nolimitsmedia.com/<folder>/` within a few minutes.

## 6. First sign-in (Owner)
At `https://tv.nolimitsmedia.com/<folder>/#/login`, sign in as the Owner and:
- **Content › Site Settings**: logo, colours, fonts.
- **Pages › Contact, Terms, Privacy**: check the details and fill in the `[…]`
  placeholders (legal name, state).
- **Website Navigation**: menu items.
- **Integration › Cloud Storage**: connect Wasabi if they have old videos, then
  import.
- **Team**: invite staff with only the areas they need.

## 7. Before telling the ministry it's live
- [ ] Signed out: a members-only video shows the preview, then a sign-in prompt
- [ ] Free account: sign up, then the full video plays
- [ ] Upload one short video as admin; it reaches "ready"
- [ ] Contact page shows the ministry's own details (no BishopRobertson.TV)
- [ ] Forgot password email arrives
- [ ] `node scripts/check-env.js` still shows 0 problems

(This `_example` folder is skipped by the deploy because it has no `profile.json`.)
