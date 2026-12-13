/* Promotion picker dialog. */
import { $ } from './dom.js';
import { pieceSvg, PIECE_COLORS } from '../pieces/index.js';
import { sound } from '../audio/sound.js';

export function showPromotion({ pieces, turn, onChoose }) {
  const choices = $('#promoChoices');
  choices.innerHTML = '';
  for (const p of pieces) {
    const b = document.createElement('button');
    b.innerHTML = pieceSvg(p);
    b.classList.add('promo-choice');
    b.style.color = PIECE_COLORS[turn];
    b.onclick = () => { hidePromotion(); onChoose(p); };
    choices.append(b);
  }
  $('#promotion').classList.add('open');
  sound();
}

export const hidePromotion = () => $('#promotion').classList.remove('open');
