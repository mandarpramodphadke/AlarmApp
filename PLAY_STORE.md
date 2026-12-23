# Publishing Brain Alarm on Google Play

Step-by-step, from no developer account to a live app. "Stage" here means Play's
**internal testing** track first, then **closed testing**, then **production**.

Play Console changes its menus from time to time. If a label below doesn't match exactly, look
for the closest one. Requirements checked on 23 December 2026: new apps must target Android 16
(API 36), which this app does.

## What's already prepared in this repository

| File | What it's for |
| --- | --- |
| `android/` | The app, targeting API 36, version 1.2 (code 3), ready for release signing. |
| `android/gradlew` | Builds without installing Gradle: `./gradlew bundleRelease`. |
| `scripts/create-upload-key.sh` | Creates your upload key and `android/keystore.properties`. |
| `android/keystore.properties.example` | What the signing file looks like, if you'd rather write it by hand. |
| `.github/workflows/android-release.yml` | Optional: builds the signed `.aab` on GitHub from repository secrets. |
| `fastlane/metadata/android/en-US/` | Store listing: title, short and full description, release notes, icon, feature graphic, 7 screenshots. |
| `scripts/make-store-assets.js` | Re-renders the icon, feature graphic and screenshots from the app. |
| `PRIVACY.md`, `docs/privacy-policy.html` | Privacy policy (Play requires a URL to one). |
| `docs/IP-REVIEW.md` | Copyright, trademark and IP review. |

## 0. Decide now: these can't change later

1. **Application ID: `com.brainalarm.app`.** It is permanent after the first upload. It's unused
   on Google Play today. To change it, edit `applicationId` in `android/app/build.gradle` before
   your first upload (the `namespace` line can stay).
2. **App name.** It can change later, but do the trademark search in `docs/IP-REVIEW.md` first.
3. **Free or paid.** A free app can never become paid. Brain Alarm is set up as free.

## 1. Create a Google Play developer account (once)

1. Go to <https://play.google.com/console/signup> with the Google account you want to own the
   app.
2. Choose **Personal** (just you) or **Organization** (a company; needs a D-U-N-S number).
3. Pay the one-time **US$25** fee and complete identity verification. You'll need a government
   ID, and possibly a phone number check and a check that you have an Android device (done in
   the Play Console app). This can take a few days.
4. **Personal accounts created after 13 November 2023** must run a **closed test with at least
   12 testers opted in for 14 days in a row** before they can publish to production (step 8).
   Organization accounts don't need to. Start recruiting testers now: friends, family,
   colleagues, anyone with an Android phone and a Google account.

## 2. Create your upload key (once, on your own computer)

Google Play uses **Play App Signing**: Google keeps the key that signs the app for users. You
sign each upload with your own **upload key**.

You need a JDK 17+ (or Android Studio, which includes one). Then:

```bash
scripts/create-upload-key.sh
```

It asks for a name, a country code and a password. It then creates `../brainalarm-upload.jks`
(outside the repository) and `android/keystore.properties` (ignored by git).

- **Back up the `.jks` file and the password** (e.g. in a password manager). If you lose them,
  Play support can reset the upload key, but it takes days.
- **Never commit** the `.jks` file or `keystore.properties`. `.gitignore` already excludes them.
- Windows without Git Bash: use Android Studio > **Build > Generate Signed App Bundle** >
  **Create new…**, then fill in `android/keystore.properties` by hand from
  `keystore.properties.example`.

## 3. Build the release bundle (.aab)

On your computer (JDK 17+ and the Android SDK with platform 36; Android Studio installs both):

```bash
cd android
```

```bash
echo "sdk.dir=$HOME/Android/Sdk" > local.properties
```

Use your real SDK folder; on macOS it's usually `~/Library/Android/sdk`.

```bash
./gradlew bundleRelease
```

The result is `android/app/build/outputs/bundle/release/app-release.aab`. That's the file you
upload. Without an upload key the build stops with an explanation, because Play rejects bundles
signed with the debug key.

**Or on GitHub:** add the three secrets listed at the top of
`.github/workflows/android-release.yml`. Then open the **Actions** tab > **Android release
bundle** > **Run workflow**, and download `brain-alarm-aab` from the finished run. The workflow
must be on the default branch (`main`) to appear in the Actions tab.

## 4. Host the privacy policy

1. In `PRIVACY.md` **and** `docs/privacy-policy.html`, replace `[DEVELOPER NAME]` and
   `[CONTACT EMAIL]`.
2. Merge this branch into `main`.
3. GitHub repository > **Settings > Pages** > Source: **Deploy from a branch**, Branch: `main`,
   folder `/docs` > **Save**.
4. After a minute the policy is at
   `https://mandarpramodphadke.github.io/AlarmApp/privacy-policy.html`. Open it to check.

Or use `https://github.com/mandarpramodphadke/AlarmApp/blob/main/PRIVACY.md` as the URL. Any
public, non-PDF page works.

## 5. Create the app in Play Console

**Home > Create app**:

- App name: `Brain Alarm: Solve to Wake Up` (or just `Brain Alarm`)
- Default language: English (United States)
- App or game: **App**. Free or paid: **Free**.
- Tick the declarations (Developer Program Policies, US export laws) > **Create app**.

## 6. Fill in "App content" (Policy and programs > App content)

| Section | Answer |
| --- | --- |
| Privacy policy | The URL from step 4. |
| App access | **All functionality is available without any access restrictions.** Optional note for reviewers: "No login. Tap Ring now (test) to try the alarm. After 3 wrong answers the answer is shown, so a session can always be finished." |
| Ads | **No, my app does not contain ads.** |
| Content rating | Start the questionnaire, enter your email, and pick the closest category (e.g. *Utility, productivity, communication or other*). Answer **No** to everything: violence, fear, sexuality, language, drugs, gambling, user interaction or content sharing, location sharing, digital purchases. It should come out as Everyone / PEGI 3. |
| Target audience and content | Age groups **13–15, 16–17, 18 and over**. Not choosing under-13 avoids the extra Families policy requirements. Appeals to children: **No**. |
| News app | No. |
| Data safety | "Does your app collect or share any of the required user data types?" **No**. Then submit. The app has no internet permission and saves settings only on the phone. |
| Advertising ID | **No**, the app doesn't use it. |
| Government apps, financial features, health | No / My app doesn't provide any. |
| **Full-screen intent** | Declare that the app's core functionality is an **alarm** (it shows the wake-up screen over the lock screen). Android 14+ only allows full-screen alarms by default for declared alarm and calling apps. |
| **Foreground service permissions** (if listed) | The ringing service uses the type `systemExempted`, which Android reserves for alarm apps that hold `USE_EXACT_ALARM`. If Play asks, describe it as: "Rings the alarm and keeps the wake-up session running until the user has solved the problems; if it were stopped, the alarm would stop ringing." If a video is requested, record about 30 seconds on a phone: set an alarm, lock the phone, alarm rings over the lock screen, press Home while solving, alarm rings again. Upload it to YouTube as unlisted. |
| **Exact alarm / USE_EXACT_ALARM** (if asked) | Core functionality: **alarm clock**. The app schedules the wake-up alarm the user sets. |

## 7. Store listing (Grow users > Store presence > Main store listing)

Copy from `fastlane/metadata/android/en-US/`:

| Field | File | Limit |
| --- | --- | --- |
| App name | `title.txt` | 30 |
| Short description | `short_description.txt` | 80 |
| Full description | `full_description.txt` | 4000 |
| App icon | `images/icon.png` (512 × 512) | |
| Feature graphic | `images/featureGraphic.png` (1024 × 500) | |
| Phone screenshots | `images/phoneScreenshots/1_…png` to `7_…png` (1080 × 1920, in order) | 2–8 |

Also under **Store settings**:

- **App category:** Tools, or Education if you'd rather.
- **Tags:** e.g. Alarm clock.
- **Contact email:** required and shown publicly; a separate address is fine.

## 8. Internal testing: the first "stage" (minutes, no production access needed)

1. **Test and release > Testing > Internal testing > Testers**: create an email list with your
   own Google account and up to 100 testers > **Save**.
2. **Releases > Create new release**.
   - On the first release, accept **Play App Signing** (Google-generated app signing key, the
     default).
   - Upload `app-release.aab`.
   - Release name: `1.2 (3)`.
   - Release notes: paste `fastlane/metadata/android/en-US/changelogs/3.txt` between
     `<en-US>` tags (Play shows the format).
   - **Next > Save and publish** (or **Start rollout**).
3. Back on **Testers**, copy the **join link** and open it on your phone (signed in as a tester).
   Accept, then install from Google Play.
   - **Uninstall the sideloaded `BrainAlarm.apk` first.** It's signed with a different key, so
     Play can't update it.
4. Test on a real phone, ideally one on Android 14 or newer. These changed with this release
   and could not be tested on a device here:
   - Set an alarm 2 minutes ahead and lock the phone. It rings and shows the welcome screen
     over the lock screen, and **Solve problem** silences it.
   - Press **Home** while solving: it rings again. The **Back** gesture shows "Solve the
     problems…" and stays in the app.
   - Open a code problem: the keyboard doesn't cover the editor, and nothing hides under the
     status or navigation bar.
   - Restart the phone with an alarm set: it still rings.
   - Check Play Console's **pre-launch report** (Testing > Pre-launch report). Google runs the
     app on real devices automatically after each upload.

## 9. Closed testing: required for new personal accounts (14 days)

1. **Testing > Closed testing > Create track** (e.g. "Beta") > **Countries/regions**: pick
   where testers live.
2. **Testers**: add an email list or a Google Group with **at least 12 people**. Aim for 15–20,
   because the count must stay at 12+ for the whole 14 days.
3. **Create new release**: use **Add from library** to pick the bundle you already uploaded,
   then **Save > Send for review**. Closed releases are reviewed, which can take a few days.
4. Once it's approved, send testers the join link. Each one must **accept on the web and
   install** the app. The 14 days count only while 12+ testers are opted in.
5. Encourage real use, and ship an update during the test if testers find problems. Google asks
   about this.
6. After 14 days: **Dashboard > Apply for production**. Answer the questions about your test
   and the app's readiness. Google usually replies within about a week. If it's refused, keep the
   test running, act on the feedback and apply again.

## 10. Production

1. **Test and release > Production > Countries/regions**: add countries.
2. **Create new release** > add the bundle from the library, or **Promote release** from
   closed testing. Then release notes > **Next**.
3. Optional: choose a **staged rollout** (e.g. 20%) and raise it later.
4. **Send for review.** The first review of a new app can take several days. Under
   **Publishing overview** you can turn on **Managed publishing** to choose the moment it goes
   live after approval.

## 11. Every update after that

1. In `android/app/build.gradle`, raise `versionCode` by 1 (it must always go up) and set
   `versionName`, e.g. `4` / `'1.3'`.
2. Add `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt`.
3. Run `./gradlew bundleRelease`, or the GitHub workflow. Upload to internal testing, check it,
   then promote to production.
4. Each August Google raises the required target API level. Expect to bump `targetSdk` and
   `compileSdk` about once a year.

## Troubleshooting

| Message | Fix |
| --- | --- |
| "…signed in debug mode" | The bundle wasn't signed with the upload key. Redo step 2 and step 3. |
| "Version code 3 has already been used" | Raise `versionCode` (step 11). |
| "The Android App Bundle was signed with the wrong key" | Use the same upload key as for the first upload. If it's lost: **Test and release > App integrity > App signing > Request upload key reset**. |
| "Your app must target Android 16 (API level 36) or higher" | Already done in this version (`targetSdk 36`). Rebuild if you see it with an older bundle. |
| Build: "No upload key configured" | `android/keystore.properties` is missing or incomplete; see `keystore.properties.example`. |
| Build: "SDK location not found" | Create `android/local.properties` with `sdk.dir=…` (step 3). |
| App installed from Play but no full-screen alarm on Android 14+ | Make sure the full-screen intent declaration (step 6) is approved. The app also sends you to the system setting if it's off. |
