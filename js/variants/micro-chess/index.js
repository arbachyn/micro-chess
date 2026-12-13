/* Variant: Micro Chess — 4×5 board, one of each piece, Crazyhouse drops. */
import { crazyhouse } from './rules/crazyhouse.js';

export default {
  id: 'micro-chess',
  name: 'Micro Crazyhouse',
  width: 4,
  height: 5,
  promotionPieces: ['q', 'r', 'b', 'n'],
  initialBoard: () => [
    ['k', 'n', 'b', 'r'],
    ['p', null, null, null],
    [null, null, null, null],
    [null, null, null, 'P'],
    ['R', 'B', 'N', 'K'],
  ],
  rules: [crazyhouse],      // extra rules, in addition to the classical core
  evaluator: 'material',    // AI evaluation (see ai/evaluation/)
};
