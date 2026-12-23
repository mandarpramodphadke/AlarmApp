#!/usr/bin/env node
// Renders the Google Play store graphics from the real app UI:
//   fastlane/metadata/android/en-US/images/icon.png              512 x 512
//   fastlane/metadata/android/en-US/images/featureGraphic.png    1024 x 500
//   fastlane/metadata/android/en-US/images/phoneScreenshots/*.png 1080 x 1920
// Needs Playwright with Chromium (npm i -g playwright && npx playwright install chromium)
// and Python 3 with Pillow (pip install pillow) to drop the alpha channel, which Play
// does not accept in screenshots and the feature graphic.
//   NODE_PATH=$(npm root -g) node scripts/make-store-assets.js
'use strict';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'fastlane/metadata/android/en-US/images');
const shots = path.join(out, 'phoneScreenshots');
const appUrl = 'file://' + path.join(root, 'index.html');

// The launcher icon (android/app/src/main/res/drawable/ic_launcher_fg.xml) as SVG.
// viewBox 18..90 is the part of the 108dp adaptive icon that launchers show.
const ICON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72">
  <rect x="0" y="0" width="108" height="108" fill="#0F1222"/>
  <path fill="#FFB020" d="M30,40 A10,10 0 0,1 44,28 L30,40 Z"/>
  <path fill="#FFB020" d="M78,40 A10,10 0 0,0 64,28 L78,40 Z"/>
  <path stroke="#FFB020" stroke-width="4" stroke-linecap="round" d="M40,76 L35,82 M68,76 L73,82"/>
  <path fill="#FFB020" d="M54,32 A24,24 0 1,1 54,80 A24,24 0 1,1 54,32 Z"/>
  <path fill="#0F1222" d="M54,37 A19,19 0 1,1 54,75 A19,19 0 1,1 54,37 Z"/>
  <path stroke="#3DDC97" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"
        d="M45,56 L52,63 L64,49"/>
</svg>`;

function flatten(file) {
  // Play wants screenshots and the feature graphic without an alpha channel.
  execFileSync('python3', ['-c',
    'import sys; from PIL import Image; f=sys.argv[1]; Image.open(f).convert("RGB").save(f, optimize=True)', file]);
}

async function renderHtml(browser, html, width, height, file, { alpha = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: file });
  await page.close();
  if (!alpha) flatten(file);
}

async function main() {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();

  // ---------------------------------------------------------------- icon (alpha allowed)
  await renderHtml(browser, `<style>html,body{margin:0}svg{display:block;width:512px;height:512px}</style>${ICON_SVG}`,
    512, 512, path.join(out, 'icon.png'), { alpha: true });

  // ---------------------------------------------------------------- feature graphic
  await renderHtml(browser, `
<style>
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#0f1222;color:#eef0ff;
    font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  .wrap{display:flex;align-items:center;height:100%;padding:0 70px;gap:56px;box-sizing:border-box;
    background:radial-gradient(circle at 20% 50%,#1d2550 0,#0f1222 60%)}
  svg{width:220px;height:220px;border-radius:48px;flex:none;box-shadow:0 18px 50px rgba(0,0,0,.45)}
  h1{font-size:68px;margin:0 0 8px;letter-spacing:-1px}
  p{font-size:30px;margin:0 0 26px;color:#ffb020;font-weight:600}
  .chips{display:flex;gap:12px;flex-wrap:wrap}
  .chips span{font-size:22px;padding:8px 16px;border-radius:999px;background:#1a1f3a;color:#c8cdf0;
    border:1px solid #2c3463}
  code{font-family:ui-monospace,Menlo,Consolas,"Liberation Mono",monospace}
</style>
<div class="wrap">${ICON_SVG}
  <div><h1>Brain Alarm</h1><p>Solve to wake up.</p>
    <div class="chips"><span>✖️ Multiplication</span><span><code>Java</code> errors</span><span><code>Python</code> errors</span>
    <span>4 levels</span></div>
  </div>
</div>`, 1024, 500, path.join(out, 'featureGraphic.png'));

  // ---------------------------------------------------------------- phone screenshots
  // 360 x 640 CSS pixels at 3x = 1080 x 1920. A stand-in for the Android bridge makes the page
  // look exactly as it does inside the app; the clock is frozen at 07:00.
  const context = await browser.newContext({
    viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'UTC',
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const noop = () => {};
    window.AndroidAlarm = { schedule: noop, cancel: noop, setSessionActive: noop, startRing: noop, stopRing: noop };
  });
  await page.clock.setFixedTime(new Date('2026-12-24T07:00:00Z'));

  const shot = async (name) => {
    await page.waitForTimeout(400);
    const file = path.join(shots, name);
    await page.screenshot({ path: file });
    flatten(file);
    console.log('wrote', path.relative(root, file));
  };
  const setup = async (type, level) => {
    await page.goto(appUrl);
    await page.evaluate(() => localStorage.clear());
    await page.goto(appUrl);
    await page.check(`input[name=type][value=${type}]`);
    await page.check(`input[name=level][value=${level}]`);
  };
  const solveCurrent = async () => {
    const p = await page.evaluate(() => brainAlarm.state.current);
    if (p.kind === 'math') {
      await page.fill('#answer', String(p.answer));
      await page.click('#submit-btn');
    } else {
      await page.fill('#code-editor', p.solution);
      await page.click('#code-submit-btn');
    }
  };

  // Scroll so the problem's title, the editor and the hints shown are all on screen.
  const showHints = () => page.evaluate(() => {
    document.activeElement && document.activeElement.blur();
    const top = document.querySelector('#screen-solve .problem-title, #screen-solve h2') || document.getElementById('editor');
    const hints = document.getElementById('hints');
    const y = Math.min(top.getBoundingClientRect().top + scrollY - 12,
      hints.getBoundingClientRect().bottom + scrollY + 16 - innerHeight);
    window.scrollTo(0, Math.max(0, y));
  });

  // 1. Welcome screen while ringing (the page flashes; take the bright phase).
  await setup('python', 'intermediate');
  await page.click('#test-btn');
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  await shot('1_welcome.png');

  // 2. Python problem in the code editor, two hints shown.
  await page.click('#solve-btn');
  await page.click('#hint-btn');
  await page.click('#hint-btn');
  await showHints();
  await shot('2_code_editor_hints.png');

  // 3. Solved: explanation.
  await solveCurrent();
  await page.evaluate(() => document.getElementById('explain').scrollIntoView({ block: 'center' }));
  await shot('3_explanation.png');

  // 4. Java problem at Expert level.
  await setup('java', 'expert');
  await page.click('#test-btn');
  await page.click('#solve-btn');
  await page.click('#hint-btn');
  await showHints();
  await shot('4_java_expert.png');

  // 5. Multiplication.
  await setup('math', 'expert');
  await page.click('#test-btn');
  await page.click('#solve-btn');
  await page.fill('#answer', '4');
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('5_multiplication.png');

  // 6. Setup screen.
  await setup('mixed', 'super');
  await page.fill('#alarm-time', '06:30');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await shot('6_setup.png');

  // 7. All three solved.
  await setup('mixed', 'beginner');
  await page.click('#test-btn');
  await page.click('#solve-btn');
  for (let i = 0; i < 3; i++) {
    await solveCurrent();
    if (i < 2) await page.click('#next-btn');
  }
  await page.waitForSelector('#screen-done.active');
  await shot('7_done.png');

  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
