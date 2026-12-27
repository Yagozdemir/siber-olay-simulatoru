const test = require('node:test');
const assert = require('node:assert');
const { ACTIONS, LIMIT, createRun, current, decide, report } = require('../engine.js');
const scenarios = require('../scenarios.js');

const sample = {
  id: 's', title: 'S',
  alerts: [
    { title: 'a', answer: 'isolate', why: 'x' },
    { title: 'b', answer: 'ignore', why: 'y' },
  ],
};

test('doğru karar 100 + kalan saniye verir', () => {
  const run = decide(createRun(sample), 'isolate', 10);
  assert.strictEqual(run.score, 100 + LIMIT - 10);
  assert.strictEqual(current(run).title, 'b');
});

test('yanlış karar 50 puan düşürür', () => {
  assert.strictEqual(decide(createRun(sample), 'block', 1).score, -50);
});

test('süre dolunca karar kaçırılmış sayılır', () => {
  const run = decide(createRun(sample), 'isolate', LIMIT);
  assert.strictEqual(run.score, 0);
  assert.strictEqual(run.results[0].outcome, 'missed');
  assert.strictEqual(decide(createRun(sample), null, 5).results[0].outcome, 'missed');
});

test('rapor doğru, yanlış ve kaçanı sayar; bitince karar alınmaz', () => {
  let run = decide(createRun(sample), 'isolate', 0);
  run = decide(run, 'block', 0);
  assert.strictEqual(current(run), null);
  assert.strictEqual(decide(run, 'block', 0), run);
  const r = report(run);
  assert.deepStrictEqual([r.correct, r.wrong, r.missed, r.total], [1, 1, 0, 2]);
});

test('3 senaryo, her biri 5 tam uyarı ve en az bir zararsız', () => {
  assert.strictEqual(scenarios.length, 3);
  for (const s of scenarios) {
    assert.strictEqual(s.alerts.length, 5, s.id);
    assert.ok(s.alerts.some((a) => a.answer === 'ignore'), s.id);
    for (const a of s.alerts) {
      assert.ok(ACTIONS.includes(a.answer), a.title);
      assert.ok(a.title && a.source && a.why && a.logs.length, a.title);
    }
  }
});
