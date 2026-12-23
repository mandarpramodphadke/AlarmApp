# Brain Alarm

An alarm clock you can only switch off by solving **3 problems**: either
multiplication or fixing a Java/Python error. After each one you get an
explanation.

It runs as an **Android app** (`dist/BrainAlarm.apk`) or as a plain web app in
any modern browser. Both use the same screens and problem logic.

## Android app

Install `dist/BrainAlarm.apk` on your phone (Android 8.0 or newer):

1. Copy the APK to the phone (or download it from GitHub on the phone).
2. Open it. Android will ask you to allow installing apps from that source
   (your browser or file manager). Allow it, then tap **Install**.
3. Open Brain Alarm and allow notifications when asked. This is what lets the
   alarm appear over the lock screen.

What the Android version adds over the browser version:

- Rings at the set time **even when the app is closed or the phone is locked**
  (it uses the system alarm clock, which also survives Doze and is restored
  after a reboot).
- Uses your phone's **alarm sound on the alarm volume**, and vibrates.
- Shows the welcome screen **over the lock screen** and turns the screen on.
- **No escaping:** during a wake-up session the Back button is blocked, and
  leaving the app (Home button, switching apps, turning the screen off) makes
  it ring again. Typing in the app silences it, as with the 15-second rule.
- Keeps the screen on while you solve.

The APK is signed with a debug key (fine for installing yourself, not for the
Play Store). Building it again on another machine produces a different key, so
to install such a build you'd first uninstall the old one. The same applies when
you switch to the Google Play version.

### Google Play

See **[PLAY_STORE.md](PLAY_STORE.md)** for every step: upload key, signed
bundle, store listing (`fastlane/metadata/`), privacy policy
([PRIVACY.md](PRIVACY.md)), Play Console declarations, and the internal,
closed and production tracks. [docs/IP-REVIEW.md](docs/IP-REVIEW.md) covers
copyright, trademarks and IP.

### Building

Needs JDK 17+ and the Android SDK (platform 36, build-tools 36). The Gradle
wrapper downloads Gradle itself:

```bash
cd android
echo "sdk.dir=/path/to/android-sdk" > local.properties
./gradlew assembleRelease    # APK to sideload (debug-signed unless an upload key is set up)
./gradlew bundleRelease      # .aab for Google Play (needs your upload key, see PLAY_STORE.md)
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`,
the bundle to `android/app/build/outputs/bundle/release/app-release.aab`.
The build copies `index.html`, `css/` and `js/` from the repository root into
the APK, so the web app stays the single source for the UI.

## How it works

1. Pick an **alarm time**, a **problem type** (Multiplication, Java errors,
   Python errors or Mixed) and a **difficulty**, then press **Set alarm**.
2. At the alarm time a **welcome screen** appears and the alarm rings.
3. Press **Solve problem**. The ringing stops and the first problem appears.
4. **Stop typing for 15 seconds** and the alarm rings again. Typing silences it.
5. **Solve nothing for 15 minutes** (even if you keep typing random things to
   keep the 15-second timer alive) and you're sent back to the welcome screen
   with the alarm ringing. Press **Solve problem** again to silence it. Problems
   you already solved still count.
6. Each correct answer shows an explanation. Three wrong attempts reveal the
   answer and explanation, and you get a new problem (the revealed one doesn't
   count).
7. After 3 solved problems the alarm is off. You see a summary of all three,
   and the alarm is set again for the same time tomorrow.

### Difficulty levels

| Level        | Multiplication               | Code errors (Java / Python)                                    |
|--------------|------------------------------|----------------------------------------------------------------|
| Beginner     | 1 digit × 1 digit            | missing `;` `:` quotes and brackets, wrong case. Hint shown.    |
| Intermediate | 2 digits × 1 digit           | `=` vs `==`, loops, generics, f-strings, indentation           |
| Expert       | 2 digits × 2 digits          | checked exceptions, switch expressions, lambdas, walrus `:=`   |
| Super Expert | 3 digits × 3 digits          | type erasure, records, pattern matching, async, dataclasses    |

### Code problems

Code problems open the whole broken program in a small **code editor** with
line numbers. The compiler/interpreter error is shown above it. Fix the code
and press **Check**.

- **Tab** / **Shift+Tab** indent and unindent (also several selected lines),
  **Enter** keeps the indentation (one level deeper after `{` or `:`),
  **Ctrl+Enter** checks. Press **Esc** then **Tab** to move out of the editor.
- **↺ Reset** puts back the original code (Ctrl+Z undoes a reset).
- **💡 Hint** reveals up to **3 hints**, one at a time: what kind of error it
  is, which line it's on, then what to change.
- Answers are compared ignoring formatting: spacing, line breaks in Java,
  2- vs 4-space indentation in Python, phone "smart quotes", and `'` vs `"` in
  Python. If you fix the right line but also changed another one, you're told
  which line, and it doesn't use up a try. Nor does submitting the code
  unchanged.
- After 3 wrong tries the fixed program is shown with its explanation.

Multiplication problems have a single answer box. They have no editor and no
hint button, just one general tip after a wrong answer.

## Running it in a browser

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit http://localhost:8080.

**Keep the tab open.** A web page can only ring while it is open. The app asks
the browser to keep the screen awake (Wake Lock) where that's supported. Browsers
only allow sound after you interact with the page, so tap the page once after
loading it (setting the alarm counts).

## Tests

```bash
npm test
```

- `tests/verify-problems.js` compiles/runs **every** code problem with real
  `javac` (Java 17+) and `python3` (3.10+). Each buggy snippet must fail, each
  accepted fix and alternative program must work, and the answer checker must
  accept every fixed program and reject the broken one. Every problem must have
  3 hints, the second naming the bug's line. It also checks the multiplication
  generator.
- `tests/e2e-android-bridge.js` checks the page's side of the Android bridge
  (scheduling, ringing, silencing, sessions) with a fake `AndroidAlarm`.
- `cd android && ./gradlew testDebugUnitTest` unit-tests the native alarm
  scheduling (next occurrence, rollover to tomorrow, early delivery).
- `tests/e2e.js` drives the whole flow in Chromium with Playwright, using
  shortened timers (`?idle=2&grace=8`): ringing, the 15 s re-ring, the 15 min
  return to the welcome screen, solving, wrong answers, the code editor
  (Tab, auto-indent, Reset, undo), hints, and the scheduled alarm.

You can shorten the timers to try them yourself:
`index.html?idle=5&grace=30` (seconds).

## Files

- `index.html`: the four screens (setup, welcome, solve, done)
- `css/style.css`: styling
- `js/problems.js`: problem bank, multiplication generator, answer checking
- `js/app.js`: alarm scheduling, timers, sound and UI
- `android/`: the Android app (WebView host, `AlarmManager` scheduling, alarm
  sound service, boot receiver)
- `dist/BrainAlarm.apk`: the built Android app (debug-signed, for sideloading)
- `PLAY_STORE.md`, `PRIVACY.md`, `docs/`: Google Play guide, privacy policy, IP review
- `fastlane/metadata/android/en-US/`: Play store listing text, icon, feature graphic, screenshots
- `scripts/create-upload-key.sh`: creates the Play upload key;
  `scripts/make-store-assets.js`: renders the store graphics from the app
- `.github/workflows/android-release.yml`: builds the signed bundle on GitHub
