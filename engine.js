// Oyun mantığı: ekrana dokunmaz; tarayıcıda da Node testinde de çalışır.
(function (root) {
  const ACTIONS = ['isolate', 'block', 'ignore'];
  // limit: uyarı başına saniye. max: o seviyede görülen en zor uyarı.
  const LEVELS = {
    easy: { label: 'Kolay', limit: 45, max: 1, multiplier: 1 },
    medium: { label: 'Orta', limit: 30, max: 2, multiplier: 1.5 },
    hard: { label: 'Zor', limit: 18, max: 3, multiplier: 2 },
  };

  const TOOLS = ['intel', 'user', 'history'];
  const TOOL_COST = 5; // her inceleme aracı süreden bu kadar saniye yer

  const investigate = (run, tool) => (run.used.includes(tool) || !TOOLS.includes(tool)
    ? run : { ...run, used: [...run.used, tool] });

  const createRun = (scenario, level = 'easy') => ({
    scenario,
    level,
    alerts: scenario.alerts.filter((a) => a.level <= LEVELS[level].max),
    results: [],
    used: [],
    score: 0,
    damage: 0, // saldırının yayılması, 0-100
  });

  // Her turda zararsız uyarıların yeri en çok iki sıra oynar; saldırının hikâyesi (tehdit sırası) bozulmaz.
  function shuffleBenign(alerts, random = Math.random) {
    const out = alerts.filter((a) => a.answer !== 'ignore');
    alerts.forEach((a, i) => {
      if (a.answer !== 'ignore') return;
      const to = i + Math.floor(random() * 5) - 2;
      out.splice(Math.max(0, Math.min(out.length, to)), 0, a);
    });
    return out;
  }

  const current = (run) => (run.damage >= 100 ? null : run.alerts[run.results.length] || null);

  function spread(alert, outcome) {
    if (outcome === 'correct') return 0;
    if (alert.answer === 'ignore') return outcome === 'wrong' ? 10 : 0;
    return outcome === 'wrong' ? 20 : 25;
  }

  function decide(run, action, elapsed) {
    const alert = current(run);
    if (!alert) return run;
    const { limit, multiplier } = LEVELS[run.level];
    const seconds = elapsed + run.used.length * TOOL_COST;
    const missed = !action || seconds >= limit;
    const outcome = missed ? 'missed' : action === alert.answer ? 'correct' : 'wrong';
    const points = outcome === 'correct' ? Math.round((100 + Math.floor(limit - seconds)) * multiplier)
      : outcome === 'wrong' ? -50 : 0;
    // Kaçan tehdit, sıradaki uyarıdan sonra devam olayı olarak geri döner (yer başına bir kez).
    const follow = run.scenario.follows && run.scenario.follows[alert.node];
    const spawned = Boolean(follow) && alert.answer !== 'ignore' && outcome !== 'correct'
      && !alert.chain && !run.alerts.includes(follow);
    const alerts = [...run.alerts];
    if (spawned) alerts.splice(run.results.length + 2, 0, follow);
    return {
      ...run,
      alerts,
      used: [],
      results: [...run.results, { alert, action: missed ? null : action, outcome, points, spawned, used: run.used }],
      score: run.score + points,
      damage: Math.min(100, run.damage + spread(alert, outcome)),
    };
  }

  const SAY = {
    tr: {
      names: { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' },
      correct: 'Doğru.', missed: 'Süre doldu', wrong: 'Yanlış', right: 'doğrusu', spawned: ' Bu tehdit yayılıyor, devamı gelecek.',
    },
    en: {
      names: { isolate: 'Isolate', block: 'Block', ignore: 'Ignore' },
      correct: 'Correct.', missed: 'Time ran out', wrong: 'Wrong', right: 'right answer', spawned: ' This threat is spreading; more is coming.',
    },
  };
  function feedback({ alert, outcome, spawned }, lang = 'tr') {
    const say = SAY[lang];
    const head = outcome === 'correct' ? say.correct : `${say[outcome]}, ${say.right}: ${say.names[alert.answer]}.`;
    return `${head} ${alert.why}${spawned ? say.spawned : ''}`;
  }

  function report(run) {
    const count = (o) => run.results.filter((r) => r.outcome === o).length;
    return {
      score: run.score,
      damage: run.damage,
      lost: run.damage >= 100,
      total: run.alerts.length,
      unseen: run.alerts.length - run.results.length,
      correct: count('correct'),
      wrong: count('wrong'),
      missed: count('missed'),
      results: run.results,
    };
  }

  const api = { ACTIONS, TOOLS, TOOL_COST, investigate, shuffleBenign, LEVELS, createRun, current, decide, report, feedback };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
