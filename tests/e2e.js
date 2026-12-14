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

  const current = () => app('brainAlarm.state.current');
  const editorValue = () => page.inputValue('#code-editor');

  async function solveCurrent() {
    const p = await current();
    if (p.kind === 'code') {
      await page.fill('#code-editor', p.solution);
      await page.click('#code-submit-btn');
    } else {
      await page.fill('#answer', p.answerText);
      await page.click('#submit-btn');
    }
  }

  async function startRun(type, level) {
    if (await screen() === 'done') await page.click('#home-btn');
    else if (await screen() !== 'setup') await page.reload(); // abandon a session mid-way
    await page.check(`input[name="type"][value="${type}"]`, { force: true });
    await page.check(`input[name="level"][value="${level}"]`, { force: true });
    await page.click('text=Ring now (test)');
    await page.click('#solve-btn');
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
  expect(!(await page.isVisible('#code-editor')) && !(await page.isVisible('#hint-btn')),
    'multiplication has no code editor and no hint button');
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

  // ---------------- code editor and hints ----------------
  await startRun('python', 'intermediate');
  let p = await current();
  expect(await page.isVisible('#code-editor'), 'code problem shows the editor');
  expect(await editorValue() === p.code.join('\n'), 'editor starts with the whole broken program');
  expect((await page.$$('#gutter span')).length === p.code.length, 'gutter numbers every line');
  expect(!(await page.isVisible('#answer')), 'no single-line answer box for code');

  await page.click('#code-submit-btn');
  expect((await page.textContent('#feedback')).includes('still the broken code'), 'unchanged program rejected');
  expect(await app('brainAlarm.state.attempts') === 0, 'unchanged program does not use a try');

  // Hints: one at a time, three in total.
  expect((await page.textContent('#hint-btn')).includes('Hint 1 of 3'), 'hint button offers hint 1 of 3');
  expect((await page.$$('#hints li')).length === 0, 'no hints shown up front');
  await page.click('#hint-btn');
  expect((await page.$$eval('#hints li', (l) => l.map((x) => x.textContent))).join('|') === p.hints[0], 'first click shows hint 1');
  await page.click('#hint-btn');
  await page.click('#hint-btn');
  const shown = await page.$$eval('#hints li', (l) => l.map((x) => x.textContent));
  expect(shown.join('|') === p.hints.join('|'), 'three clicks show all 3 hints in order');
  expect(await page.isDisabled('#hint-btn') && (await page.textContent('#hint-btn')).includes('No more'), 'hint button done after 3');
  expect(new RegExp(`\\bline ${p.line}\\b`, 'i').test(shown[1]), 'hint 2 points at the bug line');
  await shot('7-code-hints');

  // Tab / Shift+Tab / Enter auto-indent / Reset.
  await page.focus('#code-editor');
  await page.evaluate(() => document.getElementById('code-editor').setSelectionRange(0, 0));
  await page.keyboard.press('Tab');
  expect((await editorValue()).startsWith('    ' + p.code[0]), 'Tab inserts 4 spaces');
  expect(await page.evaluate(() => document.activeElement.id) === 'code-editor', 'Tab keeps focus in the editor');
  await page.keyboard.press('Shift+Tab');
  expect(await editorValue() === p.code.join('\n'), 'Shift+Tab removes them again');
  const firstLen = p.code[0].length;
  await page.evaluate((n) => document.getElementById('code-editor').setSelectionRange(n, n), firstLen);
  await page.keyboard.press('Enter');
  const expectIndent = p.code[0].match(/^\s*/)[0] + (/[{:]\s*$/.test(p.code[0]) ? '    ' : '');
  expect((await editorValue()).split('\n')[1] === expectIndent, `Enter auto-indents (${JSON.stringify(expectIndent)})`);
  expect((await page.$$('#gutter span')).length === p.code.length + 1, 'gutter grows with a new line');
  await page.click('#reset-btn');
  expect(await editorValue() === p.code.join('\n'), 'Reset puts back the original code');
  await page.keyboard.press('Control+z');
  expect((await editorValue()).split('\n')[1] === expectIndent, 'Reset can be undone with Ctrl+Z');
  await page.click('#reset-btn');

  // Right fix plus an unrelated edit: told which line, no try used.
  const other = p.code.findIndex((l, i) => i + 1 !== p.line && l.trim());
  const edited = p.solution.split('\n');
  edited[other] += ' zz';
  await page.fill('#code-editor', edited.join('\n'));
  await page.click('#code-submit-btn');
  expect((await page.textContent('#feedback')).includes(`also changed line ${other + 1}`), 'extra edits are pointed out by line');
  expect(await app('brainAlarm.state.attempts') === 0, 'extra edits do not use a try');

  // Edits and hints survive the 15-minute return to the welcome screen.
  await page.fill('#code-editor', p.code.join('\n') + '\n');
  for (let i = 0; i < 12 && await screen() !== 'welcome'; i++) {
    await page.focus('#code-editor');
    await page.keyboard.press('End');
    await page.keyboard.type('x');
    await sleep(900);
  }
  expect(await screen() === 'welcome', 'typing in the editor without solving returns to welcome');
  const kept = await editorValue();
  await page.click('#solve-btn');
  expect(await editorValue() === kept && kept.includes('x'), 'code edits are kept after the welcome screen');
  expect((await page.$$('#hints li')).length === 3, 'hints are kept after the welcome screen');

  // Ctrl+Enter checks; a correct answer locks the editor.
  await page.fill('#code-editor', p.solution);
  await page.focus('#code-editor');
  await page.keyboard.press('Control+Enter');
  expect(await page.isVisible('#explain'), 'Ctrl+Enter checks the code');
  expect(await page.evaluate(() => document.getElementById('code-editor').readOnly), 'editor is read-only after solving');
  await shot('8-code-solved');
  await page.click('#next-btn');
  p = await current();
  expect((await page.$$('#hints li')).length === 0 && (await page.textContent('#hint-btn')).includes('Hint 1 of 3'),
    'next problem starts with no hints shown');

  // Three wrong tries reveal the fixed program.
  for (let i = 0; i < 3; i++) {
    await page.fill('#code-editor', p.code.join('\n') + ' qq' + i);
    await page.click('#code-submit-btn');
  }
  expect((await page.textContent('#explain-title')).includes('Out of tries'), 'code answer revealed after 3 wrong tries');
  expect(await editorValue() === p.solution, 'revealed answer shows the fixed program in the editor');

  // ---------------- code runs (Java + Python, every level) ----------------
  for (const type of ['java', 'python']) {
    for (const level of ['beginner', 'intermediate', 'expert', 'super']) {
      await startRun(type, level);
      if (type === 'java' && level === 'expert') await shot('9-java-expert');
      for (let i = 0; i < 3; i++) {
        await solveCurrent();
        if (i < 2) await page.click('#next-btn');
      }
      expect(await screen() === 'done', `${type}/${level}: 3 problems solved`);
    }
  }
  await shot('10-done');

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
