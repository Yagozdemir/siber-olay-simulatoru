/* global Engine, Scenarios */
const $ = (id) => document.getElementById(id);
const LABEL = { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' };
const OUTCOME = { correct: 'Doğru', wrong: 'Yanlış', missed: 'Kaçırıldı' };
let run, started, timer;

function flash(node, className) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
  node.addEventListener('animationend', () => node.classList.remove(className), { once: true });
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function show(screen) {
  for (const id of ['menu', 'game', 'report']) $(id).hidden = id !== screen;
}

function start(scenario) {
  run = Engine.createRun(scenario);
  $('scenario-title').textContent = scenario.title;
  $('brief').textContent = scenario.brief;
  $('log').replaceChildren();
  $('queue').replaceChildren(...scenario.alerts.map((_, i) => el('li', `Uyarı ${i + 1}`)));
  show('game');
  next();
}

function next() {
  const alert = Engine.current(run);
  const previousScore = $('score').textContent;
  $('score').textContent = run.score;
  if (previousScore !== String(run.score)) flash(document.querySelector('.score-chip'), 'score-flash');
  if (!alert) return finish();
  const index = run.results.length;
  [...$('queue').children].forEach((li, i) => {
    li.className = i < index ? 'done' : i === index ? 'active' : 'waiting';
    if (i === index) li.textContent = alert.title;
  });
  $('alert-source').textContent = alert.source;
  $('alert-title').textContent = alert.title;
  flash(document.querySelector('.alert-card'), 'alert-flash');
  const entries = [el('li', `--- ${alert.source} ---`, 'sep'), ...alert.logs.map((line) => el('li', line))];
  entries.forEach((entry) => entry.classList.add('log-flash'));
  $('log').append(...entries);
  $('log').scrollTop = $('log').scrollHeight;
  started = Date.now();
  tick();
  timer = setInterval(tick, 200);
}

function tick() {
  const left = Engine.LIMIT - (Date.now() - started) / 1000;
  $('time').textContent = Math.max(0, Math.ceil(left));
  $('time-bar').value = Math.max(0, left);
  $('game').classList.toggle('urgent', left <= 10);
  $('time-bar').classList.toggle('urgent', left <= 10);
  if (left <= 0) answer(null);
}

function answer(action) {
  clearInterval(timer);
  run = Engine.decide(run, action, (Date.now() - started) / 1000);
  next();
}

function finish() {
  const r = Engine.report(run);
  $('report-score').textContent = r.score;
  $('report-summary').textContent = `${r.total} uyarı: ${r.correct} doğru, ${r.wrong} yanlış, ${r.missed} kaçırıldı.`;
  $('report-list').replaceChildren(...r.results.map((x) => {
    const li = el('li', undefined, x.outcome);
    li.append(
      el('strong', `${OUTCOME[x.outcome]}: ${x.alert.title}`),
      el('p', `Senin kararın: ${x.action ? LABEL[x.action] : 'yok'} · Doğrusu: ${LABEL[x.alert.answer]}`),
      el('p', x.alert.why),
    );
    return li;
  }));
  show('report');
}

$('scenario-list').replaceChildren(...Scenarios.map((s) => {
  const button = el('button', undefined, 'scenario');
  button.type = 'button';
  button.append(el('strong', s.title), el('span', s.brief));
  button.addEventListener('click', () => start(s));
  return button;
}));
$('time-bar').max = Engine.LIMIT;
document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.action)));
document.addEventListener('keydown', (e) => {
  const action = { 1: 'isolate', 2: 'block', 3: 'ignore' }[e.key];
  if (action && !$('game').hidden && !e.repeat) answer(action);
});
$('again').addEventListener('click', () => show('menu'));
show('menu');
