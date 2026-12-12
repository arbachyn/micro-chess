/* Search — minimax with alpha-beta over any engine + evaluator pair.
 * Pure and synchronous: usable for playing, for analysis, or in a worker.
 * Scores are from the point of view of the side that is to move in `pos`. */
import { type } from '../rules/pieces.js';

export function createSearch(engine, evaluator) {
  const { values } = evaluator;

  function moveScore(pos, m) {
    if (m.drop) return 60 + values[m.piece];
    const target = pos.board[m.to.y][m.to.x];
    return target ? 1000 + values[type(target)] * 10 : 0;
  }
  const ordered = (pos, moves) => moves.slice().sort((a, z) => moveScore(pos, z) - moveScore(pos, a));

  function search(pos, side, depth, alpha, beta) {
    const moves = engine.legalMoves(pos);
    const turn = pos.turn;
    if (!moves.length) return engine.inCheck(pos, turn) ? (turn === side ? -100000 - depth : 100000 + depth) : 0;
    if (depth === 0) return evaluator.evaluate(pos, side);
    const maximizing = turn === side;
    let best = maximizing ? -Infinity : Infinity;
    for (const m of ordered(pos, moves)) {
      const undo = engine.make(pos, m);
      const v = search(pos, side, depth - 1, alpha, beta);
      engine.unmake(pos, undo);
      if (maximizing) { best = Math.max(best, v); alpha = Math.max(alpha, best); }
      else { best = Math.min(best, v); beta = Math.min(beta, best); }
      if (beta <= alpha) break;
    }
    return best;
  }

  /** Exact score of every legal move at `depth` plies, in search order. Mutates `pos` temporarily. */
  function scoreMoves(pos, depth) {
    const mover = pos.turn;
    return ordered(pos, engine.legalMoves(pos)).map(move => {
      const undo = engine.make(pos, move);
      const score = search(pos, mover, depth - 1, -Infinity, Infinity);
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
