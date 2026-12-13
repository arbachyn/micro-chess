/* "Under construction" banner shown where an unfinished feature would open. */
import { $ } from './dom.js';

const VISIBLE_MS = 3500;
let hideTimer = null;

const hide = () => { clearTimeout(hideTimer); $('#constructionBanner').hidden = true; };

export function initConstructionBanner() {
  $('#constructionBanner').onclick = hide;
  $('#constructionClose').onclick = hide;
}

export function showConstructionBanner() {
  clearTimeout(hideTimer);
  $('#constructionBanner').hidden = false;
  hideTimer = setTimeout(hide, VISIBLE_MS);
}
