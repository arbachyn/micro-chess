/* Classical rules — how a game ends. Variants may add their own end
 * conditions through a rule module's `outcome(pos)` hook (checked first). */
import { opponent } from './pieces.js';

/** Result after a move was played, or null if the game goes on.
 *  `engine` is the composed engine, `repetitions` = times this position has occurred. */
export function classicOutcome(engine, pos, repetitions) {
  const mover = opponent(pos.turn);
  if (!engine.legalMoves(pos).length) {
    return engine.inCheck(pos, pos.turn) ? { type: 'checkmate', winner: mover } : { type: 'stalemate' };
  }
  if (engine.isInsufficient(pos)) return { type: 'insufficient' };
  if (repetitions >= 3) return { type: 'repetition' };
  return null;
}

export function describeOutcome(result) {
  switch (result.type) {
    case 'checkmate': return (result.winner === 'w' ? 'White' : 'Black') + ' wins by checkmate';
    case 'stalemate': return 'Draw by stalemate';
    case 'insufficient': return 'Draw by insufficient material';
    case 'repetition': return 'Draw by threefold repetition';
    default: return result.text || 'Game over';
  }
}
