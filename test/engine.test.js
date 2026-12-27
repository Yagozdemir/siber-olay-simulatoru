const test = require('node:test');
const assert = require('node:assert');
const { ACTIONS, LEVELS, createRun, current, decide, report, feedback } = require('../engine.js');
const scenarios = require('../scenarios.js');

const sample = {
  id: 's', title: 'S',
  alerts: [
    { title: 'a', answer: 'isolate', level: 1 },
    { title: 'b', answer: 'ignore', level: 1 },
    { title: 'c', answer: 'block', level: 2 },
    { title: 'd', answer: 'block', level: 3 },
  ],
};
const titles = (run) => run.alerts.map((a) => a.title).join('');

test('seviye yükseldikçe süre kısalır, uyarı artar', () => {
  assert.ok(LEVELS.easy.limit > LEVELS.medium.limit && LEVELS.medium.limit > LEVELS.hard.limit);
  assert.strictEqual(titles(createRun(sample, 'easy')), 'ab');
  assert.strictEqual(titles(createRun(sample, 'medium')), 'abc');
  assert.strictEqual(titles(createRun(sample, 'hard')), 'abcd');
});

test('doğru karar: (100 + kalan saniye) x seviye çarpanı', () => {
  assert.strictEqual(decide(createRun(sample, 'easy'), 'isolate', 10).score, 100 + LEVELS.easy.limit - 10);
  assert.strictEqual(decide(createRun(sample, 'hard'), 'isolate', 0).score, (100 + LEVELS.hard.limit) * LEVELS.hard.multiplier);
});

test('yanlış ve kaçan karar yayılmayı artırır', () => {
  const wrong = decide(createRun(sample, 'easy'), 'block', 1);
  assert.deepStrictEqual([wrong.score, wrong.damage], [-50, 20]);
  const missed = decide(createRun(sample, 'medium'), 'isolate', LEVELS.medium.limit);
  assert.deepStrictEqual([missed.results[0].outcome, missed.damage], ['missed', 25]);
});

test('zararsız uyarıda gereksiz müdahale az, beklemek hiç hasar vermez', () => {
  const run = decide(createRun(sample, 'easy'), 'isolate', 0);
  assert.strictEqual(decide(run, 'block', 0).damage, 10);
  assert.strictEqual(decide(run, null, 0).damage, 0);
});

test('yayılma 100 olunca vardiya biter', () => {
  const threats = { alerts: Array.from({ length: 6 }, () => ({ answer: 'block', level: 1 })) };
  let run = createRun(threats, 'easy');
  for (let i = 0; i < 4; i++) run = decide(run, null, 0);
  assert.strictEqual(current(run), null);
  assert.strictEqual(decide(run, 'block', 0), run);
  const r = report(run);
  assert.deepStrictEqual([r.lost, r.damage, r.missed, r.unseen], [true, 100, 4, 2]);
});

test('3 senaryo; kolay 5, orta 7, zor 9 uyarı ve alanlar tam', () => {
  assert.strictEqual(scenarios.length, 3);
  for (const s of scenarios) {
    for (const [level, count] of [['easy', 5], ['medium', 7], ['hard', 9]]) {
      const { alerts } = createRun(s, level);
      assert.strictEqual(alerts.length, count, `${s.id} ${level}`);
      assert.ok(alerts.some((a) => a.answer === 'ignore'), s.id);
    }
    for (const a of s.alerts) {
      assert.ok(ACTIONS.includes(a.answer), a.title);
      assert.ok(a.title && a.source && a.why && a.context && a.logs.length, a.title);
      assert.ok(scenarios.nodes[a.node], a.title);
    }
  }
});

test('karar sonrası geri bildirim sonucu, doğrusunu ve nedeni söyler', () => {
  const alert = { answer: 'block', why: 'Kaynak kesilir.' };
  assert.strictEqual(feedback({ alert, outcome: 'correct' }), 'Doğru. Kaynak kesilir.');
  assert.strictEqual(feedback({ alert, outcome: 'wrong' }), 'Yanlış, doğrusu: Engelle. Kaynak kesilir.');
  assert.strictEqual(feedback({ alert, outcome: 'missed' }), 'Süre doldu, doğrusu: Engelle. Kaynak kesilir.');
});

const chained = {
  alerts: [
    { title: 'a', answer: 'block', level: 1, node: 'web' },
    { title: 'b', answer: 'ignore', level: 1, node: 'web' },
    { title: 'c', answer: 'block', level: 1, node: 'web' },
  ],
  follows: { web: { title: 'z', answer: 'isolate', level: 1, node: 'web', chain: true } },
};

test('kaçan tehdit bir uyarı sonra zincirleme olay doğurur', () => {
  const run = decide(createRun(chained), 'ignore', 0);
  assert.strictEqual(titles(run), 'abzc');
  assert.strictEqual(run.results[0].spawned, true);
});

test('doğru karar ve zararsız uyarıdaki yanlış zincir başlatmaz', () => {
  let run = decide(createRun(chained), 'block', 0);
  run = decide(run, 'block', 0);
  assert.strictEqual(titles(run), 'abc');
});

test('her yer bir kez zincirlenir; zincir yeni zincir doğurmaz; son uyarıdan sonra eklenir', () => {
  let run = createRun(chained);
  for (let i = 0; i < 4; i++) run = decide(run, 'ignore', 0);
  assert.strictEqual(titles(run), 'abzc');
  let last = decide(decide(createRun(chained), 'block', 0), 'ignore', 0);
  last = decide(last, null, 0);
  assert.strictEqual(titles(last), 'abcz');
});

test('senaryolarda her tehdit yerinin devam olayı var', () => {
  for (const s of scenarios) {
    for (const a of s.alerts.filter((x) => x.answer !== 'ignore')) {
      const f = s.follows[a.node];
      assert.ok(f && f.chain && f.answer !== 'ignore', `${s.id} ${a.node}`);
      assert.ok(f.title && f.source && f.why && f.context && f.logs.length && scenarios.nodes[f.node], f.title);
    }
  }
});

// İnceleme, içerik eksiksizliği, MITRE, rapor çıktısı
const E2 = require('../engine.js');
const S2 = require('../scenarios.js');
const { localize } = require('../extras.js');
const { exportHtml } = require('../report.js');
const assert2 = require('node:assert');
const test2 = require('node:test');
const everyAlert = (s) => [...s.alerts, ...Object.values(s.follows)];

test2('inceleme süre yer, aynı araç iki kez yazılmaz', () => {
  let run = E2.createRun(localize(S2, 'tr')[0], 'hard');
  run = E2.investigate(E2.investigate(run, 'intel'), 'intel');
  assert2.deepStrictEqual(run.used, ['intel']);
  const done = E2.decide(run, run.alerts[0].answer, 2);
  assert2.strictEqual(done.results[0].points, Math.round((100 + 18 - 2 - E2.TOOL_COST) * 2));
  assert2.deepStrictEqual(done.results[0].used, ['intel']);
  assert2.deepStrictEqual(done.used, []);
});

test2('inceleme süreyi doldurursa uyarı kaçar', () => {
  let run = E2.createRun(localize(S2, 'tr')[0], 'hard');
  for (const tool of E2.TOOLS) run = E2.investigate(run, tool);
  assert2.strictEqual(E2.decide(run, run.alerts[0].answer, 4).results[0].outcome, 'missed');
});

test2('iki dilde her uyarının üç ipucu ve metni eksiksiz', () => {
  const tr = localize(S2, 'tr');
  const en = localize(S2, 'en');
  tr.forEach((s, i) => everyAlert(s).forEach((a, j) => {
    const b = everyAlert(en[i])[j];
    for (const x of [a, b]) {
      assert2.strictEqual(x.clues.length, 3, x.id);
      assert2.ok([x.title, x.context, x.why, x.source, ...x.clues].every(Boolean), x.id);
    }
    assert2.strictEqual(b.logs.length, a.logs.length, a.id);
    assert2.notStrictEqual(b.title, a.title, a.id);
    assert2.strictEqual(b.answer, a.answer, a.id);
  }));
});

test2('her tehditte MITRE numarası var, zararsızda yok', () => {
  localize(S2, 'en').forEach((s) => everyAlert(s).forEach((a) => {
    if (a.answer === 'ignore') assert2.strictEqual(a.mitre, undefined, a.id);
    else assert2.match(a.mitre.id, /^T\d{4}(\.\d{3})?$/, a.id);
  }));
});

test2('rapor çıktısı HTML kaçışlı ve karar, MITRE, öneri içerir', () => {
  let run = E2.createRun(localize(S2, 'en')[0], 'easy');
  run = E2.decide(run, 'ignore', 3);
  run.results[0].alert = { ...run.results[0].alert, title: '<script>x</script>' };
  const html = exportHtml(E2.report(run), { lang: 'en', scenario: 'A & B', level: 'Easy' });
  assert2.ok(!html.includes('<script>x'));
  assert2.ok(html.includes('A &amp; B'));
  assert2.ok(html.includes('T1566.001'));
  assert2.ok(html.includes('Next time'));
});

test2('yalnız zararsız uyarılar yer değiştirir, tehditlerin sırası korunur', () => {
  const alerts = localize(S2, 'tr')[0].alerts;
  const threats = (list) => list.filter((a) => a.answer !== 'ignore').map((a) => a.id);
  const seen = new Set();
  for (const r of [0, 0.2, 0.5, 0.8, 0.999]) {
    const out = E2.shuffleBenign(alerts, () => r);
    assert2.deepStrictEqual(threats(out), threats(alerts));
    assert2.deepStrictEqual(out.map((a) => a.id).sort(), alerts.map((a) => a.id).sort());
    seen.add(out.map((a) => a.id).join());
  }
  assert2.ok(seen.size > 2);
});
