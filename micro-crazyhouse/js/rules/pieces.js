/* Classical rules — piece basics shared by every variant.
 * Pieces are letters: uppercase = white, lowercase = black. Empty square = null. */

export const color = p => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
export const type = p => p && p.toLowerCase();
export const opponent = c => (c === 'w' ? 'b' : 'w');
export const cloneBoard = board => board.map(row => row.slice());

// Direction/jump order is kept stable: move order feeds AI move ordering.
export const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
export const QUEEN_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];
export const KING_DIRS = QUEEN_DIRS;
export const KNIGHT_JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
