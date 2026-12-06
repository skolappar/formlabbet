#!/usr/bin/env python3
"""Write each app's complete folder from the shared files and its own app.js + meta.json.

The apps have no build step: what is in <app>/ is what is served. This script only keeps the three
apps in step – the shared engine, the shared look and the start screen – when one of those changes.
Usage: python3 _shared/assemble.py            (all apps beside _shared that have a meta.json)
"""
import json
import pathlib
import shutil

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SHARED = ["core.js", "round.js", "kotten-jublar.svg"]

PAGE = """<!doctype html>
<html lang="sv">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="{brand}">
  <!-- The revision: raise both with every change that goes live; the start screen shows them (core.js) -->
  <meta name="skolappar:version" content="{version}">
  <meta name="skolappar:updated" content="{updated}">
  <link rel="icon" href="icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="icon.svg">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="stylesheet" href="style.css">
  <!-- Skolappar's snippet: anonymous counts of how the app is used, for its maker. Remove the line to opt out. -->
  <script src="https://www.skolappar.org/kotten.js" defer></script>
</head>
<body>
  <main id="app" class="app">
    <!-- Top left is Kotten's (Skolappar's home button): the bar starts to the right of it (style.css, .bar) -->
    <header class="bar">
      <button class="back" id="back" type="button" hidden aria-label="Tillbaka till stationerna">‹ Stationer</button>
      <span class="score" id="score" aria-live="polite">⭐ 0</span>
      <button class="icon" id="sound" type="button" aria-label="Ljud på" aria-pressed="true">🔊</button>
    </header>

    <!-- Start: the stations (app.js fills them in) and, closed, the part for the adult -->
    <section class="screen" id="home">
      <h1>{title}</h1>
      <p class="lead">{lead}</p>
      <div class="stations" id="stations"></div>
      <p class="note">{note}</p>
      <p class="facts">{facts}</p>
      <details class="adult">
        <summary>För dig som är vuxen</summary>
{adult}
        <p>Samma tänkande, tre appar: {family}.</p>
        <p>Inga konton, ingen reklam, inga uppgifter om barn. Stjärnor, nivåer och ljudval sparas bara på den här enheten.</p>
        <p>Version {version} · uppdaterad {updated}</p>
      </details>
      <p class="version" id="version"></p>
    </section>
  </main>
  <script src="core.js"></script>
  <script src="round.js"></script>
  <script src="app.js"></script>
</body>
</html>
"""

NOTE = ("Varje station börjar på nivå 1 (åk 3–4) och klättrar till nivå 2 (åk 5–6) och <b>Kluring</b>. "
        "Ledtrådar finns i tre steg – klarar du dig utan får du en extra stjärna. Inga klockor.")

FAMILY = {"monsterverket": "Mönsterverket (mönster och regler)", "formlabbet": "Formlabbet (rumsuppfattning)",
          "minnesvalvet": "Minnesvalvet (arbetsminne)"}


def assemble(app: pathlib.Path) -> None:
    meta = json.loads((app / "meta.json").read_text())
    for name in SHARED:
        shutil.copyfile(HERE / name, app / name)
    colours = ":root {{ --bg:{bg}; --ink:{ink}; --brand:{brand}; --accent:{accent}; }}\n".format(**meta)
    own = (app / "own.css").read_text() if (app / "own.css").exists() else ""
    (app / "style.css").write_text((HERE / "style.css").read_text() + "\n/* the app's own */\n" + own + colours)
    family = ", ".join(f"<b>{v}</b>" if k == app.name else v for k, v in FAMILY.items())
    adult = "\n".join(f"        <p>{p}</p>" for p in meta["adult"])
    meta.setdefault("note", NOTE)
    (app / "index.html").write_text(PAGE.format(adult=adult, family=family, **{k: v for k, v in meta.items() if k != "adult"}))
    (app / "manifest.webmanifest").write_text(json.dumps({
        "name": meta["title"], "short_name": meta["title"], "start_url": "./", "display": "standalone",
        "background_color": meta["bg"], "theme_color": meta["brand"], "lang": "sv",
        "icons": [{"src": "icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any maskable"}]},
        ensure_ascii=False) + "\n")
    (app / "curriculum.json").write_text(json.dumps(meta["curriculum"]) + "\n")
    print("assembled", app.name)


if __name__ == "__main__":
    for d in sorted(ROOT.iterdir()):
        if (d / "meta.json").exists():
            assemble(d)
