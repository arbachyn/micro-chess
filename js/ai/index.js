/* AI facade — one place to ask "what would you play?" and "how good is this position?".
 * No DOM, no Worker: use it directly (e.g. for game analysis) or through ai/client.js. */
import { createEvaluator } from './evaluation/index.js';
import { createSearch } from './search.js';
import { LEVELS } from './levels.js';

export function createAi(engine, { evaluator } = {}) {
  const ev = evaluator || createEvaluator(engine.variant.evaluator || 'material', engine);
  const search = createSearch(engine, ev);

  return {
    evaluator: ev,

    /** Move for the side to move at the given opponent level (1–5), or null if there is none. */
    chooseMove(position, level) {
      const pos = engine.clonePosition(position);
      const moves = engine.legalMoves(pos);
      if (!moves.length) return null;
      const policy = LEVELS[level] || LEVELS[5];
      return policy.pick({ engine, pos, moves, evaluator: ev, search });
    },

    /** Ranked analysis: every legal move with its score (side to move's view), best first. */
    analyze(position, { depth = 3, quiet = false } = {}) {
      const pos = engine.clonePosition(position);
      const lines = search.scoreMoves(pos, depth, { quiet }).sort((a, z) => z.score - a.score);
      return { side: position.turn, depth, best: lines[0] || null, lines };
    },

    /** Static evaluation of a position from `side`'s point of view. */
    evaluate: (position, side = position.turn) => ev.evaluate(position, side),
  };
}
