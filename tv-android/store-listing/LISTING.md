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

**Screenshots:** in the Android TV emulator, open the app and use the camera
button on the emulator toolbar. Take 4: the home screen, a row with a tile
highlighted, the sign-in screen with the code, and a video playing. Each is
saved at 1920×1080.

## Text

**App name:** BishopRobertson.TV

**Short description** (Google Play, 80 characters max):

> Watch messages and series from Bishop Robertson on your TV.

**Full description** (both stores):

> Watch Bishop Robertson's messages and series on the big screen.
>
> • Browse new messages, series and archives with your remote
> • Pick up where you left off with Continue Watching
> • Sign in easily: the TV shows a short code, you enter it on your phone
> • Full-screen video with pause, play and skip
>
> Members sign in with their BishopRobertson.TV account. Your place in each
> message is saved, so you can start on the TV and continue on your phone or
> computer.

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

**In-app purchases:** none inside the TV app. Members sign in with an existing
account.

**Data safety (Google Play):**
- The TV app itself stores only the sign-in on the TV.
- The website it shows collects: name and email (account), viewing progress
  (Continue Watching). Used for app functionality and account management.
  Not sold, not shared for advertising.
- Data is encrypted in transit (HTTPS only).
- Users can request account deletion through the ministry's contact email,
  or remove a TV in My Account › Mobile & TV apps.

**Sign-in for the store reviewers:** both stores test members-only content,
so create a test account (an ordinary member login, not an admin) and give
its email and password in the review notes. Type the password only into the
store's form.

## Where the app is offered

**Google Play:** in Play Console → Test and release → Advanced settings →
Form factors, add **Android TV** and upload the TV banner and TV screenshots.
Leave phones and tablets out (TV only). Google reviews TV apps separately; it
checks that the remote works everywhere and Back always does something
sensible.

**Amazon Appstore:** under Device Support choose the **Fire TV** devices only.

## Account notes

- **Google Play:** open the account as an **organization** in the ministry's
  name. It needs a free D-U-N-S number. A personal account would first have
  to run a closed test with at least 12 testers for 14 days before going public.
- **Amazon Developer:** free; the same ministry name and support email.
- Every update: raise `versionCode` (1 → 2 → 3…) and `versionName` in
  `tv-android/ministry.properties`, push, and upload the new signed files.
