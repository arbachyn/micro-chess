/* The two "hands" (captured pieces) beside the board. Only the side to move can pick a piece. */
import { $ } from './dom.js';
import { pieceSvg, PIECE_COLORS } from '../pieces/index.js';

const HAND_ORDER = ['q', 'r', 'b', 'n', 'p'];

export function renderHands({ pockets, turn, selectedDrop, onPick }) {
  for (const c of ['w', 'b']) {
    const rail = $('#' + (c === 'w' ? 'whiteHand' : 'blackHand'));
    rail.innerHTML = '';
    if (!pockets) continue;
    const marker = document.createElement('span');
    marker.className = 'hand-side';
    marker.title = (c === 'w' ? 'White' : 'Black') + ' hand';
    rail.append(marker);

    const hand = pockets[c];
    const total = Object.values(hand).reduce((sum, n) => sum + n, 0);
    if (!total) {
      const empty = document.createElement('span');
      empty.className = 'hand-empty';
      empty.textContent = '0';
      empty.title = 'No captured pieces';
      rail.append(empty);
    }
    for (const t of HAND_ORDER) {
      if (!hand[t]) continue;
      const owned = c === turn;
      const piece = document.createElement(owned ? 'button' : 'span');
      piece.className = 'hand-piece' + (owned ? ' active' : '') + (owned && selectedDrop === t ? ' selected' : '');
      piece.style.color = PIECE_COLORS[c];
      piece.title = (owned ? 'Drop ' : '') + t.toUpperCase() + ' ×' + hand[t];
      piece.innerHTML = pieceSvg(t) + '<span class="hand-count">' + hand[t] + '</span>';
      if (owned) piece.onclick = () => onPick(t);
      rail.append(piece);
    }
  }
}
