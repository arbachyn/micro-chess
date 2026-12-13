/* Opponent strengths. Each level picks one move from `ctx`:
 *   { engine, pos, moves, evaluator, search }   (pos is a private copy, safe to mutate) */
import { type } from '../rules/pieces.js';

const randomOf = list => list[Math.random() * list.length | 0];
const CAPTURE_WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

const random = ({ moves }) => randomOf(moves);

// Takes the most valuable capture available, otherwise plays randomly.
function greedyCapture({ engine, pos, moves }) {
  const captures = moves.filter(m => engine.isCapture(pos, m));
  const worth = m => CAPTURE_WORTH[type(pos.board[m.to.y][m.to.x])];
  return captures.length ? captures.sort((a, z) => worth(z) - worth(a))[0] : randomOf(moves);
}

// Beginner: sees immediate material, but is noisy and sometimes plays a random move.
function beginner({ engine, pos, moves, evaluator }) {
  if (Math.random() < 0.3) return randomOf(moves);
  const mover = pos.turn;
  const scored = moves.map(m => {
    const undo = engine.make(pos, m);
    const score = evaluator.evaluate(pos, mover) + (Math.random() - 0.5) * 260;
    engine.unmake(pos, undo);
    return { m, score };
  }).sort((a, z) => z.score - a.score);
  const floor = scored[0].score - 100;
  return randomOf(scored.filter(x => x.score >= floor).slice(0, 4)).m;
}

const searchTo = depth => ({ pos, search }) => search.bestMove(pos, depth);

export const LEVELS = {
  1: { name: 'Random', pick: random },
  2: { name: 'Greedy', pick: greedyCapture },
  3: { name: 'Beginner', pick: beginner },
  4: { name: 'Search, 2 plies', pick: searchTo(2) },
  5: { name: 'Search, 4 plies', pick: searchTo(4) },
};
