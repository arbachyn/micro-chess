/* Board rendering. Stateless: draws what it is given, reports clicks through onSquare. */
import { fileLetter, rankLabel } from '../rules/notation.js';
import { pieceSvg } from '../pieces/index.js';

export function renderBoard({ boardEl, engine, position, flip, selected, legal, last, animateMove, captureEffect, analysisMove, onSquare }) {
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
  if (analysisMove) drawAnalysisMove(boardEl, analysisMove, W, H, flip, cellW, cellH);
}

function drawAnalysisMove(boardEl, move, width, height, flip, cellW, cellH) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.classList.add('analysis-arrow-layer');
  svg.setAttribute('viewBox', `0 0 ${boardEl.clientWidth} ${boardEl.clientHeight}`);
  svg.setAttribute('aria-hidden', 'true');
  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', 'analysis-arrowhead');
  marker.setAttribute('markerWidth', '8');
  marker.setAttribute('markerHeight', '8');
  marker.setAttribute('refX', '6');
  marker.setAttribute('refY', '4');
  marker.setAttribute('orient', 'auto');
  const head = document.createElementNS(ns, 'path');
  head.setAttribute('d', 'M0,0 L8,4 L0,8 Z');
  head.setAttribute('class', 'analysis-arrowhead');
  marker.append(head);
  defs.append(marker);
  svg.append(defs);

  const point = square => ({
    x: ((flip ? width - 1 - square.x : square.x) + 0.5) * cellW,
    y: ((flip ? height - 1 - square.y : square.y) + 0.5) * cellH,
  });
  const target = point(move.to);
  if (move.drop || !move.from) {
    const ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', target.x);
    ring.setAttribute('cy', target.y);
    ring.setAttribute('r', Math.min(cellW, cellH) * 0.3);
    ring.setAttribute('class', 'analysis-drop-target');
    svg.append(ring);
  } else {
    const start = point(move.from);
    const dx = target.x - start.x, dy = target.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const inset = Math.min(cellW, cellH) * 0.27;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', start.x + dx / length * inset);
    line.setAttribute('y1', start.y + dy / length * inset);
    line.setAttribute('x2', target.x - dx / length * inset);
    line.setAttribute('y2', target.y - dy / length * inset);
    line.setAttribute('class', 'analysis-move-arrow');
    line.setAttribute('marker-end', 'url(#analysis-arrowhead)');
    svg.append(line);
  }
  boardEl.append(svg);
}
