/* Classical rules — movement, attacks, check, make/unmake of a plain move.
 * Used by EVERY variant (Micro, 960, King of the Hill, ...). Knows nothing about
 * drops, castling, pockets or any other variant-specific rule: those live in
 * variants/<name>/rules/ and plug in through engine/create-engine.js.
 *
 * Board is an array of rows: board[y][x], y = 0 is Black's back rank. */
import { color, type, KING_DIRS, ROOK_DIRS, BISHOP_DIRS, QUEEN_DIRS, KNIGHT_JUMPS } from './pieces.js';

export function createCoreRules({ width: W, height: H, promotionPieces }) {
  const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  const lastRank = c => (c === 'w' ? 0 : H - 1);

  function findKing(board, c) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (board[y][x] && type(board[y][x]) === 'k' && color(board[y][x]) === c) return { x, y };
    return null;
  }

  /** Is square (x,y) attacked by side `by`? Pawn attacks count even on empty squares. */
  function attacked(board, x, y, by) {
    const py = y + (by === 'w' ? 1 : -1);
    for (const dx of [-1, 1]) {
      if (inside(x + dx, py) && board[py][x + dx] && color(board[py][x + dx]) === by && type(board[py][x + dx]) === 'p') return true;
    }
    for (const [dx, dy] of QUEEN_DIRS) {
      let nx = x + dx, ny = y + dy, dist = 1;
      while (inside(nx, ny)) {
        const p = board[ny][nx];
        if (p) {
          if (color(p) === by) {
            const t = type(p);
            if (t === 'q' || (t === 'k' && dist === 1) || (t === 'r' && (dx === 0 || dy === 0)) || (t === 'b' && dx !== 0 && dy !== 0)) return true;
          }
          break;
        }
        nx += dx; ny += dy; dist++;
      }
    }
    for (const [dx, dy] of KNIGHT_JUMPS) {
      if (inside(x + dx, y + dy) && board[y + dy][x + dx] && color(board[y + dy][x + dx]) === by && type(board[y + dy][x + dx]) === 'n') return true;
    }
    return false;
  }

  function inCheck(board, c) {
    const k = findKing(board, c);
    return !!k && attacked(board, k.x, k.y, c === 'w' ? 'b' : 'w');
  }

  /** Pseudo-legal moves of the pieces on the board (may leave own king in check). */
  function pseudoMoves(board, c) {
    const out = [];
    // Returns true if a slider may keep going past the target square.
    const add = (x, y, nx, ny, promote = false) => {
      if (!inside(nx, ny)) return false;
      const t = board[ny][nx];
      if (t && (color(t) === c || type(t) === 'k')) return false; // own piece, or kings are never captured
      out.push({ from: { x, y }, to: { x: nx, y: ny }, promotion: promote ? promotionPieces.slice() : null });
      return !t;
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = board[y][x];
        if (!p || color(p) !== c) continue;
        const t = type(p);
        if (t === 'p') {
          const dy = c === 'w' ? -1 : 1, ny = y + dy, promotes = ny === lastRank(c);
          if (inside(x, ny) && !board[ny][x]) add(x, y, x, ny, promotes);
          for (const dx of [-1, 1]) {
            if (inside(x + dx, ny) && board[ny][x + dx] && color(board[ny][x + dx]) !== c) add(x, y, x + dx, ny, promotes);
          }
          continue;
        }
        if (t === 'n') {
          for (const [dx, dy] of KNIGHT_JUMPS) add(x, y, x + dx, y + dy);
          continue;
        }
        const dirs = t === 'k' ? KING_DIRS : t === 'r' ? ROOK_DIRS : t === 'b' ? BISHOP_DIRS : QUEEN_DIRS;
        for (const [dx, dy] of dirs) {
          let nx = x + dx, ny = y + dy;
          do {
            const keepGoing = add(x, y, nx, ny);
            if (t === 'k' || !keepGoing) break;
            nx += dx; ny += dy;
          } while (inside(nx, ny));
        }
      }
    }
    return out;
  }

  /** Apply a plain move (move.promotion = chosen piece letter or null). Returns an undo record. */
  function make(board, m) {
    const piece = board[m.from.y][m.from.x];
    const captured = board[m.to.y][m.to.x];
    const mover = color(piece);
    board[m.to.y][m.to.x] = m.promotion ? (mover === 'w' ? m.promotion.toUpperCase() : m.promotion) : piece;
    board[m.from.y][m.from.x] = null;
    return { captured, piece, from: m.from, to: m.to };
  }

  function unmake(board, u) {
    board[u.from.y][u.from.x] = u.piece;
    board[u.to.y][u.to.x] = u.captured;
  }

  /** Bare kings, or one lone minor piece: nobody can mate. */
  function insufficientMaterial(board) {
    const rest = board.flat().filter(p => p && type(p) !== 'k');
    return rest.length === 0 || (rest.length === 1 && ['b', 'n'].includes(type(rest[0])));
  }

  const isCapture = (board, m) => !!m.from && !!board[m.to.y][m.to.x];

  return { width: W, height: H, promotionPieces, inside, findKing, attacked, inCheck, pseudoMoves, make, unmake, insufficientMaterial, isCapture };
}
