/* global Engine, Scenarios */
const $ = (id) => document.getElementById(id);
const LABEL = { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' };
const OUTCOME = { correct: 'Doğru', wrong: 'Yanlış', missed: 'Kaçırıldı' };
const STATE = { calm: 'Sakin', active: 'Uyarı', contained: 'Korundu', breached: 'Sızıldı' };
const ROOMS = {
  mail: 'Posta odası', web: 'İnternet geçidi', vpn: 'VPN kapısı', identity: 'Kimlik kasası',
  muh: 'Muhasebe', depo: 'Depo', files: 'Dosya arşivi', servers: 'Sunucu odası',
};
// Ağ haritasındaki kesikli yollar, hedef odaya doğru çizilir.
const ROUTES = {
  mail: 'M300 288 204 240V141L102 90',
  web: 'M300 288 204 240V141L300 93',
  vpn: 'M300 288 396 240V141L498 90',
  identity: 'M498 90 396 141V240L300 288 204 240',
  muh: 'M102 90 204 141V240L300 288 396 240',
  depo: 'M300 288 204 240 102 291V375',
  files: 'M204 141V240L300 288V375',
  servers: 'M300 288 396 240 498 291V375',
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let run, started, timer, scoreFrame, level = 'easy';

function flash(node, className) {
  if (reducedMotion.matches) return;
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
  cancelAnimationFrame(scoreFrame);
  for (const id of ['intro', 'menu', 'game', 'report']) $(id).hidden = id !== screen;
  document.querySelector('.topbar').hidden = screen === 'intro';
  document.querySelector('.how').hidden = screen !== 'menu';
  window.scrollTo(0, 0);
  if (screen === 'intro') $('begin').focus();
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
  document.querySelector('.position').textContent = `${index + 1} / ${run.alerts.length}`;
  while ($('queue').children.length < run.alerts.length) $('queue').append(el('li', `Uyarı ${$('queue').children.length + 1}`));
  [...$('queue').children].forEach((li, i) => {
    li.className = i < index ? 'done' : i === index ? 'active' : 'waiting';
    if (i <= index && run.alerts[i].chain) li.classList.add('chain');
    const status = i < index ? OUTCOME[run.results[i].outcome] : i === index ? 'Etkin' : 'Bekliyor';
    li.title = `Uyarı ${i + 1} · ${status}${i <= index ? ' · ' + run.alerts[i].title : ''}`;
    li.setAttribute('aria-label', li.title);
    li.textContent = i < index ? { correct: '✓', wrong: '×', missed: '–' }[run.results[i].outcome] : i + 1;
    if (i < index) li.classList.add(run.results[i].outcome);
  });
  $('alert-source').textContent = alert.chain ? `Zincirleme olay · ${alert.source}` : alert.source;
  document.querySelector('.alert-card').classList.toggle('chain', Boolean(alert.chain));
  $('alert-title').textContent = alert.title;
  $('alert-context').textContent = alert.context;
  if (!alert.chain) flash(document.querySelector('.alert-card'), 'alert-flash');
  const entries = [el('li', `tail -f olay.log --kaynak "${alert.source}"`, 'sep'), ...alert.logs.map(logLine)];
  entries.forEach((entry) => entry.classList.add('log-flash'));
  $('log').append(...entries);
  $('log').scrollTop = $('log').scrollHeight;
  document.querySelector('.mission').scrollTop = 0;
  started = Date.now();
  tick();
  timer = setInterval(tick, 200);
}

function createMap() {
  $('map').replaceChildren(...Object.keys(Scenarios.nodes).map((id) => {
    const li = el('li');
    li.dataset.node = id;
    const room = el('div', undefined, 'room');
    const image = el('img');
    image.alt = '';
    image.src = `assets/${id}.webp`;
    room.append(image);
    const caption = el('div', undefined, 'caption');
    caption.append(el('strong', ROOMS[id]), el('span'));
    li.append(room, caption);
    return li;
  }));
}

// Sızılan yer sızılmış kalır; korunan yer sonradan sızılabilir.
function drawMap(alert) {
  const state = {};
  for (const { alert: a, outcome } of run.results) {
    if (a.answer === 'ignore' || state[a.node] === 'breached') continue;
    state[a.node] = outcome === 'correct' ? 'contained' : 'breached';
  }
  $('route').setAttribute('d', alert ? ROUTES[alert.node] : '');
  for (const li of $('map').children) {
    const id = li.dataset.node;
    const now = alert && alert.node === id;
    const status = `${state[id] || 'calm'}${now ? ' active' : ''}`;
    if (li.className === status) continue;
    li.className = status;
    li.querySelector('.caption span').textContent =
      [state[id] && STATE[state[id]], now && STATE.active].filter(Boolean).join(', ') || STATE.calm;
  }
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

function showScore(score) {
  const startTime = performance.now();
  function update(now) {
    const progress = reducedMotion.matches || !score ? 1 : Math.min(1, Math.max(0, now - startTime) / 460);
    $('report-score').textContent = Math.round(score * (1 - (1 - progress) ** 3));
    if (progress < 1) scoreFrame = requestAnimationFrame(update);
  }
  update(startTime);
}

function finish() {
  const r = Engine.report(run);
  const verdict = r.lost ? `Saldırı yayıldı, vardiya kaybedildi.${r.unseen ? ` ${r.unseen} uyarıya sıra gelmedi.` : ''}`
    : r.damage === 0 ? 'Saldırı hiç yayılmadan vardiyayı tamamladın.' : `Vardiya tamamlandı. Yayılma %${r.damage}.`;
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
  showScore(r.score);
}

$('scenario-list').replaceChildren(...Scenarios.map((s) => {
  const button = el('button', undefined, 'scenario');
  button.type = 'button';
  button.classList.add(`scenario-${s.id}`);
  const cover = el('img');
  cover.src = `assets/${s.id}.webp`;
  cover.alt = '';
  button.append(cover, el('strong', s.title), el('span', s.brief), el('b', 'Bu senaryoyu oyna'));
  button.addEventListener('click', () => start(s));
  return button;
}));
$('levels').append(...Object.entries(Engine.LEVELS).map(([id, l]) => {
  const label = el('label');
  const input = el('input');
  Object.assign(input, { type: 'radio', name: 'level', value: id, checked: id === level });
  input.addEventListener('change', () => { level = id; });
  const count = Scenarios[0].alerts.filter((a) => a.level <= l.max).length;
  label.append(input, el('strong', l.label), el('span', `${count} uyarı · ${l.limit} sn`));
  return label;
}));
document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.action)));
document.addEventListener('keydown', (e) => {
  const action = { 1: 'isolate', 2: 'block', 3: 'ignore' }[e.key];
  if (action && !$('game').hidden && !e.repeat) answer(action);
});
$('begin').addEventListener('click', () => show('menu'));
$('again').addEventListener('click', () => show('menu'));
document.querySelector('.how').addEventListener('click', () => document.querySelector('dialog').showModal());
createMap();
show('intro');
