#!/usr/bin/env node
/*
 * Tests the web app's side of the Android bridge in Chromium, using a fake
 * window.AndroidAlarm that records calls (the real one is MainActivity.Bridge).
 *
 * Usage: node tests/e2e-android-bridge.js
 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');

const url = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?idle=2&grace=8';
let failures = 0;
function expect(cond, msg) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!cond) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.calls = [];
    const rec = (name) => (...args) => window.calls.push([name, ...args]);
    window.AndroidAlarm = {
      schedule: rec('schedule'), cancel: rec('cancel'), setSessionActive: rec('setSessionActive'),
      startRing: rec('startRing'), stopRing: rec('stopRing'),
    };
  });
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const calls = () => page.evaluate(() => window.calls.splice(0));
  const has = (list, name, arg) => list.some((c) => c[0] === name && (arg === undefined || c[1] === arg));

  // Arming goes to the native scheduler, not to a page timer.
  await page.fill('#alarm-time', '06:45');
  await page.click('#arm-btn');
  let c = await calls();
  expect(has(c, 'schedule', '06:45'), 'Set alarm calls native schedule("06:45")');
  expect(!(await page.isVisible('#sound-unlock')), 'no "tap to enable sound" note inside the app');
  const note = await page.textContent('#armed-note');
  expect(!/tab/i.test(note) && /closed|locked/.test(note), 'armed note talks about the app, not a browser tab');

  // The page must not fire by itself in the app (AlarmManager does).
  await page.evaluate(() => { brainAlarm.state.nextFire = Date.now() - 1000; });
  await sleep(600);
  expect(await page.evaluate(() => brainAlarm.state.screen) === 'setup', 'page timer does not fire the alarm in the app');

  // Native says: alarm fired (session active + ringing).
  await page.evaluate(() => brainAlarm.syncNative(true, true));
  c = await calls();
  expect(await page.evaluate(() => brainAlarm.state.screen) === 'welcome', 'syncNative(session) shows the welcome screen');
  expect(has(c, 'setSessionActive', true), 'session started natively');
  expect(has(c, 'startRing', 'alarm'), 'native ring started for the alarm');

  await page.click('#solve-btn');
  c = await calls();
  expect(has(c, 'stopRing'), 'Solve problem stops the native ring');

  await sleep(2600);
  c = await calls();
  expect(has(c, 'startRing', 'idle'), 'idle timeout rings natively');
  await page.type('#answer', '1');
  c = await calls();
  expect(has(c, 'stopRing'), 'typing silences the native ring');

  // User left the app: native rang on its own; on return the page adopts it, typing silences it.
  await page.evaluate(() => brainAlarm.syncNative(true, true));
  expect(await page.isVisible('#idle-banner'), 'returning to a ringing app shows the banner');
  expect(await page.evaluate(() => brainAlarm.state.screen) === 'solve', 'progress is kept on return');
  await calls();
  await page.type('#answer', '2');
  c = await calls();
  expect(has(c, 'stopRing'), 'typing silences a ring started by leaving the app');

  // Finish: session ends natively.
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      document.getElementById('answer').value = brainAlarm.state.current.answerText;
    });
    await page.click('#submit-btn');
    if (i < 2) await page.click('#next-btn');
  }
  c = await calls();
  expect(await page.evaluate(() => brainAlarm.state.screen) === 'done', 'done after 3 problems');
  expect(has(c, 'setSessionActive', false), 'session ended natively when done');

  await page.click('#home-btn');
  await page.click('#disarm-btn');
  c = await calls();
  expect(has(c, 'cancel'), 'Turn alarm off cancels the native alarm');

  expect(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
  await browser.close();
  console.log(`\n${failures} failures`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
