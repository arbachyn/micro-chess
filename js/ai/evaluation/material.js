/* Evaluator: material + pawn advancement + minor-piece centralization + pieces in hand.
 * Score is from `side`'s point of view (positive = good for `side`). */
import { color, type } from '../../rules/pieces.js';

const VALUES = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };
const HAND_WEIGHT = 0.8;

export function createMaterialEvaluator(engine) {
  const { width: W, height: H } = engine;
  const center = (W - 1) / 2;

  function evaluate(pos, side) {
    const board = pos.board;
    let s = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = board[y][x];
        if (!p) continue;
        const c = color(p), t = type(p), sign = c === side ? 1 : -1;
        const advance = c === 'w' ? H - 1 - y : y;
        s += sign * VALUES[t];
        if (t === 'p') s += sign * advance * 9;
        if (t === 'n' || t === 'b') s += sign * (W / 2 - Math.abs(center - x)) * 4;
      }
    }
    if (pos.pockets) {
      for (const c of ['w', 'b'])
        for (const t of ['p', 'n', 'b', 'r', 'q']) s += (c === side ? 1 : -1) * pos.pockets[c][t] * VALUES[t] * HAND_WEIGHT;
    }
    return s;
  }

  return { id: 'material', values: VALUES, evaluate };
}
