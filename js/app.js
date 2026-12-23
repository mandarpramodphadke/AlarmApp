/*
 * Brain Alarm: alarm flow, timers and sound.
 *
 * Flow:
 *   setup ──(alarm time reached)──▶ welcome (ringing)
 *   welcome ──(Solve problem)──▶ solve (silent)
 *   solve: no typing for IDLE seconds          ──▶ alarm rings again on the problem screen;
 *                                                  typing silences it
 *   solve: no problem SOLVED for GRACE minutes ──▶ welcome (ringing) again, even if the user
 *                                                  kept typing; Solve problem silences it
 *   solve: 3 problems solved ──▶ done (alarm off, re-armed for tomorrow)
 *
 * For testing, timings can be shortened with URL parameters (seconds):
 *   index.html?idle=3&grace=20
 */
(function () {
  'use strict';

  const P = window.Problems;
  const params = new URLSearchParams(location.search);
  const num = (k, d) => (params.has(k) && Number(params.get(k)) > 0 ? Number(params.get(k)) : d);

  const CONFIG = {
    idleMs: num('idle', 15) * 1000,        // no typing for 15 s -> ring again
    graceMs: num('grace', 15 * 60) * 1000, // nothing solved for 15 min -> back to welcome
    toSolve: 3,
    maxAttempts: 3,                        // wrong attempts before the answer is revealed
  };
  const STORE_KEY = 'brain-alarm-v1';

  // Inside the Android app, window.AndroidAlarm is the native bridge (system alarm scheduling,
  // alarm-volume ringtone, vibration). In a plain browser it is undefined and Web Audio is used.
  const Native = window.AndroidAlarm || null;

  const $ = (id) => document.getElementById(id);

  // ------------------------------------------------------------- state
  const state = {
    screen: 'setup',
    armed: false,
    alarmTime: '07:00',
    nextFire: 0,
    type: 'math',
    level: 'beginner',
    // session
    deck: null,
    current: null,
    attempts: 0,
    hintsShown: 0,
    solved: [],
    revealed: [],
    awaitingNext: false,
    lastActivity: 0,
    lastProgress: 0,
    welcomeReason: 'alarm',
  };

  // ------------------------------------------------------------- sound
  const Siren = {
    ctx: null,
    timer: null,
    volume: 0,
    reason: null,

    get ringing() { return this.timer !== null; },
    native: false,

    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },

    needsUnlock() {
      if (Native) return false;
      return !this.ctx || this.ctx.state !== 'running';
    },

    beep(at, freq, gain) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
      g.gain.setValueAtTime(gain, at + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
      osc.connect(g).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.16);
    },

    pattern() {
      if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300]);
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime + 0.02;
      // Gets louder the longer it rings.
      this.volume = Math.min(0.35, this.volume + 0.02);
      for (let i = 0; i < 4; i++) this.beep(t + i * 0.2, i % 2 ? 1175 : 880, this.volume);
    },

    start(reason) {
      this.reason = reason;
      if (this.ringing) return;
      document.title = '⏰ Wake up! · Brain Alarm';
      if (Native) {
        Native.startRing(reason);
        this.timer = 'native';
        return;
      }
      this.volume = 0.08;
      this.pattern();
      this.timer = setInterval(() => this.pattern(), 1200);
    },

    // The native side started ringing on its own (e.g. the user left the app mid-session).
    adoptNative(reason) {
      this.reason = reason;
      this.timer = 'native';
    },

    stop() {
      if (Native) Native.stopRing();
      else if (this.timer !== null) clearInterval(this.timer);
      this.timer = null;
      this.reason = null;
      if (navigator.vibrate) navigator.vibrate(0);
      document.title = 'Brain Alarm';
    },
  };

  // --------------------------------------------------------- wake lock
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (_) { /* not supported or denied: the alarm still works while the tab is open */ }
  }

  // ----------------------------------------------------------- helpers
  const pad = (n) => String(n).padStart(2, '0');
  const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function nextOccurrence(timeStr, from) {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date(from);
    d.setHours(h, m, 0, 0);
    if (d.getTime() <= from) d.setDate(d.getDate() + 1);
    return d.getTime();
  }

  function fmtDuration(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}:${pad(s % 60)}`;
  }

  function untilText(ms) {
    const mins = Math.round(ms / 60000);
    if (mins < 1) return '(in less than a minute)';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `(in ${h ? h + ' h ' : ''}${m} min)`;
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Rise and shine!';
    if (h < 12) return 'Good morning!';
    if (h < 18) return 'Good afternoon!';
    return 'Good evening!';
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v; else if (k === 'text') node.textContent = v; else node.setAttribute(k, v);
    }
    (children || []).forEach((c) => node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return node;
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        armed: state.armed, alarmTime: state.alarmTime, type: state.type, level: state.level,
      }));
    } catch (_) { /* private mode */ }
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (s) Object.assign(state, {
        armed: !!s.armed, alarmTime: s.alarmTime || state.alarmTime,
        type: s.type || state.type, level: s.level || state.level,
      });
    } catch (_) { /* ignore */ }
  }

  // ----------------------------------------------------------- screens
  function show(screen) {
    state.screen = screen;
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + screen));
    window.scrollTo(0, 0);
  }

  const LEVEL_NOTES = {
    math: {
      beginner: 'Single digits, e.g. 7 × 8',
      intermediate: 'Two digits × one digit, e.g. 47 × 6',
      expert: 'Two digits × two digits, e.g. 47 × 36',
      super: 'Three digits × three digits, e.g. 347 × 286',
    },
    code: {
      beginner: 'Missing semicolons, colons, quotes. A hint is shown.',
      intermediate: 'Operators, loops, generics, f-strings',
      expert: 'Checked exceptions, lambdas, comprehensions, walrus',
      super: 'Type erasure, records, pattern matching, async, dataclasses',
    },
  };

  function renderSetup() {
    $('alarm-time').value = state.alarmTime;
    document.querySelector(`input[name="type"][value="${state.type}"]`).checked = true;
    document.querySelector(`input[name="level"][value="${state.level}"]`).checked = true;
    const notes = state.type === 'math' ? LEVEL_NOTES.math : LEVEL_NOTES.code;
    $('level-note').textContent = state.type === 'mixed'
      ? `${LEVEL_NOTES.math[state.level]} · ${LEVEL_NOTES.code[state.level]}`
      : notes[state.level];
    $('armed-card').classList.toggle('hidden', !state.armed);
    $('arm-btn').textContent = state.armed ? 'Update alarm' : 'Set alarm';
    if (state.armed) {
      $('armed-time').textContent = state.alarmTime;
      $('armed-in').textContent = untilText(state.nextFire - Date.now());
    }
    $('sound-unlock').classList.toggle('hidden', !(state.armed && Siren.needsUnlock()));
  }

  function readSetupForm() {
    state.alarmTime = $('alarm-time').value || state.alarmTime;
    state.type = document.querySelector('input[name="type"]:checked').value;
    state.level = document.querySelector('input[name="level"]:checked').value;
  }

  // ---------------------------------------------------- alarm lifecycle
  function arm() {
    readSetupForm();
    Siren.unlock();
    state.armed = true;
    state.nextFire = nextOccurrence(state.alarmTime, Date.now());
    save();
    if (Native) Native.schedule(state.alarmTime);
    else keepAwake(true);
    renderSetup();
  }

  function disarm() {
    state.armed = false;
    save();
    if (Native) Native.cancel();
    keepAwake(false);
    renderSetup();
  }

  function fire() {
    state.deck = P.createDeck(state.type, state.level);
    state.current = null;
    state.solved = [];
    state.revealed = [];
    state.awaitingNext = false;
    if (Native) Native.setSessionActive(true);
    else keepAwake(true);
    goWelcome('alarm');
  }

  function goWelcome(reason) {
    state.welcomeReason = reason;
    $('welcome-title').textContent = greeting();
    $('welcome-msg').textContent = reason === 'timeout'
      ? `You haven't solved a problem in ${Math.round(CONFIG.graceMs / 60000) || '<1'} minutes, so the alarm is back. Solve problems, don't just type!`
      : `Time to wake up. Solve ${CONFIG.toSolve} problems to turn off the alarm.`;
    $('welcome-progress').textContent = state.solved.length
      ? `Solved so far: ${state.solved.length} of ${CONFIG.toSolve}`
      : '';
    $('idle-banner').classList.add('hidden');
    Siren.stop();
    Siren.start(reason);
    show('welcome');
    $('solve-btn').focus();
  }

  function startSolving() {
    Siren.stop();
    const now = Date.now();
    state.lastActivity = now;
    state.lastProgress = now; // the 15-minute window starts (again) now
    show('solve');
    if (!state.current || state.awaitingNext) nextProblem();
    else if (state.current.kind === 'code') Editor.refresh(); // keep their edits and hints
    else renderProblem();
    focusAnswer();
  }

  function finish() {
    Siren.stop();
    if (Native) Native.setSessionActive(false);
    $('idle-banner').classList.add('hidden');
    if (state.armed) state.nextFire = nextOccurrence(state.alarmTime, Date.now() + 60000);
    renderSummary();
    show('done');
  }

  // ------------------------------------------------------------ problems
  function nextProblem() {
    state.current = state.deck();
    state.attempts = 0;
    state.awaitingNext = false;
    renderProblem();
  }

  function renderDots() {
    const dots = $('dots');
    dots.textContent = '';
    for (let i = 0; i < CONFIG.toSolve; i++) {
      const done = i < state.solved.length;
      const cls = 'dot' + (done ? ' done' : i === state.solved.length ? ' current' : '');
      dots.appendChild(el('span', { class: cls, text: done ? '✓' : String(i + 1) }));
    }
    dots.setAttribute('aria-label', `Solved ${state.solved.length} of ${CONFIG.toSolve}`);
  }

  function renderCode(p) {
    const pre = el('pre', { class: 'code', 'aria-label': `${p.lang} code` });
    p.code.forEach((line, i) => {
      pre.appendChild(el('span', { class: 'ln' + (i + 1 === p.line ? ' bug' : '') }, [
        el('span', { class: 'num', text: String(i + 1) }),
        line,
      ]));
    });
    return pre;
  }

  function renderProblem() {
    const p = state.current;
    const isCode = p.kind === 'code';
    const n = state.solved.length + 1;
    renderDots();
    $('p-kind').textContent = isCode ? (p.lang === 'java' ? 'Java' : 'Python') : 'Multiplication';
    $('p-level').textContent = P.LEVEL_NAMES[p.level];
    $('solve-title').textContent = isCode
      ? `Problem ${n}: fix the ${p.lang === 'java' ? 'Java' : 'Python'} code`
      : `Problem ${n}: what is…`;

    const body = $('p-body');
    body.textContent = '';
    body.appendChild(isCode
      ? el('p', { class: 'compiler', text: p.error })
      : el('div', { class: 'math-q', text: `${p.question} = ?` }));

    $('math-answer').classList.toggle('hidden', isCode);
    $('code-answer').classList.toggle('hidden', !isCode);
    $('answer').value = '';
    ['answer', 'submit-btn', 'code-submit-btn', 'reset-btn'].forEach((id) => { $(id).disabled = false; });
    state.hintsShown = 0;
    if (isCode) {
      Editor.set(p.code.join('\n'), false);
      renderHints();
    }

    $('feedback').textContent = '';
    $('feedback').className = 'feedback';
    // Multiplication keeps its single tip, shown after a wrong answer.
    $('hint').textContent = isCode ? '' : '💡 ' + p.hint;
    $('hint').classList.add('hidden');
    $('answer-form').classList.remove('hidden');
    $('explain').classList.add('hidden');
  }

  // Code problems: 3 hints, revealed one at a time (what kind of error, where, what to change).
  function renderHints() {
    const p = state.current;
    const list = $('hints');
    list.textContent = '';
    p.hints.slice(0, state.hintsShown).forEach((h) => list.appendChild(el('li', { text: h })));
    const left = p.hints.length - state.hintsShown;
    const btn = $('hint-btn');
    btn.disabled = left === 0 || state.awaitingNext;
    btn.textContent = left === 0 ? '💡 No more hints' : `💡 Hint ${state.hintsShown + 1} of ${p.hints.length}`;
  }

  function showHint() {
    const p = state.current;
    if (!p || p.kind !== 'code' || state.awaitingNext || state.hintsShown >= p.hints.length) return;
    state.hintsShown++;
    renderHints();
  }

  function resetCode() {
    const p = state.current;
    if (!p || p.kind !== 'code' || state.awaitingNext) return;
    Editor.replaceAll(p.code.join('\n')); // undoable with Ctrl+Z
    $('feedback').textContent = '';
    $('feedback').className = 'feedback';
  }

  function focusAnswer() {
    if (state.awaitingNext) { $('next-btn').focus(); return; }
    if (state.current.kind === 'code') Editor.focus();
    else $('answer').focus();
  }

  function wrongMessage(r, p) {
    const code = p.kind === 'code';
    switch (r.reason) {
      case 'empty': return code ? 'The editor is empty. Tap ↺ Reset to get the code back.' : 'Type an answer first.';
      case 'nan': return 'Numbers only, please.';
      case 'unchanged': return "That's still the broken code. Change something!";
      case 'extra': return `You fixed the right line, but you also changed line${r.lines.length > 1 ? 's' : ''} ` +
        `${r.lines.join(', ')}. Only one line needs to change. ↺ Reset starts over.`;
      case 'indent': return 'Close! Check the indentation of the line you fixed.';
      default: return code ? 'Not quite. The error is still there.' : 'Not quite. Try again.';
    }
  }

  // These don't use up one of the tries.
  const FREE_REASONS = ['empty', 'nan', 'unchanged', 'extra'];

  function submitAnswer() {
    if (state.awaitingNext) return;
    const p = state.current;
    const answer = p.kind === 'code' ? Editor.value : $('answer').value;
    const result = P.check(p, answer);
    const fb = $('feedback');

    if (result.ok) {
      state.solved.push({ problem: p, answer, hintsUsed: state.hintsShown });
      state.lastProgress = Date.now();
      if (state.solved.length >= CONFIG.toSolve) { finish(); return; }
      showExplanation(true);
      return;
    }

    fb.className = 'feedback bad';
    if (FREE_REASONS.includes(result.reason)) {
      fb.textContent = wrongMessage(result, p);
      focusAnswer();
      return;
    }

    state.attempts++;
    const left = CONFIG.maxAttempts - state.attempts;
    if (left <= 0) {
      state.revealed.push(p);
      showExplanation(false);
      return;
    }
    const stuck = p.kind === 'code' && state.hintsShown < p.hints.length ? ' Stuck? Try 💡 Hint.' : '';
    fb.textContent = `${wrongMessage(result, p)} (${left} ${left === 1 ? 'try' : 'tries'} left before you get a new problem)${stuck}`;
    if (p.kind === 'math') $('hint').classList.remove('hidden');
    focusAnswer();
  }

  function showExplanation(correct) {
    const p = state.current;
    state.awaitingNext = true;
    renderDots();
    ['answer', 'submit-btn', 'code-submit-btn', 'reset-btn'].forEach((id) => { $(id).disabled = true; });
    $('hint').classList.add('hidden');
    $('feedback').textContent = '';
    if (p.kind === 'code') {
      // Keep the user's working code on screen, or show the fixed program if they ran out of tries.
      Editor.set(correct ? Editor.value : p.solution, true);
      renderHints();
    }
    $('explain-title').textContent = correct ? '✅ Correct!' : '❌ Out of tries. Here is the answer.';
    $('explain-answer').textContent = p.kind === 'math'
      ? `${p.question} = ${p.answerText}`
      : `Line ${p.line}: ${p.answerText}`;
    $('explain-text').textContent = p.explain;
    $('next-btn').textContent = correct
      ? `Next problem (${state.solved.length} of ${CONFIG.toSolve} solved)`
      : "Try a new problem (this one doesn't count)";
    $('explain').classList.remove('hidden');
    $('next-btn').focus();
  }

  function renderSummary() {
    const box = $('summary');
    box.textContent = '';
    $('done-sub').textContent = state.armed
      ? `Alarm switched off. It is set again for ${state.alarmTime} tomorrow.`
      : 'Alarm switched off.';
    state.solved.forEach(({ problem: p, hintsUsed }, i) => {
      const used = hintsUsed ? ` · ${hintsUsed} hint${hintsUsed > 1 ? 's' : ''} used` : '';
      const head = p.kind === 'math'
        ? `${i + 1}. ${p.question} = ${p.answerText}`
        : `${i + 1}. ${p.lang === 'java' ? 'Java' : 'Python'}, line ${p.line}${used}`;
      const children = [el('h3', { text: head })];
      if (p.kind === 'code') {
        children.push(renderCode(p));
        children.push(el('p', { class: 'answer-line', text: 'Fix: ' + p.answerText }));
      }
      children.push(el('p', { text: p.explain }));
      box.appendChild(el('article', { class: 'card summary-item' }, children));
    });
  }

  // ------------------------------------------------------- code editor
  // A plain <textarea> with a line-number gutter: Tab / Shift+Tab indent, Enter keeps the
  // indentation (one level deeper after "{" or ":"), Ctrl/Cmd+Enter checks, Esc then Tab
  // moves focus out. No dependencies, so it works offline inside the Android app.
  const Editor = {
    ta: null,
    gutter: null,
    escaped: false,

    init() {
      this.ta = $('code-editor');
      this.gutter = $('gutter');
      this.ta.addEventListener('input', () => this.refresh());
      ['keyup', 'click', 'focus', 'blur', 'select'].forEach((ev) => this.ta.addEventListener(ev, () => this.markActive()));
      this.ta.addEventListener('keydown', (e) => this.onKey(e));
    },

    get value() { return this.ta.value; },

    set(text, readOnly) {
      this.ta.value = text;
      this.ta.readOnly = !!readOnly;
      $('editor').classList.toggle('readonly', !!readOnly);
      this.ta.setSelectionRange(0, 0);
      this.ta.scrollLeft = 0;
      this.refresh();
    },

    focus() {
      this.ta.focus();
      this.markActive();
    },

    refresh() {
      const count = this.ta.value.split('\n').length;
      if (this.gutter.childElementCount !== count) {
        this.gutter.textContent = '';
        for (let i = 1; i <= count; i++) this.gutter.appendChild(el('span', { text: String(i) }));
      }
      // Grow to fit every line, leaving room for a horizontal scrollbar on long lines.
      this.ta.style.height = 'auto';
      this.ta.style.height = (this.ta.scrollHeight + this.ta.offsetHeight - this.ta.clientHeight) + 'px';
      this.markActive();
    },

    markActive() {
      const focused = document.activeElement === this.ta;
      const line = this.ta.value.slice(0, this.ta.selectionStart).split('\n').length;
      Array.from(this.gutter.children).forEach((span, i) => span.classList.toggle('active', focused && i + 1 === line));
    },

    insert(text) {
      const ta = this.ta;
      ta.focus();
      // execCommand keeps the undo history (Ctrl+Z); fall back where it isn't supported.
      let done = false;
      try { done = document.execCommand('insertText', false, text); } catch (_) { done = false; }
      if (!done) {
        ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
    },

    replaceAll(text) {
      this.ta.focus();
      this.ta.setSelectionRange(0, this.ta.value.length);
      this.insert(text);
      this.ta.setSelectionRange(0, 0);
      this.ta.scrollLeft = 0;
      this.markActive();
    },

    // Indent (dir = 1) or dedent (dir = -1) every line touched by the selection.
    indentLines(dir) {
      const ta = this.ta;
      const v = ta.value;
      const selStart = ta.selectionStart;
      const selEnd = ta.selectionEnd;
      const start = selStart === 0 ? 0 : v.lastIndexOf('\n', selStart - 1) + 1;
      const endFrom = selEnd > selStart && v[selEnd - 1] === '\n' ? selEnd - 1 : selEnd;
      let end = v.indexOf('\n', endFrom);
      if (end === -1) end = v.length;
      const old = v.slice(start, end);
      const block = old.split('\n')
        .map((l) => (dir > 0 ? '    ' + l : l.replace(/^( {1,4}|\t)/, '')))
        .join('\n');
      if (block === old) return;
      ta.setSelectionRange(start, end);
      this.insert(block);
      if (selStart === selEnd) {
        const caret = Math.max(start, selStart + (block.length - old.length));
        ta.setSelectionRange(caret, caret);
      } else {
        ta.setSelectionRange(start, start + block.length);
      }
      this.markActive();
    },

    onKey(e) {
      const ta = this.ta;
      if (ta.readOnly) return;
      if (e.key === 'Escape') { this.escaped = true; return; }
      const escaped = this.escaped;
      this.escaped = false;

      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submitAnswer();
        return;
      }
      if (e.key === 'Tab' && !escaped && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const multiLine = ta.value.slice(ta.selectionStart, ta.selectionEnd).includes('\n');
        if (e.shiftKey || multiLine) this.indentLines(e.shiftKey ? -1 : 1);
        else this.insert('    ');
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing) {
        e.preventDefault();
        const before = ta.value.slice(0, ta.selectionStart);
        const current = before.slice(before.lastIndexOf('\n') + 1);
        let indent = current.match(/^[ \t]*/)[0];
        if (/[{:]\s*$/.test(current)) indent += '    ';
        this.insert('\n' + indent);
      }
    },
  };

  // -------------------------------------------------------- activity
  // Any typing (or tapping, for phone keyboards) on the problem screen
  // resets the 15-second timer and silences an idle re-ring.
  function onActivity() {
    if (state.screen !== 'solve') return;
    state.lastActivity = Date.now();
    if (Siren.ringing && Siren.reason === 'idle') {
      Siren.stop();
      $('idle-banner').classList.add('hidden');
    }
  }

  // -------------------------------------------------------------- tick
  function setBar(id, fraction) {
    const f = Math.max(0, Math.min(1, fraction));
    const node = $(id);
    node.style.width = (f * 100).toFixed(1) + '%';
    node.classList.toggle('low', f < 0.25);
  }

  function tick() {
    const now = Date.now();
    const clock = hhmm(new Date(now));
    $('setup-clock').textContent = clock;
    $('welcome-clock').textContent = clock;

    if (state.screen === 'setup') {
      if (state.armed && !Native && now >= state.nextFire) {
        state.nextFire = nextOccurrence(state.alarmTime, now + 60000);
        fire();
        return;
      }
      if (state.armed) $('armed-in').textContent = untilText(state.nextFire - now);
      $('sound-unlock').classList.toggle('hidden', !(state.armed && Siren.needsUnlock()));
    }

    if (state.screen === 'done' && state.armed && !Native && now >= state.nextFire) {
      state.nextFire = nextOccurrence(state.alarmTime, now + 60000);
      fire();
      return;
    }

    if (state.screen === 'solve') {
      const idleLeft = CONFIG.idleMs - (now - state.lastActivity);
      const graceLeft = CONFIG.graceMs - (now - state.lastProgress);

      if (graceLeft <= 0) { goWelcome('timeout'); return; }

      if (idleLeft <= 0 && !Siren.ringing) {
        Siren.start('idle');
        $('idle-banner').classList.remove('hidden');
      }

      $('idle-left').textContent = Siren.reason === 'idle' ? 'RINGING' : fmtDuration(idleLeft);
      $('grace-left').textContent = fmtDuration(graceLeft);
      setBar('idle-fill', idleLeft / CONFIG.idleMs);
      setBar('grace-fill', graceLeft / CONFIG.graceMs);
    }
  }

  // ------------------------------------------------------------ wiring
  function init() {
    load();
    $('idle-secs').textContent = String(Math.round(CONFIG.idleMs / 1000));
    if (state.armed) state.nextFire = nextOccurrence(state.alarmTime, Date.now());
    if (state.armed && Native) Native.schedule(state.alarmTime); // keep native schedule in sync
    if (Native) {
      $('armed-note').textContent =
        'It rings even if the app is closed or the phone is locked or restarted. Keep the alarm volume up.';
    }
    renderSetup();

    $('setup-form').addEventListener('submit', (e) => { e.preventDefault(); arm(); });
    $('setup-form').addEventListener('change', () => { readSetupForm(); save(); renderSetup(); });
    $('test-btn').addEventListener('click', () => { readSetupForm(); save(); Siren.unlock(); fire(); });
    $('disarm-btn').addEventListener('click', disarm);
    $('solve-btn').addEventListener('click', startSolving);
    $('answer-form').addEventListener('submit', (e) => { e.preventDefault(); submitAnswer(); });
    Editor.init();
    $('hint-btn').addEventListener('click', showHint);
    $('reset-btn').addEventListener('click', resetCode);
    $('next-btn').addEventListener('click', () => { nextProblem(); focusAnswer(); });
    $('home-btn').addEventListener('click', () => { show('setup'); renderSetup(); });

    // Browsers only allow sound after a user gesture; any tap unlocks it.
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
      document.addEventListener(ev, () => Siren.unlock(), { capture: true, passive: true }));

    ['keydown', 'input', 'pointerdown'].forEach((ev) =>
      document.addEventListener(ev, onActivity, { capture: true, passive: true }));

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (state.armed || state.screen !== 'setup')) keepAwake(true);
    });

    if (state.armed) keepAwake(true);
    setInterval(tick, 250);
    tick();
  }

  // Exposed for automated tests and debugging.
  window.brainAlarm = {
    state, CONFIG,
    get ringing() { return Siren.ringing; },
    get ringReason() { return Siren.reason; },
    fire,
    // Called by the Android app on load/resume with the native alarm state.
    syncNative(sessionActive, nativeRinging) {
      if (sessionActive && (state.screen === 'setup' || state.screen === 'done')) {
        fire(); // alarm went off (app was closed, or open on another screen)
        return;
      }
      if (nativeRinging && !Siren.ringing && state.screen === 'solve') {
        Siren.adoptNative('idle'); // typing silences it, like the 15-second re-ring
        $('idle-banner').classList.remove('hidden');
      } else if (nativeRinging && !Siren.ringing && state.screen === 'welcome') {
        Siren.adoptNative('alarm');
      }
    },
  };

  init();
})();
