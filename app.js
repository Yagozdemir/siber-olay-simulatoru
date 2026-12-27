/* global Engine, Scenarios */
const $ = (id) => document.getElementById(id);
const LABEL = { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' };
const OUTCOME = { correct: 'Doğru', wrong: 'Yanlış', missed: 'Kaçırıldı' };
const STATE = { calm: 'Sakin', active: 'Uyarı', contained: 'Korundu', breached: 'Sızıldı' };
let run, started, timer, level = 'easy';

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

// Zaman damgası ve anahtarlar renklenir; değerler renklenmez, yoksa cevabı ele verir.
function logLine(line) {
  const li = el('li');
  for (const part of line.split(/(^\d\d:\d\d|[A-Za-zçğıöşüÇĞİÖŞÜ]+(?==))/)) {
    if (!part) continue;
    const kind = /^\d\d:\d\d$/.test(part) ? 't' : line.includes(`${part}=`) ? 'k' : '';
    li.append(kind ? el('span', part, kind) : part);
  }
  return li;
}

function setFeedback(result) {
  $('feedback').textContent = result ? Engine.feedback(result) : 'Her karardan sonra sonucu burada görürsün.';
  $('feedback').className = result ? result.outcome : '';
}

function show(screen) {
  for (const id of ['menu', 'game', 'report']) $(id).hidden = id !== screen;
}

function start(scenario) {
  run = Engine.createRun(scenario, level);
  $('level-name').textContent = `${Engine.LEVELS[level].label} seviye`;
  $('time-bar').max = Engine.LEVELS[level].limit;
  $('scenario-title').textContent = scenario.title;
  $('brief').textContent = scenario.brief;
  $('log').replaceChildren();
  setFeedback(null);
  $('queue').replaceChildren(...run.alerts.map((_, i) => el('li', `Uyarı ${i + 1}`)));
  show('game');
  next();
}

function next() {
  const alert = Engine.current(run);
  const previousScore = $('score').textContent;
  $('score').textContent = run.score;
  if (previousScore !== String(run.score)) flash(document.querySelector('.score-chip'), 'score-flash');
  drawMap(alert);
  $('damage').value = run.damage;
  $('damage-text').textContent = `%${run.damage}`;
  if (!alert) return finish();
  const index = run.results.length;
  while ($('queue').children.length < run.alerts.length) $('queue').append(el('li', `Uyarı ${$('queue').children.length + 1}`));
  [...$('queue').children].forEach((li, i) => {
    li.className = i < index ? 'done' : i === index ? 'active' : 'waiting';
    if (i <= index && run.alerts[i].chain) li.classList.add('chain');
    if (i === index) li.textContent = alert.title;
  });
  $('alert-source').textContent = alert.chain ? `Zincirleme olay · ${alert.source}` : alert.source;
  document.querySelector('.alert-card').classList.toggle('chain', Boolean(alert.chain));
  $('alert-title').textContent = alert.title;
  $('alert-context').textContent = alert.context;
  flash(document.querySelector('.alert-card'), 'alert-flash');
  const entries = [el('li', `tail -f olay.log --kaynak "${alert.source}"`, 'sep'), ...alert.logs.map(logLine)];
  entries.forEach((entry) => entry.classList.add('log-flash'));
  $('log').append(...entries);
  $('log').scrollTop = $('log').scrollHeight;
  started = Date.now();
  tick();
  timer = setInterval(tick, 200);
}

// Sızılan yer sızılmış kalır; korunan yer sonradan sızılabilir.
function drawMap(alert) {
  const state = {};
  for (const { alert: a, outcome } of run.results) {
    if (a.answer === 'ignore' || state[a.node] === 'breached') continue;
    state[a.node] = outcome === 'correct' ? 'contained' : 'breached';
  }
  $('map').replaceChildren(...Object.entries(Scenarios.nodes).map(([id, name]) => {
    const now = alert && alert.node === id;
    const li = el('li', undefined, `${state[id] || 'calm'}${now ? ' active' : ''}`);
    li.dataset.node = id;
    const label = [state[id] && STATE[state[id]], now && STATE.active].filter(Boolean).join(', ') || STATE.calm;
    li.append(el('strong', name), el('span', label));
    return li;
  }));
}

function tick() {
  const { limit } = Engine.LEVELS[run.level];
  const left = limit - (Date.now() - started) / 1000;
  $('time').textContent = Math.max(0, Math.ceil(left));
  $('time-bar').value = Math.max(0, left);
  $('game').classList.toggle('urgent', left <= limit / 4);
  $('time-bar').classList.toggle('urgent', left <= limit / 4);
  if (left <= 0) answer(null);
}

function answer(action) {
  clearInterval(timer);
  run = Engine.decide(run, action, (Date.now() - started) / 1000);
  setFeedback(run.results[run.results.length - 1]);
  next();
}

function finish() {
  const r = Engine.report(run);
  $('report-score').textContent = r.score;
  const verdict = r.lost ? `Saldırı yayıldı, vardiya kaybedildi.${r.unseen ? ` ${r.unseen} uyarıya sıra gelmedi.` : ''}`
    : r.damage === 0 ? 'Temiz vardiya: saldırı hiç yayılamadı.' : `Vardiya tamamlandı; yayılma %${r.damage}.`;
  $('report-summary').textContent = `${Engine.LEVELS[run.level].label} seviye. ${verdict} ${r.correct} doğru, ${r.wrong} yanlış, ${r.missed} kaçırıldı.`;
  $('report-list').replaceChildren(...r.results.map((x) => {
    const li = el('li', undefined, x.outcome);
    li.append(
      el('strong', `${OUTCOME[x.outcome]}: ${x.alert.chain ? 'Zincirleme · ' : ''}${x.alert.title}`),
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
  button.classList.add(`scenario-${s.id}`);
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 48 48');
  icon.setAttribute('aria-hidden', 'true');
  const iconPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  iconPath.setAttribute('d', s.id === 'phishing' ? 'M6 13h36v25H6z M7 15l17 13 17-13 M17 19l7 6 7-6' : s.id === 'login' ? 'M24 5l17 7v10c0 10-7 17-17 21C14 39 7 32 7 22V12z M17 24h14 M24 17v14 M13 13l22 22' : 'M24 5l19 8v11c0 10-8 16-19 20C13 40 5 34 5 24V13z M16 25l5 5 11-12 M33 11l5 5');
  icon.append(iconPath);
  button.append(icon, el('strong', s.title), el('span', s.brief));
  button.addEventListener('click', () => start(s));
  return button;
}));
$('levels').append(...Object.entries(Engine.LEVELS).map(([id, l]) => {
  const label = el('label');
  const input = el('input');
  Object.assign(input, { type: 'radio', name: 'level', value: id, checked: id === level });
  input.addEventListener('change', () => { level = id; });
  const count = Scenarios[0].alerts.filter((a) => a.level <= l.max).length;
  label.append(input, el('strong', l.label), el('span', `${count} uyarı, uyarı başına ${l.limit} saniye`));
  return label;
}));
document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.action)));
document.addEventListener('keydown', (e) => {
  const action = { 1: 'isolate', 2: 'block', 3: 'ignore' }[e.key];
  if (action && !$('game').hidden && !e.repeat) answer(action);
});
$('again').addEventListener('click', () => show('menu'));
show('menu');
