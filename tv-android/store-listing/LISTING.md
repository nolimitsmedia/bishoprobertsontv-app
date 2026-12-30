# Store listing — BishopRobertson.TV (Fire TV / Android TV)

Copy-paste text and answers for the Amazon Appstore and Google Play.
Have the ministry approve the wording before submitting.

## Artwork in this folder

| File | Amazon Appstore | Google Play |
|---|---|---|
| `icon-512.png` | Large icon (512×512) | App icon (512×512) |
| `icon-114.png` | Small icon (114×114) | — |
| `tv-banner-1280x720.png` | Fire TV icon / banner (1280×720) | Android TV banner (1280×720) |
| `background-1920x1080.png` | Fire TV background image (1920×1080) | — |
| `feature-graphic-1024x500.png` | — | Feature graphic (1024×500) |
| Screenshots (you take them) | 3–10 at 1920×1080 | 1–8 TV screenshots at 1920×1080 |

**Screenshots:** in the Android TV emulator, open the app signed in with the
reviewer test account, and use the camera button on the emulator toolbar. Each
is saved at 1920×1080. Take 5:
1. the home screen (featured message at the top)
2. a row with a tile highlighted
3. Search with a few results
4. Live (a live service if you can time it, otherwise the "Next live" screen)
5. a message playing
Use real messages only (not test uploads).

## Text

**App name:** BishopRobertson.TV

**Short description** (Google Play, 80 characters max):

> Watch messages and series from Bishop Robertson on your TV.

**Full description** (both stores):

> Watch Bishop Robertson's messages, series and live services on the big screen.
>
> • Watch live services as they happen
> • Browse new messages, series and archives with your remote, or search
> • Pick up where you left off with Continue Watching and My List
> • Sign in easily: the TV shows a short code, you enter it on your phone
> • Full-screen video with pause, play and skip
>
> Sign in with a free BishopRobertson.TV account (create one in a minute at
> tv.nolimitsmedia.com/bishoprobertson-tv). Your place in each message is saved,
> so you can start on the TV and continue on your phone or computer.

**Category:** Lifestyle (or Entertainment). Choose what the ministry prefers.

**Contact email:** the ministry's support address (not a personal inbox).

**Website:** https://tv.nolimitsmedia.com/bishoprobertson-tv/

**Privacy policy URL:** https://tv.nolimitsmedia.com/bishoprobertson-tv/#/privacy
Both stores require it. The Privacy page still needs the ministry's legal name
and mailing address (open item); fill those in first.

## Questionnaire answers

**Content rating** (both stores): religious teaching, no violence, sexual
content, gambling or profanity. No user chat inside the TV app.
Expect "Everyone" / "3+".

**Ads:** No ads.

**In-app purchases / payments:** none. Accounts and videos are free; there are
no subscriptions or purchases anywhere (Dec 18, 2026 decision).

**Data safety (Google Play):**
- The TV app itself stores only the sign-in on the TV.
- Collected for an account: name, email address, phone number (required at
  sign-up), and optional organization. Also app activity: viewing progress,
  My List, live-service reminders. Purpose: app functionality and account
  management. Not sold, not shared for advertising. No payment information.
- Data is encrypted in transit (HTTPS only).
- **Account creation:** yes (on the website; the TV signs in with a code).
- **Account deletion:** yes. In the app: TV home shows where to delete
  ("Manage or delete your account at …/#/delete-account"). On the web:
  My Account › Settings › Delete account (immediate; view counts kept without
  the person).
- **Delete account URL** (Data safety › Data deletion):
  https://tv.nolimitsmedia.com/bishoprobertson-tv/#/delete-account
  (shows the app name, the steps, and what is deleted and kept).

**Sign-in for the store reviewers:** the TV app needs a sign-in to watch, so
create a test account (an ordinary free account, not an admin and not a
Partner) and give its email and password in the review notes, with:
"On the TV choose Sign in; enter the code at the address shown, signed in as
this account." Type the password only into the store's form. Don't delete this
account while the app is in review.

## Where the app is offered

**Google Play:** in Play Console → Test and release → Advanced settings →
Form factors, add **Android TV** and upload the TV banner and TV screenshots.
Leave phones and tablets out (TV only). Google reviews TV apps separately; it
checks that the remote works everywhere and Back always does something
sensible.

**Amazon Appstore:** under Device Support choose the **Fire TV** devices only.

## Signing key (create once, keep forever)

The stores identify the app by this key: every update must be signed with the
same one. Losing it means publishing a new app. Make it on your own computer
(Java's keytool comes with Android Studio):

```
keytool -genkeypair -v -keystore bishoprobertson-tv-release.jks -alias brtv -keyalg RSA -keysize 4096 -validity 10000
```
It asks for a password and the organization details (use the ministry's
legal name). Then:
1. Back up the .jks file and the password in two safe places (e.g. a password
   manager and an offline drive). Never commit it, email it or paste it in chat.
2. Turn the file into text for GitHub (PowerShell):
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("bishoprobertson-tv-release.jks")) | Set-Clipboard`
3. GitHub › admin-panel repository › Settings › Secrets and variables ›
   Actions › New repository secret, four times:
   - `TV_KEYSTORE_BASE64` = paste (from step 2)
   - `TV_KEYSTORE_PASSWORD` = the keystore password
   - `TV_KEY_ALIAS` = `brtv`
   - `TV_KEY_PASSWORD` = the key password (the same one, if you pressed Enter)
4. Push any change (or run "Build TV app" from Actions). The run's artifacts
   then include the signed **APK** (Amazon) and **.aab** (Google Play).

Google Play: choose "Let Google manage and protect your app signing key"
(Play App Signing); the .jks above becomes your upload key.

## Before submitting — checklist

- [ ] Terms and Privacy: payment wording removed (scripts/remove-payment-wording.js)
      and the legal name, state and address filled in
- [ ] Privacy URL and Delete account URL open without signing in
- [ ] Signing key made, backed up, and the 4 GitHub secrets added; signed APK and
      .aab downloaded from the "Build TV app" run
- [ ] `versionCode` / `versionName` set in tv-android/ministry.properties
- [ ] Reviewer test account created and tested on the emulator
- [ ] 5 screenshots taken with real messages
- [ ] Ministry approved this listing text

## Account notes

- **Google Play:** open the account as an **organization** in the ministry's
  name. It needs a free D-U-N-S number. A personal account would first have
  to run a closed test with at least 12 testers for 14 days before going public.
- **Amazon Developer:** free; the same ministry name and support email.
- Every update: raise `versionCode` (1 → 2 → 3…) and `versionName` in
  `tv-android/ministry.properties`, push, and upload the new signed files.
