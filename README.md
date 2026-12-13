# Micro Crazyhouse

4×5 chess with Crazyhouse drops. Plain HTML/CSS/ES modules — no build step.

## Run
- **Online:** GitHub Pages (Settings → Pages → deploy from branch). Share the link.
- **Locally:** modules need a server: `python3 -m http.server` then open `http://localhost:8000`
  (or VS Code "Live Server"). Double-clicking `index.html` will not work.
- **Tests:** `node tests/run.mjs` (or open `index.html?test` and read the console).

## Structure
```
index.html            markup only
css/                  one file per area; load order in index.html matters (responsive.css last)
js/
  main.js             boot: variant → engine → app
  rules/              CLASSICAL rules shared by every variant (movement, check, mate, stalemate, notation)
  variants/
    index.js          variant registry
    micro-chess/      one folder per variant
      index.js        board size, start position, promotion pieces, list of extra rules, evaluator
      rules/          extra rules that belong to this variant (crazyhouse.js)
  engine/             composes rules/ + a variant's extra rules into one engine
  ai/                 evaluation/ (pluggable), search.js, levels.js, index.js (facade), analysis.js (whole-game review),
                      scoring.js (win chance, accuracy, move quality, score text), worker.js, client.js
  game/game.js        one game: replay positions, history, notation, repetition, result (no UI)
  ui/                 app.js (controller) + views + modals; review.js (review state), analysis-view.js (sidebar,
                      eval bar), eval-graph.js, arrows.js (board arrows), moves-view.js
  pieces/             piece sets (classic.js) + side colors
  audio/sound.js      sound (unchanged)
tests/                engine + AI tests
```

## Feature switches
`js/config.js` — `FEATURES.gameReview` is **off** for now: the review button and the game-over "Analyze game" button
show an "under construction" banner. Set it to `true` to turn the review (eval bar, sidebar, arrows) back on.

## Extending
- **New variant:** `js/variants/<name>/index.js` (copy micro-chess), register in `variants/index.js`.
  Extra rules (castling, double pawn step, king-of-the-hill, ...) go in that variant's `rules/` as a
  *rule module*; the hooks are documented at the top of `engine/create-engine.js`.
- **New evaluator:** add a file in `ai/evaluation/`, register it in its `index.js`, set `evaluator` in the variant.
- **New piece set:** add `pieces/<name>.js` (`{ id, name, svg(type) }`), register in `pieces/index.js`.
- **Game analysis:** `analyzeGame(engine, positions, moves)` (ai/analysis.js) returns, for every position, the score
  (White's view, centipawns or mate), win chance and best lines, and for every move its quality
  (best / good / inaccuracy / mistake / blunder), accuracy, plus per-side accuracy. `createAi(engine).analyze(position, { depth })`
  ranks every legal move of one position. Both work for any variant. Quality thresholds live in `ai/scoring.js`.
- **Board size:** the board and layout read `--cols` / `--rows` from the variant, so other sizes fit automatically.
