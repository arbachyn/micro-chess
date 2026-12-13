/* Evaluation graph: White's win chance over the whole game. Click or drag to jump to a position. */
const SVG_NS = 'http://www.w3.org/2000/svg';
const MARKED = new Set(['mistake', 'blunder']);

export function createEvalGraph(el, onSelect) {
  let count = 0;   // number of positions drawn

  const xPercent = ply => (count > 1 ? ply / (count - 1) * 100 : 0);
  const select = event => {
    if (count < 2) return;
    const { left, width } = el.getBoundingClientRect();
    onSelect(Math.round(Math.min(1, Math.max(0, (event.clientX - left) / width)) * (count - 1)));
  };
  el.onpointerdown = event => { el.setPointerCapture(event.pointerId); select(event); };
  el.onpointermove = event => { if (el.hasPointerCapture(event.pointerId)) select(event); };

  /** Draws the curve for `frames` and marks the mistakes found in `moves` (pass null while analysing). */
  function draw(frames, moves = []) {
    count = frames ? frames.length : 0;
    el.classList.toggle('is-empty', count < 2);
    if (count < 2) { el.innerHTML = ''; return; }
    const last = count - 1;
    const points = frames.map((frame, i) => `${i},${100 - frame.win}`);
    const marks = moves.map((move, i) => (MARKED.has(move.quality)
      ? `<i class="graph-mark" data-quality="${move.quality}" style="left:${xPercent(i + 1)}%;top:${100 - frames[i + 1].win}%"></i>` : '')).join('');
    el.innerHTML = `<svg viewBox="0 0 ${last} 100" preserveAspectRatio="none" aria-hidden="true">`
      + `<path class="graph-area" d="M0,100 L${points.join(' L')} L${last},100 Z"/>`
      + `<line class="graph-mid" x1="0" x2="${last}" y1="50" y2="50"/>`
      + `<polyline class="graph-line" points="${points.join(' ')}"/></svg>${marks}<i class="graph-cursor"></i>`;
  }

  function setPly(ply) {
    const cursor = el.querySelector('.graph-cursor');
    if (cursor) cursor.style.left = xPercent(ply) + '%';
  }

  return { draw, setPly };
}
