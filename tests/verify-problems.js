#!/usr/bin/env node
/*
 * Verifies the problem bank against real compilers:
 *   - the buggy snippet must FAIL (javac error / python non-zero exit)
 *   - the snippet with each accepted fix, and each alternative program, must SUCCEED
 *   - the answer checker accepts every fixed program and rejects the broken one
 *   - every problem has 3 hints, and the second one names the bug's line
 * Also sanity-checks the multiplication generator.
 *
 * Usage: node tests/verify-problems.js   (needs javac + python3 on PATH)
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const P = require('../js/problems.js');

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'alarm-verify-'));
let failures = 0;
let checks = 0;

function fail(msg) {
  failures++;
  console.error('  FAIL ' + msg);
}

function javaSource(problem, lines) {
  const imports = 'import java.util.*;\nimport java.io.*;\n';
  const body = lines.join('\n');
  if (problem.wrap === 'none') return imports + body;
  if (problem.wrap === 'class') {
    return imports + 'public class Main {\n' + body + '\npublic static void main(String[] a) {}\n}\n';
  }
  return imports + 'public class Main {\npublic static void main(String[] args) throws Exception {\n' + body + '\n}\n}\n';
}

function runJava(problem, lines) {
  const dir = fs.mkdtempSync(path.join(work, 'j'));
  fs.writeFileSync(path.join(dir, 'Main.java'), javaSource(problem, lines));
  const r = spawnSync('javac', ['-nowarn', '-Xlint:none', 'Main.java'], { cwd: dir, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stderr || '') + (r.stdout || '') };
}

function runPython(problem, lines) {
  const file = path.join(work, 'p' + Math.random().toString(36).slice(2) + '.py');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  const r = spawnSync('python3', ['-I', file], { encoding: 'utf8', timeout: 10000 });
  return { ok: r.status === 0, out: (r.stderr || '') + (r.stdout || '') };
}

for (const lang of ['java', 'python']) {
  for (const level of P.LEVELS) {
    const bank = P.BANKS[lang][level];
    if (bank.length < 3) fail(`${lang}/${level}: needs at least 3 problems, has ${bank.length}`);
    bank.forEach((_, i) => {
      const p = P.codeProblem(lang, level, i);
      const label = `${lang}/${level}#${i} (line ${p.line}: ${p.code[p.line - 1].trim()})`;
      const run = lang === 'java' ? runJava : runPython;

      checks++;
      const buggy = run(p, p.code);
      if (buggy.ok) fail(`${label}: buggy code unexpectedly works`);

      const programs = p.accept.map((fix) => ({ name: `fix "${fix.trim()}"`, lines: P.solutionLines(p, fix) }))
        .concat((p.alternatives || []).map((lines, k) => ({ name: `alternative #${k}`, lines })));
      for (const { name, lines } of programs) {
        checks++;
        const fixed = run(p, lines);
        if (!fixed.ok) fail(`${label}: ${name} does not work:\n${fixed.out.trim().split('\n').slice(0, 4).join('\n')}`);
        checks++;
        const r = P.check(p, lines.join('\n'));
        if (!r.ok) fail(`${label}: checker rejects ${name} (${r.reason})`);
      }

      checks++;
      if (!P.check(p, p.solution).ok) fail(`${label}: checker rejects the solution it displays`);
      checks++;
      const unchanged = P.check(p, p.code.join('\n'));
      if (unchanged.ok || unchanged.reason !== 'unchanged') fail(`${label}: broken program not reported as unchanged`);
      checks++;
      if (P.check(p, '').ok) fail(`${label}: checker accepts empty answer`);
      checks++;
      const strayLine = p.code.findIndex((l, k) => k + 1 !== p.line && l.trim());
      const stray = p.code.slice();
      stray[strayLine] += ' zz';
      const strayResult = P.check(p, stray.join('\n'));
      if (strayResult.reason !== 'wrong') fail(`${label}: editing only line ${strayLine + 1} gives "${strayResult.reason}", expected "wrong"`);
      if (!p.explain || !p.error) fail(`${label}: missing explain/error`);

      checks++;
      const hints = p.hints || [];
      if (hints.length !== 3 || hints.some((h) => !h || h.length < 10)) fail(`${label}: needs exactly 3 hints`);
      else if (!new RegExp(`\\bline ${p.line}\\b`, 'i').test(hints[1])) fail(`${label}: hint 2 doesn't name line ${p.line}: ${hints[1]}`);
      else if (new Set(hints).size !== 3) fail(`${label}: duplicate hints`);
      if (p.hint) fail(`${label}: old single "hint" field left over`);
    });
    console.log(`ok ${lang}/${level}: ${bank.length} problems`);
  }
}

// Checker tolerance and feedback on whole edited programs.
const code = (lang, level, i) => P.codeProblem(lang, level, i);
const withFix = (p, fix) => P.solutionLines(p, fix).join('\n');
const tolerance = [
  // [problem, edited program, expected reason]
  [code('java', 'intermediate', 0), 'for(int i=0;i<3;i++){\nSystem.out.println("Snooze "+i);}', 'ok'],        // reformatted
  [code('java', 'intermediate', 0), 'for (int i = 0; i < 3; i++)\n{\n    System.out.println("Snooze " + i);\n}', 'ok'],
  [code('java', 'expert', 1), 'public static void pause() {\n  try { Thread.sleep(1000); }\n  catch (InterruptedException e) {}\n}', 'ok'],
  [code('python', 'beginner', 0), 'name = “Sam”\nprint(“Good morning, ” + name)', 'ok'],                // smart quotes
  [code('python', 'beginner', 3), "city = 'Paris'\nprint(city)", 'ok'],
  [code('python', 'intermediate', 0), 'def square(n):\n  return n*n\nprint(square(4))', 'ok'],                         // 2-space indent
  [code('python', 'intermediate', 3), withFix(code('python', 'intermediate', 3), 'def alarm(hour, minute=0, label="Run"):'), 'ok'],
  [code('python', 'expert', 5), withFix(code('python', 'expert', 5), 'x = 5 if y > 3 else None'), 'ok'],
  [code('python', 'super', 3), withFix(code('python', 'super', 3), 'case [first, *others]:'), 'ok'],
  [code('python', 'expert', 6), code('python', 'expert', 6).solution.replace('        super()', 'super()'), 'indent'],
  [code('java', 'beginner', 0), 'String greeting = "Hi";\nSystem.out.println(greeting);', 'extra'],
  [code('java', 'beginner', 0), 'String greeting = "Hi";\nSystem.out.println(greeting)', 'wrong'],
  [code('java', 'beginner', 0), 'System.out.println(greeting);', 'wrong'],
  [code('python', 'beginner', 1), 'hour = 6\n\n\nif hour < 7\n    print("Too early!")\n', 'unchanged'],            // blank lines only
  [code('python', 'intermediate', 0), 'def square(n):\nreturn n * n\n\nprint(square(4)) qq', 'wrong'],          // indent not fixed + other edit
  [code('python', 'beginner', 1), 'hour = 6\nif hour < 7:\nprint("Too early!")', 'extra'],                        // fixed, but also broke line 3's indent
];
for (const [p, answer, expected] of tolerance) {
  checks++;
  const r = P.check(p, answer);
  if (r.reason !== expected) fail(`tolerance: ${p.id} expected ${expected}, got ${r.reason}:\n${answer}`);
}
checks++;
if (JSON.stringify(P.check(code('java', 'beginner', 0), 'String greeting = "Hi";\nSystem.out.println(greeting);').lines) !== '[1]') {
  fail('tolerance: "extra" should list line 1');
}
console.log('ok checker tolerance');

// Multiplication generator.
for (const level of P.LEVELS) {
  const [[a1, a2], [b1, b2]] = P.MULT_RANGES[level];
  for (let i = 0; i < 300; i++) {
    const m = P.makeMultiplication(level);
    checks++;
    if (m.a < a1 || m.a > a2 || m.b < b1 || m.b > b2) fail(`math ${level}: ${m.a}x${m.b} out of range`);
    if (m.answer !== m.a * m.b) fail(`math ${level}: wrong answer`);
    if (!P.check(m, String(m.answer)).ok) fail(`math ${level}: checker rejects ${m.answer}`);
    if (!P.check(m, m.answerText).ok) fail(`math ${level}: checker rejects ${m.answerText}`);
    if (P.check(m, String(m.answer + 1)).ok) fail(`math ${level}: checker accepts wrong answer`);
    // The explanation must end with the correct product.
    if (!m.explain.includes(m.answerText) && !m.explain.includes(String(m.answer))) {
      fail(`math ${level}: explanation lacks the answer: ${m.explain}`);
    }
  }
  console.log(`ok math/${level}: e.g. ${P.makeMultiplication(level).question}`);
}

// Deck: three problems in a row are distinct.
for (const type of ['math', 'java', 'python', 'mixed']) {
  for (const level of P.LEVELS) {
    const next = P.createDeck(type, level);
    const ids = [next().id, next().id, next().id];
    checks++;
    if (new Set(ids).size !== 3) fail(`deck ${type}/${level} repeated: ${ids}`);
  }
}
console.log('ok decks');

fs.rmSync(work, { recursive: true, force: true });
console.log(`\n${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
