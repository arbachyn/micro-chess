/* Game analysis: evaluates every position of a game and judges every move played.
 * Variant-independent (engine + evaluator only), runs in the worker or offline.
 * All scores in the result are from White's point of view. */
import { createAi } from './index.js';
import { MATE_SCORE } from './search.js';
import { isMate, mateIn, winPercent, moveAccuracy, qualityFor } from './scoring.js';

export const ANALYSIS_DEPTH = 4;
const LINES_PER_POSITION = 3;

const whiteView = (score, turn) => (turn === 'w' ? score : -score);

function describeScore(score, depth) {
  return { score, mate: isMate(score) ? mateIn(score, depth) : null };
}

/** Evaluation of one position plus the engine's best lines. */
function frameFor(engine, position, report, depth) {
  const { turn } = position;
  if (!report.best) {
    const mated = engine.inCheck(position);
    const score = mated ? whiteView(-MATE_SCORE, turn) : 0;
    return { score, mate: mated ? 0 : null, win: winPercent(score), best: null, lines: [] };
  }
  const lines = report.lines.slice(0, LINES_PER_POSITION)
    .map(line => ({ move: line.move, ...describeScore(whiteView(line.score, turn), depth) }));
  return { ...lines[0], win: winPercent(lines[0].score), best: lines[0].move, lines };
}

/** How much win chance the move played gave away compared with the best move. */
function judgeMove(engine, report, move, side) {
  const key = engine.moveKey(move);
  const played = report.lines.find(line => engine.moveKey(line.move) === key);
  const loss = Math.max(0, winPercent(report.best.score) - winPercent(played.score));
  return { side, loss, quality: qualityFor(loss), accuracy: moveAccuracy(loss) };
}

function summarize(judged) {
  const summary = {};
  for (const side of ['w', 'b']) {
    const own = judged.filter(m => m.side === side);
    const counts = {};
    own.forEach(m => { counts[m.quality] = (counts[m.quality] || 0) + 1; });
    summary[side] = { accuracy: own.length ? own.reduce((sum, m) => sum + m.accuracy, 0) / own.length : null, counts };
  }
  return summary;
}

/** `positions[i]` is the position before `moves[i]` (one extra final position). Returns replay-ready data. */
export function analyzeGame(engine, positions, moves, { depth = ANALYSIS_DEPTH, onProgress } = {}) {
  const ai = createAi(engine);
  const frames = [], judged = [];
  positions.forEach((snapshot, ply) => {
    const position = engine.clonePosition(snapshot);
    const report = ai.analyze(position, { depth, quiet: true });
    frames.push(frameFor(engine, position, report, depth));
    if (ply < moves.length) judged.push(judgeMove(engine, report, moves[ply], position.turn));
    onProgress?.(ply + 1, positions.length);
  });
  return { depth, frames, moves: judged, summary: summarize(judged) };
}
