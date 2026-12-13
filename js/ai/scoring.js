/* Scores → what a person reads: win chance, mate distance, move accuracy and quality.
 * Pure helpers shared by the analysis (worker) and the review UI. Scores are centipawns
 * (100 = one pawn); mate scores come from search.js as ±(MATE_SCORE + remaining depth). */
import { MATE_SCORE } from './search.js';

const MATE_THRESHOLD = MATE_SCORE - 1000;
const WIN_CHANCE_SLOPE = 0.00368208;
// Win-chance points lost by a move before it counts as the given quality (best first).
const QUALITY_STEPS = [['blunder', 15], ['mistake', 10], ['inaccuracy', 5]];
const BEST_LOSS = 0.5;

export const isMate = score => Math.abs(score) >= MATE_THRESHOLD;

/** Moves (not plies) until mate, for a score found by a search of `depth` plies from the root. */
export const mateIn = (score, depth) => Math.max(1, Math.ceil((depth - (Math.abs(score) - MATE_SCORE)) / 2));

/** Chance of winning, 0–100, for the side the score favours when positive. */
export const winPercent = score => (isMate(score)
  ? (score > 0 ? 100 : 0)
  : 50 + 50 * (2 / (1 + Math.exp(-WIN_CHANCE_SLOPE * score)) - 1));

/** 0–100: how close a move came to the best one, from the win chance it lost. */
export const moveAccuracy = loss => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

export function qualityFor(loss) {
  if (loss <= BEST_LOSS) return 'best';
  const step = QUALITY_STEPS.find(([, min]) => loss >= min);
  return step ? step[0] : 'good';
}

/** "+1.4", "−0.3", "M3", "−M2", or the result for a finished game. `mate` = moves to mate, 0 = already mated.
 *  `compact` drops the decimal from big scores ("+12") for narrow places like the eval bar. */
export function formatScore({ score, mate }, { compact = false } = {}) {
  if (mate === 0) return score > 0 ? '1–0' : '0–1';
  if (mate) return (score > 0 ? 'M' : '−M') + mate;
  const pawns = (Math.abs(score) / 100).toFixed(compact && Math.abs(score) >= 1000 ? 0 : 1);
  return score > 0 ? '+' + pawns : score < 0 && pawns !== '0.0' ? '−' + pawns : '0.0';
}
