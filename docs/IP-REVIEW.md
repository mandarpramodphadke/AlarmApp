# Copyright, trademark and IP review: Brain Alarm

Review date: 23 December 2026. This is a practical checklist, **not legal advice**. For a
commercial launch, or if anything below worries you, ask an IP lawyer in your country.

## Summary

| Area | Finding | Status |
| --- | --- | --- |
| App code (HTML, CSS, JavaScript, Java) | Written for this project. No copied third-party code. | OK |
| Libraries shipped in the app | None. The app uses only the Android SDK. JUnit is used for tests only and is not in the app. | OK |
| Problem bank (52 code problems, explanations, hints) | Original short programs and texts written for this app. The quoted compiler messages are factual tool output. | OK |
| Launcher icon, store icon, feature graphic | Original artwork (clock, bells, check mark). | OK |
| Notification icon | **Was** Google's Material "alarm" icon (Apache 2.0: allowed, but not original). **Replaced** with an original silhouette of the launcher icon. | Fixed |
| Sounds | Android: the phone's own alarm sound, nothing bundled. Web: beeps synthesized in code. | OK |
| Fonts and emoji | System fonts and the system emoji font only, nothing bundled. | OK |
| "Java" and "Python" | Trademarks of Oracle and the Python Software Foundation (PSF), used only to describe what the problems are about. No logos. Not part of the app name. A non-affiliation notice is in the store description. | OK, see below |
| App name "Brain Alarm" | No exact match found, but this was not a full clearance search. | **You: search before launch** |
| The idea (solve puzzles to stop an alarm) | Ideas aren't protected by copyright, and the idea is decades old and widely used. | Low risk, see below |
| Who owns the code | You, as between you and Anthropic, under Anthropic's terms. Copyright protection for AI-generated code can be limited. | See below |
| Repository license | The repo is public with no LICENSE file, so by default others may read the code but not reuse it. | **You: decide** |

## Details

### Java and Python trademarks

- "Java" is a registered trademark of Oracle and/or its affiliates. "Python" is a registered
  trademark of the Python Software Foundation.
- Naming a language to say what the app teaches ("fix Java errors") is ordinary descriptive
  (nominative) use. The PSF's trademark FAQ explicitly allows using the name to refer to the
  language. What to avoid:
  - Don't put "Java" or "Python" in the app's **name** or developer name. The PSF asks for
    approval before its marks are used in product or company names, and Oracle's rules are
    stricter still.
  - Don't use their **logos**: Oracle's coffee cup, Duke, or the Python two-snakes logo. The app's
    ☕ and 🐍 emoji are generic system emoji, not the logos. Don't redraw them to look like the
    logos.
  - Don't suggest the app is official, endorsed or certified.
- The store description ends with a trademark and non-affiliation notice. Keep it.

### App name

- A quick search found no Google Play app named exactly "Brain Alarm". The package name
  `com.brainalarm.app` is unused on Play. No "BRAIN ALARM" trademark record turned up in a US
  search. Similar marks exist, e.g. "BRAIN ALERT", a cancelled registration for cognitive-testing
  software.
- That is **not** a clearance search. Before you publish, search:
  - [WIPO Global Brand Database](https://branddb.wipo.int) (many countries at once),
  - [USPTO trademark search](https://tmsearch.uspto.gov) (USA),
  - [TMview](https://www.tmdn.org/tmview) (EU and many national offices),
  - your own country's trademark office, if it is not covered above,
  - Google Play and the App Store, for apps with the same or a confusingly similar name.
- Look at class 9 (software) and class 41 (education). "Brain" + "Alarm" is fairly descriptive,
  which lowers the risk of a conflict, but also means you would have weak rights in it yourself.
- The **application ID can never change** after the first upload; the display name can. If you
  might rename, choose the ID now. It doesn't have to match the name.

### The idea and patents

- Copyright doesn't protect ideas or game mechanics, only their specific expression (code, art,
  text). Brain Alarm's code, art and texts are its own.
- "Solve a puzzle to stop the alarm" has prior art going back decades. One example is
  US 4,332,019 ("Alarm clock control", a puzzle-delay alarm clock, 1982). Another is
  US 5,189,648 (an alarm you silence by playing an electronic game, 1993). Both expired long
  ago. Many apps on Google Play already use the same idea.
- Newer patents could still cover specific methods. Brain Alarm's mechanics are simple and
  generic: a typing-idle timer, a time limit and multiplication or code problems. The risk for a
  small app is low but not zero. Only a patent attorney can give a "freedom to operate" opinion,
  and that is usually only worth paying for if the app makes significant money.

### Third-party assets that would change this review

If you add any of these later, check its license first and add any required notice in the app:
fonts, sound files, images or icon packs, libraries (AndroidX, analytics, ads, crash
reporting), or code copied from Stack Overflow (CC BY-SA, which requires attribution) or from
GitHub.

### Who owns the code

- This app was written with an AI assistant. Under Anthropic's terms, Anthropic assigns to you
  whatever rights it has in the outputs. Check the terms that apply to your account (consumer
  or commercial).
- In some countries, including the USA (US Copyright Office guidance), material generated by
  AI without enough human creative input may not be protected by copyright. This doesn't stop
  you from publishing or selling the app. It may make it harder to stop someone who copies the
  code. Your own changes, selection and arrangement can add protection.

### Repository license

The GitHub repository is public and has no LICENSE file. That means "all rights reserved":
others can read the code but have no permission to copy or republish it. Choose one:

- **Keep it that way.** This is fine for a store app. Optionally make the repository private.
  Note that GitHub Pages (used for the privacy policy) needs a public repository on a free
  plan.
- **Add an open-source license** (e.g. MIT or Apache 2.0) if you want others to reuse the code.
  They could then also publish copies, though not under your app's name or icon if you treat
  those as your brand.

### Not IP, but legal: privacy

The app collects no data, so privacy-law obligations (e.g. GDPR, CCPA) are minimal. Google Play
still requires a privacy policy URL, which `PRIVACY.md` / `docs/privacy-policy.html` provides.
Fill in its two placeholders: developer name and contact email.
