/* Classical rules — square names and move notation (SAN-lite, no +/# marks). */
import { type } from './pieces.js';

const FILES = 'abcdefghijklmnopqrstuvwxyz';
export const fileLetter = x => FILES[x];
export const rankLabel = (height, y) => String(height - y);
export const squareName = (height, x, y) => fileLetter(x) + rankLabel(height, y);

/** Notation of a plain move, computed BEFORE it is played. */
export function notatePlain(height, board, m) {
  const piece = board[m.from.y][m.from.x];
  const capture = !!board[m.to.y][m.to.x];
  return (type(piece) !== 'p' ? type(piece).toUpperCase() : '')
    + (capture && type(piece) === 'p' ? fileLetter(m.from.x) : '')
    + (capture ? 'x' : '')
    + squareName(height, m.to.x, m.to.y)
    + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
}
