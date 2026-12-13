/* Move lists: the strip under the board while playing, and the review list (clickable, with move quality). */
import { $, esc } from './dom.js';

function moveCell(text, ply, side, { moves, selectedPly, onSelect }) {
  if (!onSelect) return `<span class="move-${side}">${esc(text)}</span>`;
  const quality = moves[ply]?.quality;
  const flag = quality && quality !== 'best' && quality !== 'good' ? ` data-quality="${quality}"` : '';
  const active = selectedPly === ply + 1 ? ' active' : '';
  const label = quality ? ` aria-label="${esc(text)}, ${quality}"` : '';
  return `<button type="button" class="move-${side} move-choice${active}" data-ply="${ply}"${flag}${label}>${esc(text)}</button>`;
}

/** Fills `el` with numbered move pairs. With `onSelect`, every move becomes a button that selects its ply. */
export function renderMoves(el, records, { moves = [], selectedPly = -1, onSelect } = {}) {
  const options = { moves, selectedPly, onSelect };
  el.innerHTML = records.map((record, i) => i % 2 === 0
    ? `<span class="move-pair"><span class="move-number">${i / 2 + 1}.</span>${moveCell(record, i, 'white', options)}${records[i + 1] ? moveCell(records[i + 1], i + 1, 'black', options) : ''}</span>`
    : '').join('');
  if (onSelect) {
    el.querySelectorAll('[data-ply]').forEach(button => { button.onclick = () => onSelect(Number(button.dataset.ply) + 1); });
    el.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

export function renderMoveCount(records) {
  $('#count').textContent = records.length ? `${Math.ceil(records.length / 2)} moves` : '';
}
