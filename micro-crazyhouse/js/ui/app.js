/* APP — connects game logic, AI and the views. Owns the UI-only state
 * (selection, flip, animations) and the timing of the AI's turn. */
import { $ } from './dom.js';
import { createGame } from '../game/game.js';
import { createAiClient } from '../ai/client.js';
import { describeOutcome } from '../rules/outcome.js';
import { sound, initAudio } from '../audio/sound.js';
import { renderBoard } from './board-view.js';
import { renderHands } from './hands-view.js';
import { renderMoves } from './moves-view.js';
import { showPromotion, hidePromotion } from './promotion.js';
import { gameOverMessage } from './messages.js';
import { initModals, renderRulesDiagram } from './modals.js';
import { initMuteButton } from './mute-button.js';

const AI_TURN_DELAY_MS = 580;
const CAPTURE_EFFECT_MS = 340;

export function createApp(engine) {
  const variant = engine.variant;
  const game = createGame(engine);
  const aiClient = createAiClient();
  const boardEl = $('#board'), mode = $('#mode'), sideSel = $('#side'), levelSel = $('#level');

  const ui = {
    selected: null, selectedDrop: null,
    flip: mode.value === 'ai' && sideSel.value === 'b',
    animateMove: null, captureEffect: null, gameOverDismissed: false,
  };
  let aiRequestId = 0, aiTimer = null;

  const isAiTurn = () => mode.value === 'ai' && game.position.turn !== sideSel.value && !game.result;
  const clearSelection = () => { ui.selected = null; ui.selectedDrop = null; };

  function render() {
    const pos = game.position, moves = game.legalMoves();
    const legal = ui.selected
      ? moves.filter(m => !m.drop && m.from.x === ui.selected.x && m.from.y === ui.selected.y)
      : ui.selectedDrop ? moves.filter(m => m.drop && m.piece === ui.selectedDrop) : [];

    renderBoard({ boardEl, engine, position: pos, flip: ui.flip, selected: ui.selected, legal, last: game.last, animateMove: ui.animateMove, captureEffect: ui.captureEffect, onSquare: clickSquare });
    renderHands({ pockets: pos.pockets, turn: pos.turn, selectedDrop: ui.selectedDrop, onPick: t => { ui.selected = null; ui.selectedDrop = ui.selectedDrop === t ? null : t; render(); } });

    const result = game.result;
    $('#turnLabel').textContent = result ? 'Game over' : (pos.turn === 'w' ? 'White' : 'Black') + ' to move';
    $('#turnPill').classList.toggle('white', pos.turn === 'w');
    $('#turnPill').classList.toggle('black', pos.turn === 'b');
    $('#status').textContent = result ? describeOutcome(result) : (engine.inCheck(pos) ? 'Check' : ui.selectedDrop ? 'Tap an empty square to place the piece' : '');
    renderMoves(game.records);
    $('#undoBtn').disabled = !game.history.length;

    const end = $('#gameOver');
    if (result) {
      $('#gameOverMessage').textContent = gameOverMessage(result, { vsAi: mode.value === 'ai', humanSide: sideSel.value });
      if (!ui.gameOverDismissed && !end.classList.contains('open')) sound();
      if (!ui.gameOverDismissed) end.classList.add('open');
    } else {
      end.classList.remove('open');
      ui.gameOverDismissed = false;
    }
    ui.animateMove = null;
  }

  function playMove(m) {
    const { captured, mover } = game.play(m);
    ui.animateMove = m;
    ui.captureEffect = captured ? { x: m.to.x, y: m.to.y, side: mover } : null;
    clearSelection();
    if (!game.result) sound();
    if (navigator.vibrate) navigator.vibrate(captured ? 18 : 8);
    if (ui.captureEffect) {
      const effect = ui.captureEffect;
      setTimeout(() => { if (ui.captureEffect === effect) { ui.captureEffect = null; render(); } }, CAPTURE_EFFECT_MS);
    }
    render();
    if (game.result) return;
    if (isAiTurn()) requestAi();
  }

  function requestAi() {
    const request = ++aiRequestId, started = Date.now();
    // No worker available: play a random legal move after the usual delay.
    const fallback = () => {
      if (request !== aiRequestId) return;
      aiTimer = setTimeout(() => {
        if (request !== aiRequestId) return;
        const moves = game.legalMoves();
        if (moves.length) playMove(moves[Math.random() * moves.length | 0]);
      }, AI_TURN_DELAY_MS);
    };
    const finish = move => {
      if (request !== aiRequestId) return;
      const wait = Math.max(0, AI_TURN_DELAY_MS - (Date.now() - started));
      aiTimer = setTimeout(() => {
        if (request !== aiRequestId) return;
        if (move && !game.result) playMove(move); else render();
      }, wait);
    };
    aiClient.ask({ variantId: variant.id, position: game.position, level: +levelSel.value }, request, finish, fallback);
  }

  function cancelAi() {
    ui.captureEffect = null;
    clearTimeout(aiTimer);
    aiRequestId++;
    aiClient.reset();
  }

  function undo() {
    cancelAi();
    if (!game.history.length) return;
    game.undo(mode.value === 'ai' ? Math.min(2, game.history.length) : 1);
    clearSelection();
    render();
    if (isAiTurn()) requestAi();
  }

  function newGame() {
    cancelAi();
    game.reset();
    clearSelection();
    ui.flip = mode.value === 'ai' && sideSel.value === 'b';
    hidePromotion();
    render();
    if (isAiTurn()) requestAi();
  }

  function choosePromotion(m) {
    showPromotion({ pieces: engine.promotionPieces, turn: game.position.turn, onChoose: p => playMove({ ...m, promotion: p }) });
  }

  function clickSquare(x, y) {
    if (isAiTurn() || game.result) return;
    const pos = game.position, p = pos.board[y][x];
    if (ui.selectedDrop) {
      const m = game.legalMoves().find(m => m.drop && m.piece === ui.selectedDrop && m.to.x === x && m.to.y === y);
      if (m) { if (m.promotion) choosePromotion(m); else playMove(m); return; }
      if (!p) { ui.selectedDrop = null; render(); return; }
    }
    if (ui.selected) {
      const m = game.legalMoves().find(m => !m.drop && m.from.x === ui.selected.x && m.from.y === ui.selected.y && m.to.x === x && m.to.y === y);
      if (m) { if (m.promotion) choosePromotion(m); else playMove(m); return; }
    }
    if (p && engine.color(p) === pos.turn) { ui.selectedDrop = null; ui.selected = { x, y }; render(); }
    else { clearSelection(); render(); }
  }

  function start() {
    initAudio();
    initMuteButton();
    const modals = initModals({ undo, newGame, dismissGameOver: () => { ui.gameOverDismissed = true; } });
    [mode, sideSel, levelSel].forEach(el => el.addEventListener('change', newGame));
    document.querySelectorAll('.ai-level').forEach(btn => btn.onclick = () => {
      levelSel.value = btn.dataset.level;
      document.querySelectorAll('.ai-level').forEach(b => b.classList.toggle('selected', b === btn));
      newGame();
      modals.closeSettingsSheet();
    });
    renderRulesDiagram();
    render();
    modals.showFirstVisit();
  }

  return { start, game, engine };
}
