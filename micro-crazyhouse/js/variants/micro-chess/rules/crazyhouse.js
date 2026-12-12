/* Micro Chess extra rule — Crazyhouse: a captured piece goes to the capturer's
 * hand and can later be dropped on any empty square instead of making a move.
 * Pawns cannot be dropped on the promotion rank. Captured promoted pieces keep
 * their promoted type (no revert to pawn). */
import { color, type } from '../../../rules/pieces.js';
import { squareName } from '../../../rules/notation.js';

const RESERVE_TYPES = ['p', 'n', 'b', 'r', 'q'];
const emptyHand = () => ({ p: 0, n: 0, b: 0, r: 0, q: 0 });

export function crazyhouse({ width: W, height: H }) {
  return {
    name: 'crazyhouse',

    init(pos) { pos.pockets = { w: emptyHand(), b: emptyHand() }; },
    clone(src, dst) { dst.pockets = JSON.parse(JSON.stringify(src.pockets)); },

    pseudoMoves(pos, out) {
      const c = pos.turn, hand = pos.pockets[c], promotionRank = c === 'w' ? 0 : H - 1;
      for (const t of RESERVE_TYPES) {
        if (!(hand[t] > 0)) continue;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++)
            if (!pos.board[y][x] && !(t === 'p' && y === promotionRank)) out.push({ drop: true, piece: t, to: { x, y }, promotion: null });
      }
    },

    make(pos, m) {
      if (!m.drop) return null;
      const c = pos.turn, piece = c === 'w' ? m.piece.toUpperCase() : m.piece;
      pos.pockets[c][m.piece]--;
      pos.board[m.to.y][m.to.x] = piece;
      return { drop: true, piece, to: m.to, pocketType: m.piece, pocketColor: c };
    },

    unmake(pos, u) {
      pos.board[u.to.y][u.to.x] = null;
      pos.pockets[u.pocketColor][u.pocketType]++;
    },

    // A capture (never a king) feeds the capturer's hand.
    afterMake(pos, m, u) {
      if (u.drop || !u.captured || type(u.captured) === 'k') return;
      u.pocket = { color: color(u.piece), type: type(u.captured) };
      pos.pockets[u.pocket.color][u.pocket.type]++;
    },
    beforeUnmake(pos, u) {
      if (u.pocket) pos.pockets[u.pocket.color][u.pocket.type]--;
    },

    key: pos => ['w', 'b'].map(c => RESERVE_TYPES.map(t => pos.pockets[c][t] || 0).join('')).join('/'),

    // With pieces in hand, a lone minor piece is no longer a dead draw.
    preventsInsufficient: pos => ['w', 'b'].some(c => RESERVE_TYPES.some(t => pos.pockets[c][t])),

    notate(pos, m) {
      if (!m.drop) return undefined;
      return m.piece.toUpperCase() + '@' + squareName(H, m.to.x, m.to.y) + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
    },
  };
}
