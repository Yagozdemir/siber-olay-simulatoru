// İndirilebilir tek sayfalık olay raporu (kendi başına açılan HTML; tarayıcıdan PDF olarak da yazdırılır).
(function (root) {
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const TEXT = {
    tr: {
      title: 'Olay raporu', level: 'Seviye', score: 'Puan', spread: 'Yayılma', counts: (r) => `${r.correct} doğru, ${r.wrong} yanlış, ${r.missed} kaçırıldı`,
      timeline: 'Zaman çizelgesi', head: ['#', 'Kayıt saati', 'Uyarı', 'Karar', 'Doğrusu', 'Sonuç', 'MITRE ATT&CK'],
      next: 'Bir dahaki sefere', clean: 'Bütün kararlar doğru. Aynı senaryoyu bir üst seviyede dene.',
      actions: { isolate: 'İzole et', block: 'Engelle', ignore: 'Yok say' }, none: 'yok',
      outcomes: { correct: 'Doğru', wrong: 'Yanlış', missed: 'Kaçırıldı' }, fiction: 'Tüm olaylar ve veriler kurgudur.',
    },
    en: {
      title: 'Incident report', level: 'Level', score: 'Score', spread: 'Spread', counts: (r) => `${r.correct} correct, ${r.wrong} wrong, ${r.missed} missed`,
      timeline: 'Timeline', head: ['#', 'Log time', 'Alert', 'Decision', 'Right answer', 'Result', 'MITRE ATT&CK'],
      next: 'Next time', clean: 'Every decision was right. Try the same scenario one level up.',
      actions: { isolate: 'Isolate', block: 'Block', ignore: 'Ignore' }, none: 'none',
      outcomes: { correct: 'Correct', wrong: 'Wrong', missed: 'Missed' }, fiction: 'All events and data are fictional.',
    },
  };

  function exportHtml(report, { lang, scenario, level }) {
    const t = TEXT[lang] || TEXT.tr;
    const rows = report.results.map((r, i) => [
      i + 1, r.alert.logs[0].slice(0, 5), r.alert.title, r.action ? t.actions[r.action] : t.none,
      t.actions[r.alert.answer], t.outcomes[r.outcome], r.alert.mitre ? `${r.alert.mitre.id} ${r.alert.mitre.name}` : '–',
    ]);
    const lessons = report.results.filter((r) => r.outcome !== 'correct')
      .map((r) => `<li><b>${esc(r.alert.title)}:</b> ${esc(r.alert.why)}</li>`).join('');
    return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><title>${esc(t.title)} – ${esc(scenario)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:32px auto;padding:0 16px;color:#111}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:6px;text-align:left;vertical-align:top}th{background:#eee}</style></head><body>
<h1>${esc(t.title)}: ${esc(scenario)}</h1>
<p>${esc(t.level)}: ${esc(level)} · ${esc(t.score)}: ${report.score} · ${esc(t.spread)}: %${report.damage}<br>${esc(t.counts(report))}</p>
<h2>${esc(t.timeline)}</h2>
<table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<h2>${esc(t.next)}</h2>
${lessons ? `<ul>${lessons}</ul>` : `<p>${esc(t.clean)}</p>`}
<p><small>${esc(t.fiction)}</small></p>
</body></html>`;
  }

  const api = { exportHtml };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Report = api;
})(this);
