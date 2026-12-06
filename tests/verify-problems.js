#!/usr/bin/env node
/*
 * Verifies the problem bank against real compilers:
 *   - the buggy snippet must FAIL (javac error / python non-zero exit)
 *   - the snippet with each accepted fix must SUCCEED
 *   - the answer checker accepts every fix and rejects the buggy line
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

function withLine(problem, replacement) {
  const lines = problem.code.slice();
  const original = lines[problem.line - 1];
  const indent = original.match(/^\s*/)[0];
  // Fixes for indentation bugs carry their own indent; others reuse the original one.
  lines[problem.line - 1] = problem.indent ? replacement : indent + replacement.trim();
  return lines;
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

      for (const fix of p.accept) {
        checks++;
        const fixed = run(p, withLine(p, fix));
        if (!fixed.ok) fail(`${label}: fix "${fix.trim()}" does not work:\n${fixed.out.trim().split('\n').slice(0, 4).join('\n')}`);
        checks++;
        if (!P.check(p, fix).ok) fail(`${label}: checker rejects accepted fix "${fix}"`);
      }

      checks++;
      if (!P.check(p, p.answerText).ok) fail(`${label}: checker rejects the answer it displays "${p.answerText}"`);
      checks++;
      if (P.check(p, p.code[p.line - 1]).ok) fail(`${label}: checker accepts the buggy line`);
      checks++;
      if (P.check(p, '').ok) fail(`${label}: checker accepts empty answer`);
      if (!p.explain || !p.hint || !p.error) fail(`${label}: missing explain/hint/error`);
    });
    console.log(`ok ${lang}/${level}: ${bank.length} problems`);
  }
}

// Checker tolerance: spacing, smart quotes, single quotes in Python.
const tolerance = [
  [P.codeProblem('java', 'intermediate', 0), 'for(int i=0;i<3;i++){', true],
  [P.codeProblem('python', 'beginner', 0), 'print(“Good morning, ” + name)', true],
  [P.codeProblem('python', 'beginner', 3), "city = 'Paris'", true],
  [P.codeProblem('python', 'intermediate', 0), 'return n * n', false], // needs indent
  [P.codeProblem('python', 'intermediate', 0), '  return n*n', true],
  [P.codeProblem('python', 'intermediate', 3), 'def alarm(hour, minute=0, label="Run"):', true],
  [P.codeProblem('python', 'expert', 5), 'x = 5 if y > 3 else None', true],
  [P.codeProblem('python', 'super', 3), 'case [first, *others]:', true],
  [P.codeProblem('java', 'beginner', 0), 'System.out.println(greeting);;x', false],
];
for (const [p, answer, expected] of tolerance) {
  checks++;
  if (P.check(p, answer).ok !== expected) fail(`tolerance: ${p.id} "${answer}" expected ${expected}`);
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
