'use strict';
// Formlabbet – the content. core.js (Skolappar's engine) and round.js (levels, hints, the round) stay as
// they are. Four stations and a mixed test: turn a figure in your head, build a mirror image, count the
// cubes of a building and fold a cube. Every task is made here, so no two rounds are the same.
const sample = (a, n) => shuffle(a).slice(0, n);
const keyOf = (cells) => cells.map(([r, c, v]) => `${r},${c}${v && v !== 1 ? v : ''}`).sort().join(' ');

/* ---------- figures made of squares ---------- */
// cells: [[row, col, colour?]]. norm moves the figure to the corner; turn is a quarter to the right.
const norm = (cells) => { const r0 = Math.min(...cells.map((p) => p[0])); const c0 = Math.min(...cells.map((p) => p[1])); return cells.map(([r, c, v]) => [r - r0, c - c0, v || 1]); };
const turn = (cells) => norm(cells.map(([r, c, v]) => [c, -r, v]));
const flip = (cells) => norm(cells.map(([r, c, v]) => [r, -c, v]));
const turns = (cells) => { const out = [norm(cells)]; for (let i = 0; i < 3; i++) out.push(turn(out[i])); return out; };
const sizeOf = (cells) => [Math.max(...cells.map((p) => p[0])) + 1, Math.max(...cells.map((p) => p[1])) + 1];
function grow(n, bound) {
  for (;;) {
    const cells = [[0, 0]]; const has = (r, c) => cells.some((p) => p[0] === r && p[1] === c);
    while (cells.length < n) { const [r, c] = pick(cells); const [dr, dc] = pick([[0, 1], [1, 0], [0, -1], [-1, 0]]); if (!has(r + dr, c + dc)) cells.push([r + dr, c + dc]); }
    const f = norm(cells); const [h, w] = sizeOf(f); if (h <= bound && w <= bound) return f;
  }
}
// the figure drawn in a square of `box` cells, centred
function figSVG(cells, box, cls = 'gridfig') {
  const [h, w] = sizeOf(cells); const g = Array.from({ length: box }, () => Array(box).fill(0));
  const r0 = Math.floor((box - h) / 2); const c0 = Math.floor((box - w) / 2);
  for (const [r, c, v] of cells) g[r + r0][c + c0] = v === 1 || !v ? 1 : v;
  return gridSVG(g, { cls });
}

/* ---------- 1. Vrid – which one is the same figure, turned? ---------- */
function vridFigure(level) {
  const bound = level === 1 ? 3 : 4; const n = level === 1 ? rnd(4, 5) : level === 2 ? rnd(5, 6) : rnd(6, 7);
  for (;;) {
    const f = grow(n, bound); if (level === 3) f[rnd(0, f.length - 1)][2] = 'orange';
    const T = turns(f); const keys = T.map(keyOf); const M = turns(flip(f)); const mkeys = M.map(keyOf);
    // it must look different after every turn, and its mirror image must not be one of its turns
    if (new Set(keys).size < 4 || mkeys.some((k) => keys.includes(k))) continue;
    const q = rnd(1, 3); const wrong = []; const seen = new Set(keys);
    const add = (cells, why) => { const k = keyOf(cells); if (!seen.has(k)) { seen.add(k); wrong.push({ cells, why }); } };
    for (const m of shuffle(M).slice(0, level === 1 ? 1 : 2)) add(m, 'Den är spegelvänd. Hur du än vrider den blir den aldrig samma figur.');
    for (let guard = 0; wrong.length < 3 && guard < 200; guard++) {
      // one square moved: the same number of squares, another figure
      const base = pick(T).map((p) => [...p]); const i = rnd(0, base.length - 1); const [r, c] = pick(base); const [dr, dc] = pick([[0, 1], [1, 0], [0, -1], [-1, 0]]);
      const spot = [r + dr, c + dc, base[i][2]]; base.splice(i, 1);
      if (base.some((p) => p[0] === spot[0] && p[1] === spot[1])) continue; base.push(spot);
      const moved = norm(base); const [h, w] = sizeOf(moved); if (h > bound || w > bound) continue;
      if (turns(moved).map(keyOf).some((k) => keys.includes(k) || mkeys.includes(k))) continue;
      add(moved, 'Räkna rutorna i varje arm – en ruta sitter på fel ställe.');
    }
    if (wrong.length === 3) return { f: T[0], right: T[q], q, wrong, bound };
  }
}
const TURN_NAME = { 1: 'ett kvarts varv åt höger', 2: 'ett halvt varv', 3: 'ett kvarts varv åt vänster' };
function vridTask(level) {
  const v = vridFigure(level); let ch;
  return { level, why: `Den rätta är figuren vriden <b>${TURN_NAME[v.q]}</b>. En spegelvänd figur går aldrig att vrida rätt.`,
    hints: ['Välj en del som sticker ut – en arm eller ett hörn – och följ den när figuren vrids.', 'Vrid i tanken ett kvarts varv i taget. Ligger armen åt samma håll runt figuren? Annars är den spegelvänd.', `Den rätta är vriden ${TURN_NAME[v.q]}.`],
    render(host, ctx) {
      host.append(el('p', 'question', 'Vilken är samma figur – bara vriden?'), el('div', 'stage one', figSVG(v.f, v.bound)));
      ch = choiceTask(host, [{ html: figSVG(v.right, v.bound), ok: true }, ...v.wrong.map((w) => ({ html: figSVG(w.cells, v.bound), why: w.why }))], ctx.submit, 'choices pics');
    },
    done() { ch.lock(); }, auto(ok) { ch.auto(ok); } };
}

/* ---------- 2. Spegla – build the mirror image by tapping squares ---------- */
function mirrorPuzzle(level) {
  const two = level === 3; const hw = level === 1 ? 3 : level === 2 ? 4 : 3; const hh = level === 1 ? rnd(3, 4) : level === 2 ? 4 : 3;
  const axis = two ? 'both' : level === 2 && Math.random() < 0.5 ? 'h' : 'v';
  const R = axis === 'v' ? hh : hh * 2; const C = axis === 'h' ? hw : hw * 2; const n = level === 1 ? rnd(4, 5) : level === 2 ? rnd(6, 7) : rnd(4, 5);
  const colours = level === 1 ? ['blå'] : ['blå', 'orange'];
  for (;;) {
    const given = new Map(); const side = Math.random() < 0.5 ? 0 : 1; // which half (or corner) is given
    while (given.size < n) { const r = rnd(0, hh - 1); const c = rnd(0, hw - 1); given.set(`${r},${c}`, pick(colours)); }
    const cols = [...given.keys()].map((k) => Number(k.split(',')[1])); const rows = [...given.keys()].map((k) => Number(k.split(',')[0]));
    // not everything in one line along the mirror, and the colours all used
    if (new Set(cols).size < 2 || new Set(rows).size < 2 || new Set(given.values()).size < colours.length) continue;
    // place the given part: side 0 = left/top (and top-left for two mirrors)
    const want = new Map(); const fixed = new Map();
    for (const [k, v] of given) {
      const [r, c] = k.split(',').map(Number);
      const gr = axis === 'v' ? r : side ? R - 1 - r : r; const gc = axis === 'h' ? c : side ? C - 1 - c : c;
      const g = axis === 'both' ? [side ? R - 1 - r : r, side ? C - 1 - c : c] : [gr, gc];
      fixed.set(`${g[0]},${g[1]}`, v);
      if (axis !== 'h') want.set(`${g[0]},${C - 1 - g[1]}`, v);
      if (axis !== 'v') want.set(`${R - 1 - g[0]},${g[1]}`, v);
      if (axis === 'both') want.set(`${R - 1 - g[0]},${C - 1 - g[1]}`, v);
    }
    const inGiven = (r, c) => (axis === 'v' ? (side ? c >= hw : c < hw) : axis === 'h' ? (side ? r >= hh : r < hh) : (side ? r >= hh && c >= hw : r < hh && c < hw));
    // "moved straight over" – the common mistake: the picture copied without swapping sides
    const copy = new Map();
    if (axis !== 'both') for (const [k, v] of fixed) { const [r, c] = k.split(',').map(Number); copy.set(axis === 'v' ? `${r},${(c + hw) % C}` : `${(r + hh) % R},${c}`, v); }
    const sameMap = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
    if (axis !== 'both' && sameMap(copy, want)) continue;
    return { R, C, axis, fixed, want, inGiven, colours, copy, sameMap };
  }
}
function speglaTask(level) {
  const m = mirrorPuzzle(level); const mine = new Map(); let board; let context;
  const lines = m.axis === 'both' ? 'båda spegellinjerna' : 'spegellinjen';
  const paint = () => {
    for (const b of board.querySelectorAll('button')) {
      const k = b.dataset.k; const v = m.fixed.get(k) || mine.get(k);
      b.style.background = v ? COLORS[v] : ''; b.classList.toggle('on', !!v); b.setAttribute('aria-label', `${m.fixed.has(k) ? 'given ' : ''}ruta ${v || 'tom'}`);
    }
  };
  return { level, checkLabel: 'Klar',
    why: m.axis === 'both' ? 'Bilden speglas i båda linjerna: först åt sidan, sedan nedåt. Varje ruta får tre spegelbilder.' : `Varje ruta hamnar lika långt från spegellinjen, på andra sidan. ${m.axis === 'v' ? 'Höger och vänster byter plats' : 'Upp och ner byter plats'}.`,
    hints: [`Varje ruta hamnar lika långt från ${lines} – fast på andra sidan.`, 'Börja med rutorna närmast linjen. De speglas till rutan precis intill, på andra sidan.', 'Jag har lagt en ruta åt dig – fortsätt därifrån.'],
    render(host, ctx) {
      context = ctx; mine.clear(); // a task that comes back starts empty
      host.append(el('p', 'question', m.axis === 'both' ? 'Spegla bilden i båda linjerna. Tryck på rutorna.' : `Bygg spegelbilden på andra sidan linjen. Tryck på rutorna${m.colours.length > 1 ? ' – ett tryck till byter färg' : ''}.`));
      board = el('div', `board ${m.axis}`); board.style.setProperty('--cols', m.C); board.style.setProperty('--rows', m.R);
      for (let r = 0; r < m.R; r++) for (let c = 0; c < m.C; c++) {
        const b = el('button', m.inGiven(r, c) ? 'cell given' : 'cell'); b.type = 'button'; b.dataset.k = `${r},${c}`; b.disabled = m.inGiven(r, c);
        b.onclick = () => { if (board.classList.contains('locked')) return; const k = b.dataset.k; const now = mine.get(k); const i = now ? m.colours.indexOf(now) + 1 : 0;
          if (i >= m.colours.length) mine.delete(k); else mine.set(k, m.colours[i]); ctx.tone(now ? 330 : 520, 0.06, 0.07); paint(); };
        board.append(b);
      }
      const wrap = el('div', 'stage'); wrap.append(board); host.append(wrap); paint();
    },
    check() {
      if (!mine.size) return { msg: 'Tryck på rutorna på andra sidan linjen först.' };
      const keys = new Set([...m.want.keys(), ...mine.keys()]); const off = [...keys].filter((k) => m.want.get(k) !== mine.get(k)).length;
      if (!off) return { ok: true };
      if (m.axis !== 'both' && m.sameMap(mine, m.copy)) return { ok: false, msg: 'Du har flyttat bilden rakt över. I en spegel byter sidorna plats: det som är närmast linjen här är närmast linjen där också.' };
      return { ok: false, msg: `${off} ${off === 1 ? 'ruta stämmer' : 'rutor stämmer'} inte än.` };
    },
    onHint(k) { if (k === 3) { const miss = [...m.want].find(([key, v]) => mine.get(key) !== v); if (miss) { mine.set(miss[0], miss[1]); paint(); } } },
    done() { mine.clear(); for (const [k, v] of m.want) mine.set(k, v); paint(); board.classList.add('locked'); },
    auto(ok) { mine.clear(); for (const [k, v] of m.want) mine.set(k, v); if (!ok) mine.delete([...m.want.keys()][0]); paint(); context.check(); } };
}

/* ---------- 3. Bygget – buildings of cubes, drawn from a corner ---------- */
// h[x][y] is the height of the stack at (x, y). On the picture +x runs down to the right, +y down to the left.
const topSeen = (h, x, y) => {
  const at = (i, j) => (h[i] && h[i][j]) || 0; const z = at(x, y); let left = true; let right = true;
  for (let k = 0; k < 4; k++) {
    if (k && at(x + k, y + k) >= z + k) { left = false; right = false; }
    if (at(x + k, y + k + 1) >= z + k + 1) left = false;
    if (at(x + k + 1, y + k) >= z + k + 1) right = false;
  }
  return (left ? 1 : 0) + (right ? 1 : 0); // how many halves of the top (or of the floor square) can be seen
};
function building(level) {
  const X = level === 1 ? pick([2, 3]) : 3; const Y = level === 1 ? 2 : 3; const top = level === 1 ? 2 : 3;
  for (;;) {
    const h = Array.from({ length: X }, () => Array.from({ length: Y }, () => (Math.random() < 0.2 ? 0 : rnd(1, top))));
    const sum = h.flat().reduce((a, b) => a + b, 0); const stacks = h.flat().filter(Boolean).length;
    if (stacks < 3 || sum < (level === 1 ? 4 : 9) || sum > (level === 1 ? 8 : 16)) continue;
    // every stack must show its top (the whole of it on level 1, half is enough later), and every empty square some floor
    let fine = true; let hidden = 0;
    for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) { const s = topSeen(h, x, y); if (s < (level === 1 ? 2 : 1)) fine = false; if (s < 2) hidden++; }
    if (!fine || (level > 1 && !hidden)) continue;
    return { h, X, Y, sum, stacks, max: Math.max(...h.flat()) };
  }
}
function isoSVG(b, { labels = false, cls = 'iso' } = {}) {
  const a = 26; const d = 15; const c = 30; const P = (x, y, z) => [(x - y) * a, (x + y) * d - z * c];
  const pts = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  let out = '';
  // the floor, so that an empty square reads as empty
  for (let x = 0; x < b.X; x++) for (let y = 0; y < b.Y; y++) out += `<polygon points="${pts([P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0)])}" fill="#eef1f6" stroke="#c9cfdb" stroke-width="1"/>`;
  const order = []; for (let x = 0; x < b.X; x++) for (let y = 0; y < b.Y; y++) for (let z = 0; z < b.h[x][y]; z++) order.push([x, y, z]);
  order.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[2] - q[2]);
  for (const [x, y, z] of order) {
    out += `<polygon points="${pts([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])}" fill="#f8dc9a" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
      + `<polygon points="${pts([P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z)])}" fill="#e6ad55" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
      + `<polygon points="${pts([P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z)])}" fill="#c98a36" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  const x0 = -b.Y * a - 6; const x1 = b.X * a + 6; const y0 = -b.max * c - 6; const y1 = (b.X + b.Y) * d + (labels ? 26 : 6);
  if (labels) {
    const [fx, fy] = P(b.X / 2, b.Y, 0); const [sx, sy] = P(b.X, b.Y / 2, 0);
    out += `<text x="${fx - 14}" y="${fy + 20}" text-anchor="end" font-size="11" font-weight="700" fill="${INK}">framifrån ↗</text><text x="${sx + 14}" y="${sy + 20}" font-size="11" font-weight="700" fill="${INK}">↖ från sidan</text>`;
  }
  const pad = labels ? 46 : 0;
  return `<svg class="${cls}" viewBox="${x0 - pad} ${y0} ${x1 - x0 + 2 * pad} ${y1 - y0}" role="img" aria-label="ett bygge av kuber">${out}</svg>`;
}
// the building seen from straight ahead, as columns of squares
const frontView = (b) => Array.from({ length: b.X }, (_, x) => Math.max(...b.h[x]));
const sideView = (b) => Array.from({ length: b.Y }, (_, i) => Math.max(...b.h.map((col) => col[b.Y - 1 - i])));
const viewSVG = (colsH, max) => gridSVG(Array.from({ length: max }, (_, r) => colsH.map((n) => (n >= max - r ? 'orange' : 0))), { cls: 'gridfig view' });
const mapHTML = (b) => `<figure class="planbox"><table class="plan">${Array.from({ length: b.Y }, (_, y) => `<tr>${Array.from({ length: b.X }, (_, x) => `<td${b.h[x][y] ? '' : ' class="none"'}>${b.h[x][y]}</td>`).join('')}</tr>`).join('')}</table><figcaption>Uppifrån: kuber i varje stapel</figcaption></figure>`;
function byggeTask(level) {
  for (;;) {
    const b = building(level);
    if (level < 3) {
      let pad; let context; let stage;
      return { level, why: `Räkna stapel för stapel: ${b.h.flat().filter(Boolean).join(' + ')} = <b>${b.sum}</b> kuber. Bilden bredvid visar bygget uppifrån.`,
        hints: ['Räkna stapel för stapel i stället för kub för kub.', 'Varje stapel går hela vägen ner till golvet – också bakom de andra. Inga kuber svävar.', `Bygget har ${b.stacks} staplar. Den högsta är ${b.max} kuber hög.`],
        render(host, ctx) { context = ctx; host.append(el('p', 'question', 'Hur många kuber är bygget gjort av?'), stage = el('div', 'stage one', isoSVG(b))); pad = numPad(host, { label: 'Kuber:', max: 2 }); },
        check() { const v = pad.value(); if (v === null) return { msg: 'Skriv ett tal med knapparna först.' }; if (v === b.sum) return { ok: true };
          return { ok: false, msg: v < b.sum ? 'Det finns fler. Några kuber göms bakom och under andra.' : 'Så många är det inte. Kanske räknade du någon kub två gånger?' }; },
        done() { pad.lock(); stage.insertAdjacentHTML('beforeend', mapHTML(b)); }, auto(ok) { pad.set(ok ? b.sum : b.sum + 1); context.check(); } };
    }
    // Kluring: which picture shows the building from straight ahead (or from the side)?
    const front = Math.random() < 0.5; const right = front ? frontView(b) : sideView(b); const other = front ? sideView(b) : frontView(b);
    const key = (v) => v.join(''); const seen = new Set([key(right)]); const wrong = [];
    const add = (v, why) => { if (v.length && !seen.has(key(v)) && wrong.length < 3) { seen.add(key(v)); wrong.push({ v, why }); } };
    add([...right].reverse(), 'Den är spegelvänd: höger och vänster har bytt plats.');
    add(other, `Så ser bygget ut ${front ? 'från sidan' : 'framifrån'} – inte ${front ? 'framifrån' : 'från sidan'}.`);
    for (let g = 0; wrong.length < 3 && g < 60; g++) { const v = [...right]; const i = rnd(0, v.length - 1); v[i] += pick([-1, 1]); if (v[i] >= 1 && v[i] <= 3) add(v, 'En stapel har fel höjd. Den högsta stapeln i varje rad bestämmer.'); }
    if (wrong.length < 3 || key(right) === key([...right].reverse())) continue;
    let ch; let stage;
    return { level, why: `${front ? 'Framifrån' : 'Från sidan'} ser man bara den högsta stapeln i varje rad: ${right.join(', ')}. Bilden bredvid visar bygget uppifrån.`,
      hints: [`Ställ dig i tanken där pilen ${front ? '”framifrån”' : '”från sidan”'} står och titta rakt in mot bygget.`, 'Staplar som står bakom varandra smälter ihop. Bara den högsta i varje rad syns.', `Längst till vänster ser du en stapel som är ${right[0]} ${right[0] === 1 ? 'kub' : 'kuber'} hög.`],
      render(host, ctx) {
        host.append(el('p', 'question', `Hur ser bygget ut rakt ${front ? 'framifrån' : 'från sidan'}?`), stage = el('div', 'stage one', isoSVG(b, { labels: true })));
        ch = choiceTask(host, [{ html: viewSVG(right, 3), ok: true }, ...wrong.map((w) => ({ html: viewSVG(w.v, 3), why: w.why }))], ctx.submit, 'choices pics');
      },
      done() { ch.lock(); stage.insertAdjacentHTML('beforeend', mapHTML(b)); }, auto(ok) { ch.auto(ok); } };
  }
}

/* ---------- 4. Vik kuben – nets ---------- */
// Roll a cube over the squares: which side of the cube lands on which square? Six different sides = a net.
function fold(cells) {
  const K = (r, c) => `${r},${c}`; const set = new Set(cells.map(([r, c]) => K(r, c))); const face = new Map();
  const roll = { e: (o) => ({ ...o, d: o.e, u: o.w, e: o.u, w: o.d }), w: (o) => ({ ...o, d: o.w, u: o.e, w: o.u, e: o.d }), s: (o) => ({ ...o, d: o.s, u: o.n, s: o.u, n: o.d }), n: (o) => ({ ...o, d: o.n, u: o.s, n: o.u, s: o.d }) };
  const step = { e: [0, 1], w: [0, -1], s: [1, 0], n: [-1, 0] };
  const queue = [[cells[0][0], cells[0][1], { d: 'botten', u: 'lock', n: 'N', s: 'S', e: 'Ö', w: 'V' }]]; face.set(K(cells[0][0], cells[0][1]), 'botten');
  while (queue.length) {
    const [r, c, o] = queue.shift();
    for (const dir of 'ewsn') { const [dr, dc] = step[dir]; const k = K(r + dr, c + dc); if (!set.has(k) || face.has(k)) continue; const no = roll[dir](o); face.set(k, no.d); queue.push([r + dr, c + dc, no]); }
  }
  const sides = [...face.values()]; const clash = sides.find((s, i) => sides.indexOf(s) !== i);
  return { face, net: new Set(sides).size === 6, clash: clash ? [...face].filter(([, s]) => s === clash).map(([k]) => k) : [] };
}
const OPP = { botten: 'lock', lock: 'botten', N: 'S', S: 'N', Ö: 'V', V: 'Ö' };
const has2x2 = (cells) => { const s = new Set(cells.map(([r, c]) => `${r},${c}`)); return cells.some(([r, c]) => s.has(`${r + 1},${c}`) && s.has(`${r},${c + 1}`) && s.has(`${r + 1},${c + 1}`)); };
const longRow = (cells) => Math.max(...sizeOf(cells)) >= 5;
function hexomino(wantNet, plain) {
  for (;;) { const f = grow(6, 4); const res = fold(f); if (res.net !== wantNet) continue; if (!wantNet && plain !== undefined && (has2x2(f) || longRow(f)) !== plain) continue; return f; }
}
const netSVG = (cells, marks = {}) => {
  const [h, w] = sizeOf(cells); const u = 20; let out = '';
  for (const [r, c] of cells) { const m = marks[`${r},${c}`]; out += `<rect x="${c * u + 1}" y="${r * u + 1}" width="${u - 2}" height="${u - 2}" rx="3" fill="${m === 'bad' ? '#f8dfd4' : '#f8dc9a'}" stroke="${INK}" stroke-width="1.6"/>`; }
  return `<svg class="gridfig net" viewBox="-4 -4 ${4 * u + 8} ${4 * u + 8}" role="img" aria-label="en utvikt form med sex rutor"><g transform="translate(${(4 - w) * u / 2} ${(4 - h) * u / 2})">${out}</g></svg>`;
};
function vikTask(level) {
  if (level === 2) {
    // tap the square that ends up opposite the star
    const cells = hexomino(true); const res = fold(cells); const star = pick(cells); const sk0 = `${star[0]},${star[1]}`; const opp = [...res.face].find(([, s]) => s === OPP[res.face.get(sk0)])[0];
    const [h, w] = sizeOf(cells); let board; let context; let closed = false;
    const touching = (k) => { const [r, c] = k.split(',').map(Number); return Math.abs(r - star[0]) + Math.abs(c - star[1]) === 1; };
    return { level, why: 'Rutor som sitter ihop blir grannar på kuben. I en rak rad hamnar varannan ruta mittemot varandra – hoppa över en.',
      hints: ['Rutor som sitter ihop med ★ blir grannar på kuben – aldrig mittemot.', 'I en rak rad hamnar varannan ruta mittemot varandra: hoppa över en.', 'Tänk att ★ är botten. Vik upp väggarna runt om. Vilken ruta blir locket?'],
      render(host, ctx) {
        context = ctx; closed = false; host.append(el('p', 'question', 'Vik ihop formen till en kub. Vilken ruta hamnar mittemot ★? Tryck på den.'));
        board = el('div', 'board netboard'); board.style.setProperty('--cols', w); board.style.setProperty('--rows', h);
        for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
          const k = `${r},${c}`; if (!res.face.has(k)) { board.append(el('span', 'hole')); continue; }
          const b = el('button', k === sk0 ? 'cell face star' : 'cell face', k === sk0 ? '★' : ''); b.type = 'button'; b.dataset.k = k; b.disabled = k === sk0; b.setAttribute('aria-label', k === sk0 ? 'rutan med stjärnan' : 'ruta');
          b.onclick = () => { if (closed || b.classList.contains('wrong')) return;
            if (k === opp) { b.classList.add('right'); b.textContent = '✓'; ctx.submit({ ok: true }); } else { b.classList.add('wrong'); b.textContent = '✗'; ctx.submit({ ok: false, msg: touching(k) ? 'Den rutan sitter ihop med ★ – de blir grannar, inte motsatta.' : 'Den hamnar bredvid ★ när kuben viks ihop.' }); } };
          board.append(b);
        }
        const wrap = el('div', 'stage'); wrap.append(board); host.append(wrap);
      },
      done() { closed = true; const b = board.querySelector(`[data-k="${opp}"]`); b.classList.add('right'); b.textContent = '✓'; },
      auto(ok) { const pickB = ok ? board.querySelector(`[data-k="${opp}"]`) : [...board.querySelectorAll('button.face:not(.star):not(.wrong)')].find((x) => x.dataset.k !== opp); pickB.click(); } };
  }
  // level 1: which one folds into a cube? Kluring: which one does not?
  const not = level === 3; let ch;
  const key = (f) => turns(f).concat(turns(flip(f))).map(keyOf).sort()[0];
  const figs = []; const seen = new Set();
  const take = (f) => { const k = key(f); if (seen.has(k)) return false; seen.add(k); figs.push(f); return true; };
  while (figs.length < 1) take(hexomino(!not, not ? false : undefined));
  while (figs.length < 4) take(hexomino(not, not ? undefined : Math.random() < 0.7));
  const odd = figs[0]; const res = fold(odd); const marks = Object.fromEntries(res.clash.map((k) => [k, 'bad']));
  const whyNot = (f) => (has2x2(f) ? 'Fyra rutor i en fyrkant går inte att vika runt ett hörn.' : longRow(f) ? 'Fem eller sex rutor i rad blir för många väggar – någon hamnar ovanpå en annan.' : 'Två av rutorna hamnar på samma sida av kuben.');
  return { level,
    why: not ? `I den som inte går hamnar två rutor på samma sida av kuben, och en sida blir utan. ${netSVG(odd, marks)}` : 'En kub har sex sidor: botten, lock och fyra väggar. Varje ruta måste få en egen sida.',
    hints: ['En kub har sex sidor: botten, lock och fyra väggar. Varje ruta ska bli en egen sida.', 'Fyra rutor i en fyrkant (2 × 2) går aldrig att vika till en kub. Fem i rad går inte heller.', not ? 'Tre av dem går att vika. Leta efter den där två rutor skulle hamna på samma sida.' : 'Tänk att en ruta är botten. Går det att vika upp fyra väggar och ett lock av resten?'],
    render(host, ctx) {
      host.append(el('p', 'question', not ? 'Tre går att vika till en kub. Vilken går <u>inte</u>?' : 'Vilken går att vika ihop till en kub?'));
      ch = choiceTask(host, figs.map((f, i) => ({ html: netSVG(f), ok: i === 0, why: not ? 'Den går att vika till en kub.' : whyNot(f) })), ctx.submit, 'choices pics');
    },
    done() { ch.lock(); }, auto(ok) { ch.auto(ok); } };
}

/* ---------- the app ---------- */
const MAKERS = [vridTask, speglaTask, byggeTask, vikTask];
thinkingApp({ id: 'formlabbet',
  stations: [
    { id: 'vrid', glyph: '↻', name: 'Vrid', sub: 'samma figur – åt ett annat håll', n: 6, make: vridTask,
      intro: '<p><b>Prova först.</b> Vrid figuren och spegla den. En vriden figur är fortfarande samma figur. En spegelvänd är en annan – hur du än vrider den blir den aldrig som den första.</p>',
      demo(host) {
        let f = norm([[0, 0], [1, 0], [2, 0], [2, 1]]); const start = f; const box = el('div', 'card'); const fig = el('div', 'stage one'); const say = el('p', 'note', 'Det här är figuren.');
        const draw = () => { fig.innerHTML = figSVG(f, 3); }; const row = el('div', 'row');
        const btn = (label, fn, text) => { const b = el('button', 'secondary', label); b.type = 'button'; b.onclick = () => { f = fn(f); draw(); const sameAs = turns(start).map(keyOf).includes(keyOf(f)); say.textContent = sameAs ? `${text} Den är fortfarande samma figur.` : `${text} Nu är den spegelvänd – en annan figur.`; }; row.append(b); };
        btn('↻ Vrid', turn, 'Vriden ett kvarts varv.'); btn('⇋ Spegla', flip, 'Speglad.'); box.append(fig, row, say); host.append(box); draw();
      },
      learned: 'vrida en figur i tanken och skilja en vriden figur från en spegelvänd (Lgr22: geometriska objekt och deras inbördes relationer).' },
    { id: 'spegla', glyph: '▌┊▐', name: 'Spegla', sub: 'bygg spegelbilden', n: 6, make: speglaTask,
      intro: '<p><b>Exempel först.</b> Den röda linjen är en spegel. Varje ruta på ena sidan har en spegelbild på andra sidan – lika långt från linjen.</p><p>Du bygger spegelbilden själv genom att trycka på rutorna. I kluringarna finns två speglar på en gång.</p>',
      demo(host) { const g = [['blå', 0, 0, 0, 0, 'blå'], ['blå', 'blå', 0, 0, 'blå', 'blå'], [0, 0, 'blå', 'blå', 0, 0]]; host.append(el('div', 'stage one', gridSVG(g, { axis: 'v', cls: 'gridfig wide' }))); },
      learned: 'konstruera en spegelbild och se var symmetrilinjen går (Lgr22: symmetri i planet och hur symmetri kan konstrueras).' },
    { id: 'bygge', glyph: '⬢', name: 'Bygget', sub: 'hur många kuber – också de som inte syns?', n: 6, make: byggeTask,
      intro: '<p><b>Exempel först.</b> Bygget står på golvet och inga kuber svävar: under varje kub finns en kub till, eller golvet. Därför kan man räkna också de kuber som göms bakom andra.</p><p>Räkna stapel för stapel: 2 + 1 + 3 + 1 = <b>7</b> kuber.</p>',
      demo(host) { const b = { h: [[2, 1], [3, 1]], X: 2, Y: 2, max: 3 }; const box = el('div', 'stage'); box.innerHTML = isoSVG(b) + mapHTML(b); host.append(box); },
      learned: 'läsa en bild av ett tredimensionellt bygge, räkna det som inte syns och se bygget från ett annat håll (Lgr22: tredimensionella objekt och deras egenskaper).' },
    { id: 'vik', glyph: '✚', name: 'Vik kuben', sub: 'vilken form blir en kub?', n: 6, make: vikTask,
      intro: '<p><b>Prova först.</b> Den här formen går att vika till en kub. Tryck på en ruta, så ser du vilken ruta som hamnar <b>mittemot</b> den på kuben.</p><p>Lägg märke till: rutor som sitter ihop blir aldrig motsatta. I en rak rad är det varannan.</p>',
      demo(host) {
        const cells = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [3, 1]]; const res = fold(cells); const board = el('div', 'board netboard'); board.style.setProperty('--cols', 3); board.style.setProperty('--rows', 4);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const k = `${r},${c}`; if (!res.face.has(k)) { board.append(el('span', 'hole')); continue; }
          const b = el('button', 'cell face'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', 'ruta');
          b.onclick = () => { for (const x of board.querySelectorAll('button')) { x.className = 'cell face'; x.textContent = ''; } b.classList.add('star'); b.textContent = '★';
            const o = board.querySelector(`[data-k="${[...res.face].find(([, s]) => s === OPP[res.face.get(k)])[0]}"]`); o.classList.add('right'); o.textContent = 'mittemot'; };
          board.append(b); }
        const wrap = el('div', 'stage'); wrap.append(board); host.append(wrap);
      },
      learned: 'se hur en platt form viks till en kub och vilka sidor som möts (Lgr22: konstruktion av geometriska objekt).' },
  ],
  mixed: { id: 'prov', glyph: 'Σ', name: 'Blandat prov', sub: 'åtta uppgifter från alla stationer', n: 8, make: (level, S) => MAKERS[S.i % 4](level, S),
    intro: '<p>Åtta uppgifter, två från varje station. Nivån klättrar när du svarar rätt på första försöket – ända upp till <b>Kluring</b>.</p><p>Ta en ledtråd när du kör fast. Det är så man lär sig.</p>',
    learned: 'vrida, spegla och vika figurer i tanken och läsa bilder av tredimensionella byggen (Lgr22: geometri).' },
});
