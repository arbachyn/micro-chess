/* Move arrows drawn over the board (engine suggestions in the game review).
 * Geometry is in board squares, so the overlay scales with the board. Knight moves bend
 * like on chess.com; drops show the piece to place as a ghost on its target square. */
import { pieceSvg, PIECE_COLORS } from '../pieces/index.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BODY_WIDTH = 0.17, HEAD_LENGTH = 0.42, HEAD_WIDTH = 0.5, TAIL_GAP = 0.2, TIP_GAP = 0.1;

const svgEl = (name, attrs = {}) => {
  const el = document.createElementNS(SVG_NS, name);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
};
const toward = (from, to, distance) => {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: from.x + (to.x - from.x) / length * distance, y: from.y + (to.y - from.y) / length * distance };
};
const isKnightStep = (a, b) => Math.abs(Math.abs(a.x - b.x) * Math.abs(a.y - b.y) - 2) < 1e-6;

/** Points of the arrow's path in squares: straight, or bent once for knight moves. */
function arrowPath(from, to) {
  if (!isKnightStep(from, to)) return [toward(from, to, TAIL_GAP), to];
  const bend = Math.abs(to.y - from.y) > Math.abs(to.x - from.x) ? { x: from.x, y: to.y } : { x: to.x, y: from.y };
  return [toward(from, bend, TAIL_GAP), bend, to];
}

function arrowShape(points, kind) {
  const end = points[points.length - 1], before = points[points.length - 2];
  const head = toward(end, before, TIP_GAP + HEAD_LENGTH);   // where the body meets the head
  const apex = toward(before, end, Math.hypot(end.x - before.x, end.y - before.y) - TIP_GAP);
  const side = { x: -(end.y - before.y), y: end.x - before.x };
  const sideLength = Math.hypot(side.x, side.y) || 1;
  const half = HEAD_WIDTH / 2;
  const corner = sign => `${head.x + sign * side.x / sideLength * half},${head.y + sign * side.y / sideLength * half}`;
  const bodyPoints = [...points.slice(0, -1), head].map(p => `${p.x},${p.y}`);

  const group = svgEl('g', { class: `board-arrow arrow-${kind}`, filter: 'url(#arrow-shadow)' });
  group.append(
    svgEl('polyline', { class: 'arrow-body', points: bodyPoints.join(' '), 'stroke-width': BODY_WIDTH }),
    svgEl('polygon', { class: 'arrow-head', points: `${apex.x},${apex.y} ${corner(1)} ${corner(-1)}` }),
  );
  return group;
}

function dropShape(move, side, kind) {
  const group = svgEl('g', { class: `board-arrow arrow-${kind}`, filter: 'url(#arrow-shadow)' });
  const center = { x: move.to.x + 0.5, y: move.to.y + 0.5 };
  group.append(svgEl('circle', { class: 'arrow-ring', cx: center.x, cy: center.y, r: 0.4, 'stroke-width': 0.07 }));
  const holder = document.createElement('div');
  holder.innerHTML = pieceSvg(move.piece);
  const ghost = holder.firstElementChild;
  ghost.setAttribute('x', move.to.x + 0.16);
  ghost.setAttribute('y', move.to.y + 0.16);
  ghost.setAttribute('width', 0.68);
  ghost.setAttribute('height', 0.68);
  ghost.setAttribute('class', 'arrow-ghost');
  ghost.style.color = PIECE_COLORS[side];
  group.append(ghost);
  return group;
}

/** arrows: [{ move, side, kind }]. Replaces any overlay already on the board. */
export function renderArrows(boardEl, arrows, { width, height, flip }) {
  boardEl.querySelector('.board-arrows')?.remove();
  if (!arrows.length) return;
  const place = square => ({ x: (flip ? width - 1 - square.x : square.x) + 0.5, y: (flip ? height - 1 - square.y : square.y) + 0.5 });
  const overlay = svgEl('svg', { class: 'board-arrows', viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
  const defs = svgEl('defs');
  const shadow = svgEl('filter', { id: 'arrow-shadow', x: '-20%', y: '-20%', width: '140%', height: '140%' });
  shadow.append(svgEl('feDropShadow', { dx: 0, dy: 0.03, stdDeviation: 0.035, 'flood-color': '#1a0933', 'flood-opacity': 0.5 }));
  defs.append(shadow);
  overlay.append(defs);
  for (const { move, side, kind = 'best' } of arrows) {
    if (move.drop || !move.from) {
      const flipped = { ...move, to: { x: flip ? width - 1 - move.to.x : move.to.x, y: flip ? height - 1 - move.to.y : move.to.y } };
      overlay.append(dropShape(flipped, side, kind));
    } else overlay.append(arrowShape(arrowPath(place(move.from), place(move.to)), kind));
  }
  boardEl.append(overlay);
}
