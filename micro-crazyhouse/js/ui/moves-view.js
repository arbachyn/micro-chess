/* Move list strip under the board. */
import { $, esc } from './dom.js';

export function renderMoves(records) {
  $('#moves').innerHTML = records.map((r, i) => i % 2 === 0
    ? `<span class="move-pair"><span class="move-number">${Math.floor(i / 2) + 1}.</span><span class="move-white">${esc(r)}</span>${records[i + 1] ? `<span class="move-black">${esc(records[i + 1])}</span>` : ''}</span>`
    : '').join('');
  $('#count').textContent = records.length ? `${Math.ceil(records.length / 2)} moves` : '';
}
