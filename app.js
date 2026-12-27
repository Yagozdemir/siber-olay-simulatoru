/* global Engine, Scenarios, Extras, Report, Sound, I18N */
const $ = (id) => document.getElementById(id);
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* depolama kapalı */ } },
};
let lang = store.get('lang') || (navigator.language.startsWith('tr') ? 'tr' : 'en');
let T = I18N[lang];
let lastReport, ticked;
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
  $('feedback').textContent = result ? Engine.feedback(result, lang) : T.feedbackIdle;
  $('feedback').className = result ? result.outcome : '';
}

function show(screen) {
  cancelAnimationFrame(scoreFrame);
  for (const id of ['intro', 'menu', 'game', 'report']) $(id).hidden = id !== screen;
  document.querySelector('.topbar').hidden = screen === 'intro';
  document.querySelector('.how').hidden = screen !== 'menu';
  $('lang').hidden = screen === 'game';
  window.scrollTo(0, 0);
  if (screen === 'intro') $('begin').focus();
}

function start(scenario) {
  $('coach').hidden = true;
  run = Engine.createRun(scenario, level);
  run.alerts = Engine.shuffleBenign(run.alerts);
  $('level-name').textContent = T.levelName(T.levels[level]);
  $('time-bar').max = Engine.LEVELS[level].limit;
  $('scenario-title').textContent = scenario.title;
  $('brief').textContent = scenario.brief;
  $('log').replaceChildren();
  setFeedback(null);
  $('queue').replaceChildren(...run.alerts.map((_, i) => el('li', `${T.alert} ${i + 1}`)));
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
  $('damage-text').textContent = lang === 'tr' ? `%${run.damage}` : `${run.damage}%`;
  if (!alert) return finish();
  const index = run.results.length;
  document.querySelector('.position').textContent = `${index + 1} / ${run.alerts.length}`;
  while ($('queue').children.length < run.alerts.length) $('queue').append(el('li', `${T.alert} ${$('queue').children.length + 1}`));
  [...$('queue').children].forEach((li, i) => {
    li.className = i < index ? 'done' : i === index ? 'active' : 'waiting';
    if (i <= index && run.alerts[i].chain) li.classList.add('chain');
    const status = i < index ? T.outcomes[run.results[i].outcome] : i === index ? T.active : T.waiting;
    li.title = `${T.alert} ${i + 1} · ${status}${i <= index ? ' · ' + run.alerts[i].title : ''}`;
    li.setAttribute('aria-label', li.title);
    li.textContent = i < index ? { correct: '✓', wrong: '×', missed: '–' }[run.results[i].outcome] : i + 1;
    if (i < index) li.classList.add(run.results[i].outcome);
  });
  $('alert-source').textContent = alert.chain ? `${T.chain} · ${alert.source}` : alert.source;
  document.querySelector('.alert-card').classList.toggle('chain', Boolean(alert.chain));
  $('alert-title').textContent = alert.title;
  $('alert-context').textContent = alert.context;
  if (!alert.chain) flash(document.querySelector('.alert-card'), 'alert-flash');
  const entries = [el('li', `tail -f ${lang === 'tr' ? 'olay.log --kaynak' : 'events.log --source'} "${alert.source}"`, 'sep'), ...alert.logs.map(logLine)];
  entries.forEach((entry) => entry.classList.add('log-flash'));
  $('log').append(...entries);
  $('log').scrollTop = $('log').scrollHeight;
  document.querySelector('.mission').scrollTop = 0;
  $('clues').replaceChildren();
  for (const button of document.querySelectorAll('[data-tool]')) button.disabled = false;
  Sound.play('alarm');
  ticked = null;
  if (store.get('coached')) return startClock();
  $('coach').hidden = false;
  $('time').textContent = Engine.LEVELS[run.level].limit;
  $('time-bar').value = Engine.LEVELS[run.level].limit;
  $('coach-start').focus();
}

function startClock() {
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
    caption.append(el('strong', T.rooms[id]), el('span'));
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
      [state[id] && T.state[state[id]], now && T.state.active].filter(Boolean).join(', ') || T.state.calm;
  }
}

function tick() {
  const { limit } = Engine.LEVELS[run.level];
  const left = limit - (Date.now() - started) / 1000 - run.used.length * Engine.TOOL_COST;
  $('time').textContent = Math.max(0, Math.ceil(left));
  $('time-bar').value = Math.max(0, left);
  $('game').classList.toggle('urgent', left <= limit / 4);
  $('time-bar').classList.toggle('urgent', left <= limit / 4);
  if (left <= 0) return answer(null);
  const second = Math.ceil(left);
  if (left <= limit / 4 && second !== ticked) { ticked = second; Sound.play('tick'); }
}

function answer(action) {
  if (!$('coach').hidden) return;
  clearInterval(timer);
  run = Engine.decide(run, action, (Date.now() - started) / 1000);
  const result = run.results[run.results.length - 1];
  setFeedback(result);
  next();
  Sound.play(result.outcome === 'correct' ? 'correct' : 'wrong');
}

function inspect(tool) {
  const alert = Engine.current(run);
  if (!alert || !$('coach').hidden || run.used.includes(tool)) return;
  run = Engine.investigate(run, tool);
  document.querySelector(`[data-tool="${tool}"]`).disabled = true;
  const li = el('li');
  li.append(el('b', T.tools[tool]), ` ${alert.clues[Engine.TOOLS.indexOf(tool)]}`);
  $('clues').append(li);
  Sound.play('tool');
  tick();
}

const bestKey = (id, lvl) => `best-${id}-${lvl}`;

function showScore(score) {
  const startTime = performance.now();
  function update(now) {
    const progress = reducedMotion.matches || !score ? 1 : Math.min(1, Math.max(0, now - startTime) / 460);
    $('report-score').textContent = Math.round(score * (1 - (1 - progress) ** 3));
    if (progress < 1) scoreFrame = requestAnimationFrame(update);
  }
  update(startTime);
}

function renderReport() {
  const r = lastReport.report;
  const verdict = r.lost ? T.lost(r.unseen) : r.damage === 0 ? T.clean : T.done(r.damage);
  $('report-summary').textContent = `${T.levelName(T.levels[lastReport.level])}. ${verdict} ${T.counts(r)}`;
  $('new-best').hidden = !lastReport.newBest;
  // Rapor dil değiştirince de çevrilsin diye uyarılar kimliğinden yeniden bulunur.
  const byId = new Map(localized().flatMap((s) => [...s.alerts, ...Object.values(s.follows)]).map((a) => [a.id, a]));
  r.results = r.results.map((x) => ({ ...x, alert: byId.get(x.alert.id) }));
  $('report-list').replaceChildren(...r.results.map((x) => {
    const li = el('li', undefined, x.outcome);
    li.append(
      el('strong', `${T.outcomes[x.outcome]}: ${x.alert.chain ? `${T.chainShort} · ` : ''}${x.alert.title}`),
      el('p', `${T.yours}: ${x.action ? T.actions[x.action] : T.none} · ${T.right}: ${T.actions[x.alert.answer]}`),
      el('p', x.alert.why),
    );
    if (x.used.length) li.append(el('p', `${T.looked}: ${x.used.map((tool) => T.tools[tool]).join(', ')}`, 'looked'));
    if (x.alert.mitre) {
      const link = el('a', `MITRE ${x.alert.mitre.id} · ${x.alert.mitre.name}`, 'mitre');
      link.href = `https://attack.mitre.org/techniques/${x.alert.mitre.id.replace('.', '/')}/`;
      link.target = '_blank';
      link.rel = 'noopener';
      li.append(link);
    }
    return li;
  }));
}

function finish() {
  const r = Engine.report(run);
  const key = bestKey(run.scenario.id, run.level);
  const previous = store.get(key);
  const newBest = previous !== null && r.score > Number(previous);
  if (previous === null || newBest) store.set(key, r.score);
  lastReport = { report: r, level: run.level, scenarioId: run.scenario.id, newBest };
  renderReport();
  show('report');
  showScore(r.score);
}

function download() {
  const scenario = localized().find((s) => s.id === lastReport.scenarioId);
  const html = Report.exportHtml(lastReport.report, { lang, scenario: scenario.title, level: T.levels[lastReport.level] });
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  link.download = `${lang === 'tr' ? 'olay-raporu' : 'incident-report'}-${scenario.id}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const localized = () => Extras.localize(Scenarios, lang);

function renderMenu() {
  $('scenario-list').replaceChildren(...localized().map((s) => {
    const button = el('button', undefined, 'scenario');
    button.type = 'button';
    button.classList.add(`scenario-${s.id}`);
    const cover = el('img');
    cover.src = `assets/${s.id}.webp`;
    cover.alt = '';
    button.append(cover, el('strong', s.title), el('span', s.brief));
    const best = store.get(bestKey(s.id, level));
    if (best !== null) button.append(el('em', `${T.best}: ${best}`, 'best'));
    button.append(el('b', T.play));
    button.addEventListener('click', () => start(s));
    return button;
  }));
}

function renderLevels() {
  const legend = el('legend', T.difficulty);
  $('levels').replaceChildren(legend, ...Object.entries(Engine.LEVELS).map(([id, l]) => {
    const label = el('label');
    const input = el('input');
    Object.assign(input, { type: 'radio', name: 'level', value: id, checked: id === level });
    input.addEventListener('change', () => { level = id; renderMenu(); });
    const count = Scenarios[0].alerts.filter((a) => a.level <= l.max).length;
    label.append(input, el('strong', T.levels[id]), el('span', `${count} ${T.alerts} · ${l.limit} ${T.sec}`));
    return label;
  }));
}

function renderSound() {
  $('sound').textContent = Sound.muted ? T.soundOff : T.soundOn;
  $('sound').setAttribute('aria-pressed', String(!Sound.muted));
}

function applyLanguage() {
  T = I18N[lang];
  document.documentElement.lang = lang;
  document.title = T.appTitle;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = T[node.dataset.t];
  for (const node of document.querySelectorAll('[data-action] span')) node.textContent = T.actions[node.parentElement.dataset.action];
  for (const node of document.querySelectorAll('[data-tool] span')) node.textContent = T.tools[node.parentElement.dataset.tool];
  for (const node of document.querySelectorAll('[data-t-state]')) node.textContent = T.state[node.dataset.tState];
  $('tool-cost').textContent = T.costs(Engine.TOOL_COST);
  $('help-body').replaceChildren(...T.help.map((line, i) => {
    const node = el(i === 0 || i >= 5 ? (i === 6 ? 'small' : 'p') : 'li');
    node.innerHTML = line; // metin yalnız i18n.js'ten gelir
    return node;
  }));
  $('lang').textContent = T.langButton;
  $('lang').setAttribute('aria-label', T.langLabel);
  $('time-bar').setAttribute('aria-label', T.timeLeft);
  document.querySelector('dialog form button').setAttribute('aria-label', T.close);
  renderSound();
  renderLevels();
  renderMenu();
  createMap();
  if (lastReport) renderReport();
}

document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.action)));
document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => inspect(b.dataset.tool)));
document.addEventListener('keydown', (e) => {
  if ($('game').hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const action = { 1: 'isolate', 2: 'block', 3: 'ignore' }[e.key];
  const tool = { q: 'intel', w: 'user', e: 'history' }[e.key.toLowerCase()];
  if (action) answer(action);
  else if (tool) inspect(tool);
});
$('coach-start').addEventListener('click', () => {
  store.set('coached', '1');
  $('coach').hidden = true;
  startClock();
});
$('begin').addEventListener('click', () => show('menu'));
$('again').addEventListener('click', () => { renderMenu(); show('menu'); });
$('download').addEventListener('click', download);
$('sound').addEventListener('click', () => { Sound.toggle(); renderSound(); });
$('lang').addEventListener('click', () => {
  lang = lang === 'tr' ? 'en' : 'tr';
  store.set('lang', lang);
  applyLanguage();
});
document.querySelector('.how').addEventListener('click', () => document.querySelector('dialog').showModal());
applyLanguage();
show('intro');
