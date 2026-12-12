/* Settings sheet, rules window and game-over dialog: open/close, focus handling, buttons. */
import { $ } from './dom.js';
import { pieceSvg } from '../pieces/index.js';
import { sound } from '../audio/sound.js';
import { store, KEYS } from '../storage.js';

export function renderRulesDiagram() {
  for (const id of ['diagramSourcePiece', 'diagramHandPiece', 'diagramDropPiece']) $('#' + id).innerHTML = pieceSvg('n');
}

/** handlers: { undo, newGame, dismissGameOver } */
export function initModals({ undo, newGame, dismissGameOver }) {
  const rulesWindow = $('#rulesWindow'), settingsSheet = $('#settingsSheet'), gameOver = $('#gameOver');
  let rulesReturnFocus = null;

  function openRulesModal() {
    rulesReturnFocus = document.activeElement;
    if (settingsSheet.contains(rulesReturnFocus)) rulesReturnFocus = $('#settingsBtn');
    if (!rulesWindow.classList.contains('open')) sound();
    rulesWindow.classList.add('open');
    store.set(KEYS.rulesSeen, '1');
    setTimeout(() => $('#rulesClose').focus(), 0);
  }
  function closeRulesModal() {
    rulesWindow.classList.remove('open');
    if (rulesReturnFocus && rulesReturnFocus !== document.body && rulesReturnFocus.focus) rulesReturnFocus.focus();
  }
  function maybeShowFirstRules() {
    if (store.get(KEYS.rulesSeen) !== '1') openRulesModal();
  }
  function closeSettingsSheet() {
    settingsSheet.classList.remove('open');
    maybeShowFirstRules();
  }
  function closeGameOver() {
    dismissGameOver();
    gameOver.classList.remove('open');
    $('#undoBtn').focus();
  }
  const newGameWithTap = () => { sound(); newGame(); };

  $('#undoBtn').onclick = undo;
  $('#newBtn').onclick = newGameWithTap;

  // Game over
  $('#gameOverClose').onclick = () => { sound(); closeGameOver(); };
  gameOver.onclick = e => { if (e.target.id === 'gameOver') closeGameOver(); };
  $('#gameOverNew').onclick = newGameWithTap;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && gameOver.classList.contains('open')) { e.preventDefault(); closeGameOver(); }
  });

  // Settings
  $('#settingsBtn').onclick = () => {
    if (!settingsSheet.classList.contains('open')) sound();
    settingsSheet.classList.add('open');
  };
  $('#settingsClose').onclick = () => { sound(); closeSettingsSheet(); };
  settingsSheet.onclick = e => { if (e.target.id === 'settingsSheet') closeSettingsSheet(); };

  // Rules
  $('#openRules').onclick = openRulesModal;
  $('#rulesClose').onclick = () => { sound(); closeRulesModal(); };
  $('#rulesPlay').onclick = closeRulesModal;
  rulesWindow.onclick = e => { if (e.target === rulesWindow) closeRulesModal(); };
  document.addEventListener('keydown', e => {
    if (!rulesWindow.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeRulesModal(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      const focusable = Array.from(rulesWindow.querySelectorAll('button:not([disabled]),summary'));
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !rulesWindow.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /** First visit: settings sheet (then rules when it closes). Later visits: rules once. */
  function showFirstVisit() {
    if (store.get(KEYS.settingsSeen) !== '1') {
      store.set(KEYS.settingsSeen, '1');
      settingsSheet.classList.add('open');
      setTimeout(() => $('#mode').focus(), 0);
    } else maybeShowFirstRules();
  }

  return { closeSettingsSheet, showFirstVisit };
}
