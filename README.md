# Three skolappar from brainercise

brainercise (a Lovable project: four "brain training" stations behind accounts) rebuilt as three
apps in the skolappar family – static HTML/CSS/JS, no build step, no accounts, no server, no AI.
For åk 3–6.

| App | What it trains | Live | Lgr22 |
| --- | --- | --- | --- |
| **Mönsterverket** | finding a rule: figures in a row, number sequences, number machines, odd one out | https://monsterverket.shipholm.dev | MA.4-6.2.4, MA.4-6.6.1 |
| **Formlabbet** | spatial thinking: turn, mirror, count the cubes, fold a cube | https://formlabbet.shipholm.dev | MA.4-6.3.5, MA.4-6.3.1, MA.4-6.6.1 |
| **Minnesvalvet** | working memory and the tricks that help: blinking squares, digit codes, a picture that changes, calculation chains | https://minnesvalvet.shipholm.dev | SV.4-6.4.1, MA.4-6.1.7 |

Left out on purpose: Fokuspatrullen (attention) – it has no real home in Lgr22 – and the teacher
view with accounts and children's names; skolappar's class mode (`?klass=KOD`, through `kotten.js`)
gives a teacher the same picture without any personal data.

## Layout

- `_shared/core.js` – Skolappar's stations engine, unchanged from the catalogue's starter.
- `_shared/round.js` – the round the three apps share: an example first, then tasks that climb
  Nivå 1 (åk 3–4) → Nivå 2 (åk 5–6) → Kluring. Two first-try rights in a row = a level up; a task
  missed twice shows the solution, steps a level down and comes back later in the round; hints in
  three steps (Knuff, Metod, Ett steg på vägen); first try = ⭐, no hint = one more ⭐. Also the
  answer widgets (`choiceTask`, `numPad`) and the drawings (`shapeSVG`, `gridSVG`).
- `_shared/style.css` – the shared look (Kotten's corner top left is kept free).
- `<app>/app.js`, `meta.json`, `own.css`, `icon.svg` – what an app is made of. Everything else in
  the folder (`index.html`, `style.css`, `core.js`, `round.js`, the manifest, `curriculum.json`) is
  written by `python3 _shared/assemble.py`, so the folder is complete and can be served as it is.

A task is `{ level, why, hints: [3], render(host, ctx), check?(), done?(ok), retry?(), onHint?(k), auto(ok) }`.
`render` must start from a clean state: a missed task is rendered again later in the round.

## Change, try, publish

```bash
python3 _shared/assemble.py                    # after any change in _shared or an app's own files
python3 -m http.server 8770                    # then http://localhost:8770/<app>/
```

In the page's console, every station can be played through its own buttons:

```js
eval(await (await fetch('/_shared/playtest.js')).text());
await playAll((n, sid) => n % 3 === 1 ? false : n % 3 === 2 ? 'hint' : true)   // right, wrong twice, a hint
```

It reports the levels reached, the tallest page, and any task that did not close.

Publish (Shipholm, tenant of the owner; each app is a site on the shared server):

```bash
tar -czf site.tar.gz --exclude meta.json --exclude own.css -C <app> .
# upload_site(app) -> PUT the archive -> publish_site(app, upload_id, spa=false)
```

Raise `version` and `updated` in the app's `meta.json` with every change that goes live.
`_shared/card.sh <app>` makes `<app>/card.png` (the catalogue's card picture, from inside the game)
with headless Chrome while the local server runs.

## The catalogue (skolappar.org) – prepared, not sent

All three pass the catalogue's `check_app`. A submission (`submit_app`) needs a parent's first name
and e-mail and the terms accepted, so it waits for the owner.

| | Mönsterverket | Formlabbet | Minnesvalvet |
| --- | --- | --- | --- |
| Ålder | 3–6 | 3–6 | 3–6 |
| Typ | Öva | Öva | Öva |
| Ämne | Matematik | Matematik | Svenska, matematik |
| Beskrivning | Hitta regeln i figurer, talföljder och talmaskiner – och den som inte hör dit. | Vrid, spegla, räkna kuber och vik en kub – i tanken. | Minns rutor, koder och bilder – och lär dig knepen som gör det lättare. |
| Kortbild | `monsterverket/card.png` | `formlabbet/card.png` | `minnesvalvet/card.png` |
