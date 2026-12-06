# Brain Alarm

An alarm clock you can only switch off by solving **3 problems**: either
multiplication or fixing a Java/Python error. After each one you get an
explanation.

It's a plain web app (HTML + CSS + JavaScript, no build step), so it runs in any
modern browser on a phone or computer.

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

For code problems the broken line is highlighted, the compiler/interpreter
error is shown, and the answer box starts with the broken line so you only have
to correct it. Answers are compared ignoring spacing, phone "smart quotes",
and (for Python) `'` vs `"`.

## Running it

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
  accepted fix must work, and the answer checker must accept every fix and
  reject the broken line. It also checks the multiplication generator.
- `tests/e2e.js` drives the whole flow in Chromium with Playwright, using
  shortened timers (`?idle=2&grace=8`): ringing, the 15 s re-ring, the 15 min
  return to the welcome screen, solving, wrong answers, and the scheduled alarm.

You can shorten the timers to try them yourself:
`index.html?idle=5&grace=30` (seconds).

## Files

- `index.html`: the four screens (setup, welcome, solve, done)
- `css/style.css`: styling
- `js/problems.js`: problem bank, multiplication generator, answer checking
- `js/app.js`: alarm scheduling, timers, sound and UI
