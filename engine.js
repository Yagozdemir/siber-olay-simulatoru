// Oyun mantığı: ekrana dokunmaz; tarayıcıda da Node testinde de çalışır.
(function (root) {
  const ACTIONS = ['isolate', 'block', 'ignore'];
  const LIMIT = 40; // uyarı başına saniye

  const createRun = (scenario) => ({ scenario, results: [], score: 0 });
  const current = (run) => run.scenario.alerts[run.results.length] || null;

  function decide(run, action, seconds) {
    const alert = current(run);
    if (!alert) return run;
    const missed = !action || seconds >= LIMIT;
    const outcome = missed ? 'missed' : action === alert.answer ? 'correct' : 'wrong';
    const points = outcome === 'correct' ? 100 + Math.floor(LIMIT - seconds) : outcome === 'wrong' ? -50 : 0;
    const result = { alert, action: missed ? null : action, outcome, points };
    return { scenario: run.scenario, results: [...run.results, result], score: run.score + points };
  }

  function report(run) {
    const count = (o) => run.results.filter((r) => r.outcome === o).length;
    return {
      score: run.score,
      total: run.scenario.alerts.length,
      correct: count('correct'),
      wrong: count('wrong'),
      missed: count('missed'),
      results: run.results,
    };
  }

  const api = { ACTIONS, LIMIT, createRun, current, decide, report };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
