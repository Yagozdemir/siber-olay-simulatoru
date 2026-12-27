// Oyun mantığı: ekrana dokunmaz; tarayıcıda da Node testinde de çalışır.
(function (root) {
  const ACTIONS = ['isolate', 'block', 'ignore'];
  // limit: uyarı başına saniye. max: o seviyede görülen en zor uyarı.
  const LEVELS = {
    easy: { label: 'Kolay', limit: 45, max: 1, multiplier: 1 },
    medium: { label: 'Orta', limit: 30, max: 2, multiplier: 1.5 },
    hard: { label: 'Zor', limit: 18, max: 3, multiplier: 2 },
  };

  const createRun = (scenario, level = 'easy') => ({
    scenario,
    level,
    alerts: scenario.alerts.filter((a) => a.level <= LEVELS[level].max),
    results: [],
    score: 0,
    damage: 0, // saldırının yayılması, 0-100
  });

  const current = (run) => (run.damage >= 100 ? null : run.alerts[run.results.length] || null);

  function spread(alert, outcome) {
    if (outcome === 'correct') return 0;
    if (alert.answer === 'ignore') return outcome === 'wrong' ? 10 : 0;
    return outcome === 'wrong' ? 20 : 25;
  }

  function decide(run, action, seconds) {
    const alert = current(run);
    if (!alert) return run;
    const { limit, multiplier } = LEVELS[run.level];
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
      results: [...run.results, { alert, action: missed ? null : action, outcome, points, spawned }],
      score: run.score + points,
      damage: Math.min(100, run.damage + spread(alert, outcome)),
    };
  }

  const NAMES = { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' };
  function feedback({ alert, outcome, spawned }) {
    const head = outcome === 'correct' ? 'Doğru.'
      : `${outcome === 'missed' ? 'Süre doldu' : 'Yanlış'}, doğrusu: ${NAMES[alert.answer]}.`;
    return `${head} ${alert.why}${spawned ? ' Bu tehdit yayılıyor, devamı gelecek.' : ''}`;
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

  const api = { ACTIONS, LEVELS, createRun, current, decide, report, feedback };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
