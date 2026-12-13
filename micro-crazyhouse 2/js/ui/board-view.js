/* Board rendering. Stateless: draws what it is given, reports clicks through onSquare. */
import { fileLetter, rankLabel } from '../rules/notation.js';
import { pieceSvg } from '../pieces/index.js';
import { renderArrows } from './arrows.js';

/** Sizes the board grid from the variant (CSS reads --cols / --rows). */
export function applyBoardGeometry(engine) {
  document.documentElement.style.setProperty('--cols', engine.width);
  document.documentElement.style.setProperty('--rows', engine.height);
}

export function renderBoard({ boardEl, engine, position, flip, selected, legal, last, animateMove, captureEffect, arrows = [], onSquare }) {
  const { width: W, height: H, color, type } = engine;
  const board = position.board;
  boardEl.innerHTML = '';
  const cellW = boardEl.clientWidth / W, cellH = boardEl.clientHeight / H;
  const checkedKing = engine.inCheck(position) ? engine.findKing(position) : null;
  const sign = flip ? -1 : 1;

  for (let row = 0; row < H; row++) {
    for (let col = 0; col < W; col++) {
      const x = flip ? W - 1 - col : col, y = flip ? H - 1 - row : row, p = board[y][x];
      const isSelected = !!selected && selected.x === x && selected.y === y;
      const sq = document.createElement('button');
      sq.className = 'sq ' + ((x + y) % 2 ? 'dark' : '') + (isSelected ? ' selected' : '');
      if (last && ((last.from && last.from.x === x && last.from.y === y) || (last.to.x === x && last.to.y === y))) sq.classList.add('last');
      if (checkedKing && checkedKing.x === x && checkedKing.y === y) sq.classList.add('incheck');
      if (legal.some(m => m.to.x === x && m.to.y === y)) sq.classList.add(p ? 'capture-target' : 'target');
      sq.setAttribute('role', 'gridcell');
      sq.setAttribute('aria-label', fileLetter(x) + rankLabel(H, y) + (p ? ' ' + (color(p) === 'w' ? 'white ' : 'black ') + type(p) : ''));

      if (p) {
        const span = document.createElement('span');
        span.className = 'piece ' + (color(p) === 'w' ? 'white' : 'black') + ' piece-' + type(p) + (isSelected ? ' is-selected' : '');
        if (animateMove && animateMove.to.x === x && animateMove.to.y === y) {
          if (animateMove.drop) span.classList.add('drop-anim');
          else {
            span.classList.add('move-anim');
            span.style.setProperty('--move-x', ((animateMove.from.x - animateMove.to.x) * sign * cellW) + 'px');
            span.style.setProperty('--move-y', ((animateMove.from.y - animateMove.to.y) * sign * cellH) + 'px');
          }
        }
        span.innerHTML = pieceSvg(type(p));
        sq.append(span);
      }
      if (row === H - 1) {
        const tag = document.createElement('span');
        tag.className = 'coord-file';
        tag.textContent = fileLetter(x);
        sq.append(tag);
      }
      if (col === 0) {
        const tag = document.createElement('span');
        tag.className = 'coord-rank';
        tag.textContent = rankLabel(H, y);
        sq.append(tag);
      }
      if (captureEffect && captureEffect.x === x && captureEffect.y === y) {
        const puff = document.createElement('span');
        puff.className = 'capture-puff ' + captureEffect.side;
        sq.append(puff);
      }
      sq.onclick = () => onSquare(x, y);
      boardEl.append(sq);
    }
  }
  renderArrows(boardEl, arrows, { width: W, height: H, flip });
}
