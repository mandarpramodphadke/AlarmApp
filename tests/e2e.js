#!/usr/bin/env node
/*
 * End-to-end test of the alarm flow in a real browser (Playwright + Chromium).
 * Uses shortened timings: idle = 2 s, grace = 8 s.
 *
 * Usage: node tests/e2e.js [--shots <dir>]
 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');

const shotsIdx = process.argv.indexOf('--shots');
const shotsDir = shotsIdx > 0 ? process.argv[shotsIdx + 1] : null;
const url = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?idle=2&grace=8';

let failures = 0;
function expect(cond, msg) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!cond) failures++;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  const app = (expr) => page.evaluate(expr);
  const screen = () => app('brainAlarm.state.screen');
  const ringing = () => app('brainAlarm.ringing');
  const shot = async (name) => { if (shotsDir) await page.screenshot({ path: path.join(shotsDir, name + '.png'), fullPage: true }); };

  async function solveCurrent() {
    const p = await app('({kind: brainAlarm.state.current.kind, a: brainAlarm.state.current.answerText})');
    await page.fill('#answer', p.a);
    await page.click('#submit-btn');
  }

  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  expect(await screen() === 'setup', 'starts on setup screen');
  await shot('1-setup');

  // ---------------- multiplication run ----------------
  await page.click('text=Ring now (test)');
  expect(await screen() === 'welcome', 'alarm shows welcome screen');
  expect(await ringing(), 'alarm is ringing on welcome screen');
  await shot('2-welcome');

  await page.click('#solve-btn');
  expect(await screen() === 'solve', 'Solve problem opens a problem');
  expect(!(await ringing()), 'ringing stops after Solve problem');
  await shot('3-math');

  await sleep(2600);
  expect(await ringing(), 'rings again after 2 s without typing');
  expect(await app('brainAlarm.ringReason') === 'idle', 'ring reason is idle');
  expect(await page.isVisible('#idle-banner'), 'idle banner visible');
  await shot('4-idle-ring');

  await page.type('#answer', '1');
  expect(!(await ringing()), 'typing silences the idle ring');
  expect(!(await page.isVisible('#idle-banner')), 'idle banner hidden after typing');

  // Keep typing junk (never solving) past the 8 s grace window.
  for (let i = 0; i < 10; i++) {
    await page.type('#answer', 'x');
    await sleep(900);
    if (await screen() === 'welcome') break;
  }
  expect(await screen() === 'welcome', 'typing without solving returns to welcome after grace period');
  expect(await ringing(), 'alarm rings again on welcome after grace period');
  expect((await page.textContent('#welcome-msg')).includes("haven't solved"), 'welcome explains the timeout');
  await shot('5-timeout-welcome');

  await page.click('#solve-btn');
  expect(!(await ringing()), 'Solve problem silences it again');

  // Solving one problem resets the grace window.
  await solveCurrent();
  expect(await page.isVisible('#explain'), 'explanation shown after a correct answer');
  expect((await page.textContent('#explain-text')).length > 20, 'explanation has text');
  await shot('6-explanation');
  await page.click('#next-btn');

  // Wrong answers: 3 strikes reveals the answer and swaps the problem; it doesn't count.
  const before = await app('brainAlarm.state.current.id');
  for (let i = 0; i < 3; i++) {
    await page.fill('#answer', '-1');
    await page.click('#submit-btn');
  }
  expect((await page.textContent('#explain-title')).includes('Out of tries'), 'answer revealed after 3 wrong attempts');
  expect(await app('brainAlarm.state.solved.length') === 1, 'revealed problem does not count');
  await page.click('#next-btn');
  expect(await app('brainAlarm.state.current.id') !== before, 'a new problem replaces the revealed one');

  await solveCurrent();
  await page.click('#next-btn');
  await solveCurrent();
  expect(await screen() === 'done', 'done screen after 3 solved problems');
  expect(!(await ringing()), 'alarm off when done');
  expect((await page.$$('.summary-item')).length === 3, 'summary lists 3 explained problems');
  await sleep(2500);
  expect(!(await ringing()), 'no idle ring after finishing');

  // ---------------- code runs (Java + Python, every level) ----------------
  for (const type of ['java', 'python']) {
    for (const level of ['beginner', 'intermediate', 'expert', 'super']) {
      await page.click('#home-btn');
      await page.check(`input[name="type"][value="${type}"]`, { force: true });
      await page.check(`input[name="level"][value="${level}"]`, { force: true });
      await page.click('text=Ring now (test)');
      await page.click('#solve-btn');
      if (type === 'java' && level === 'expert') await shot('7-java-expert');
      if (type === 'python' && level === 'intermediate') await shot('8-python-intermediate');
      // The input starts with the broken line; submitting it unchanged is rejected.
      await page.click('#submit-btn');
      const fb = await page.textContent('#feedback');
      expect(fb.includes('still the broken line'), `${type}/${level}: unchanged line rejected`);
      for (let i = 0; i < 3; i++) {
        await solveCurrent();
        if (i < 2) await page.click('#next-btn');
      }
      expect(await screen() === 'done', `${type}/${level}: 3 problems solved`);
    }
  }
  await shot('9-done');

  // ---------------- scheduled alarm fires ----------------
  await page.click('#home-btn');
  const soon = await page.evaluate(() => {
    const d = new Date(Date.now() + 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  await page.fill('#alarm-time', soon);
  await page.click('#arm-btn');
  expect(await page.isVisible('#armed-card'), 'alarm armed');
  await page.evaluate(() => { brainAlarm.state.nextFire = Date.now() + 500; });
  await sleep(1000);
  expect(await screen() === 'welcome' && await ringing(), 'armed alarm fires at its time');

  expect(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
  await browser.close();
  console.log(`\n${failures} failures`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
