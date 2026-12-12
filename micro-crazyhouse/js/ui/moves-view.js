/* Move list strip under the board. */
import { $, esc } from './dom.js';

export function renderMoves(records, { analysis = false, moves = [], selectedPly = -1, onSelect } = {}) {
  $('#moves').innerHTML = records.map((r, i) => i % 2 === 0
    ? `<span class="move-pair"><span class="move-number">${Math.floor(i / 2) + 1}.</span>${moveButton(r, i, 'move-white', moves, selectedPly, analysis)}${records[i + 1] ? moveButton(records[i + 1], i + 1, 'move-black', moves, selectedPly, analysis) : ''}</span>`
    : '').join('');
  $('#count').textContent = records.length ? `${Math.ceil(records.length / 2)} moves` : '';

  if (analysis && onSelect) {
    $('#moves').querySelectorAll('[data-ply]').forEach(button => {
      button.onclick = () => onSelect(Number(button.dataset.ply) + 1);
    });
  }
}

function moveButton(text, ply, sideClass, analysis, selectedPly, isAnalysis) {
  const item = analysis[ply] || {};
  const quality = item.quality || '';
  const active = selectedPly === ply + 1 ? ' active' : '';
  const qualityClass = quality ? ` quality-${quality}` : '';
  const label = quality ? ` aria-label="${esc(text)}, ${quality}" title="${quality}"` : '';
  if (!isAnalysis) return `<span class="${sideClass}">${esc(text)}</span>`;
  return `<button type="button" class="${sideClass} move-choice${active}${qualityClass}" data-ply="${ply}"${label}>${esc(text)}${quality ? `<small>${quality}</small>` : ''}</button>`;
}
