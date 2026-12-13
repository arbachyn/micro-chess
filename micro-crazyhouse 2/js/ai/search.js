/* Search — minimax with alpha-beta over any engine + evaluator pair.
 * Pure and synchronous: usable for playing, for analysis, or in a worker.
 * Scores are from the point of view of the side that is to move in `pos`. */
import { type } from '../rules/pieces.js';

export const MATE_SCORE = 100000;
const QUIESCE_PLIES = 6;

export function createSearch(engine, evaluator) {
  const { values } = evaluator;

  function moveScore(pos, m) {
    if (m.drop) return 60 + values[m.piece];
    const target = pos.board[m.to.y][m.to.x];
    return target ? 1000 + values[type(target)] * 10 : 0;
  }
  const ordered = (pos, moves) => moves.slice().sort((a, z) => moveScore(pos, z) - moveScore(pos, a));

  /** Plays out captures only, so the static score is never taken in the middle of an exchange. */
  function quiesce(pos, side, alpha, beta, plies) {
    const maximizing = pos.turn === side;
    let best = evaluator.evaluate(pos, side);
    if (plies === 0) return best;
    if (maximizing) { if (best >= beta) return best; alpha = Math.max(alpha, best); }
    else { if (best <= alpha) return best; beta = Math.min(beta, best); }
    const captures = engine.legalMoves(pos).filter(m => engine.isCapture(pos, m));
    for (const m of ordered(pos, captures)) {
      const undo = engine.make(pos, m);
      const v = quiesce(pos, side, alpha, beta, plies - 1);
      engine.unmake(pos, undo);
      if (maximizing) { best = Math.max(best, v); alpha = Math.max(alpha, best); }
      else { best = Math.min(best, v); beta = Math.min(beta, best); }
      if (beta <= alpha) break;
    }
    return best;
  }

  function search(pos, side, depth, alpha, beta, quiet = false) {
    const moves = engine.legalMoves(pos);
    const turn = pos.turn;
    if (!moves.length) return engine.inCheck(pos, turn) ? (turn === side ? -MATE_SCORE - depth : MATE_SCORE + depth) : 0;
    if (depth === 0) return quiet ? quiesce(pos, side, alpha, beta, QUIESCE_PLIES) : evaluator.evaluate(pos, side);
    const maximizing = turn === side;
    let best = maximizing ? -Infinity : Infinity;
    for (const m of ordered(pos, moves)) {
      const undo = engine.make(pos, m);
      const v = search(pos, side, depth - 1, alpha, beta, quiet);
      engine.unmake(pos, undo);
      if (maximizing) { best = Math.max(best, v); alpha = Math.max(alpha, best); }
      else { best = Math.min(best, v); beta = Math.min(beta, best); }
      if (beta <= alpha) break;
    }
    return best;
  }

  /** Exact score of every legal move at `depth` plies, in search order. Mutates `pos` temporarily.
   *  `quiet: true` settles captures at the horizon (slower, steadier — used for analysis). */
  function scoreMoves(pos, depth, { quiet = false } = {}) {
    const mover = pos.turn;
    return ordered(pos, engine.legalMoves(pos)).map(move => {
      const undo = engine.make(pos, move);
      const score = search(pos, mover, depth - 1, -Infinity, Infinity, quiet);
      engine.unmake(pos, undo);
      return { move, score };
    });
  }

  /** Best move at `depth` plies (first best in search order), or null if none. */
  function bestMove(pos, depth) {
    let best = -Infinity, chosen = null;
    for (const { move, score } of scoreMoves(pos, depth)) {
      if (chosen === null || score > best) { best = score; chosen = move; }
    }
    return chosen;
  }

  return { search, scoreMoves, bestMove };
}
