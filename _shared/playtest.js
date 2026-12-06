// Plays every station of an app through its own buttons, for checking – not part of any app.
// In the page: eval(await (await fetch('/_shared/playtest.js')).text()); await playAll((n, sid) => true)
// pattern(n, sid) -> true (answer right), false (wrong twice), 'hint' (take a hint, then right)
window.playAll = async (pattern, only) => {
  const res = {};
  const sids = [...document.querySelectorAll('[data-go]')].map((b) => b.dataset.go).filter((s) => document.getElementById(s + '-play') && (!only || only.includes(s)));
  for (const sid of sids) {
    document.querySelector(`[data-go="${sid}"]`).click();
    if (!document.getElementById(sid + '-intro').hidden) document.getElementById(sid + '-go').click();
    const play = document.getElementById(sid + '-play'); const next = document.getElementById(sid + '-next');
    const levels = []; let n = 0; const errs = []; let tallest = 0;
    while (!play.hidden && n < 40) {
      const t = window.__task; levels.push(t.level + (t.again ? 'r' : ''));
      const how = pattern(n, sid);
      try {
        if (how === 'hint') { document.getElementById(sid + '-hint').click(); await t.auto(true); } else { await t.auto(how); if (!how && next.hidden) await t.auto(false); }
      } catch (e) { errs.push(`${n}: ${e}`); }
      if (next.hidden) { errs.push(`not closed at ${n}, level ${t.level}`); break; }
      if (document.documentElement.scrollWidth > innerWidth + 1) errs.push(`sideways scroll at ${n}`);
      tallest = Math.max(tallest, document.documentElement.scrollHeight);
      if (!t.why || /undefined|NaN|\[object/.test(document.getElementById(sid + '-fb').textContent + t.hints.join(' '))) errs.push(`bad text at ${n}: ${document.getElementById(sid + '-fb').textContent.slice(0, 80)}`);
      next.click(); n++;
    }
    res[sid] = { n, levels: levels.join(' '), tallest, result: document.getElementById(sid + '-result').textContent.replace(/\s+/g, ' ').slice(0, 70), errs };
    document.getElementById('back').click();
  }
  return res;
};
