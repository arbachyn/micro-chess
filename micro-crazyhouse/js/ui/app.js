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
const ANALYSIS_DEPTH = 4;

export function createApp(engine) {
  const variant = engine.variant;
  const game = createGame(engine);
  const aiClient = createAiClient();
  const boardEl = $('#board'), mode = $('#mode'), sideSel = $('#side'), levelSel = $('#level');

  const ui = {
    selected: null, selectedDrop: null,
    flip: mode.value === 'ai' && sideSel.value === 'b',
    animateMove: null, captureEffect: null, gameOverDismissed: false,
    analysisActive: false, analysisPly: 0, analysisData: null, analysisError: '',
  };
  let aiRequestId = 0, analysisRequestId = 0, aiTimer = null;

  const isAiTurn = () => mode.value === 'ai' && game.position.turn !== sideSel.value && !game.result;
  const clearSelection = () => { ui.selected = null; ui.selectedDrop = null; };

  function render() {
    const pos = ui.analysisActive ? game.positionAt(ui.analysisPly) : game.position;
    const moves = ui.analysisActive ? [] : game.legalMoves();
    const legal = !ui.analysisActive && ui.selected
      ? moves.filter(m => !m.drop && m.from.x === ui.selected.x && m.from.y === ui.selected.y)
      : !ui.analysisActive && ui.selectedDrop ? moves.filter(m => m.drop && m.piece === ui.selectedDrop) : [];
    const frame = ui.analysisData?.frames?.[ui.analysisPly];

    renderBoard({ boardEl, engine, position: pos, flip: ui.flip, selected: ui.analysisActive ? null : ui.selected, legal, last: ui.analysisActive ? game.moveAt(ui.analysisPly - 1) : game.last, animateMove: ui.animateMove, captureEffect: ui.captureEffect, analysisMove: ui.analysisActive ? frame?.bestMove : null, onSquare: clickSquare });
    renderHands({ pockets: pos.pockets, turn: ui.analysisActive ? null : pos.turn, selectedDrop: ui.analysisActive ? null : ui.selectedDrop, onPick: t => { ui.selected = null; ui.selectedDrop = ui.selectedDrop === t ? null : t; render(); } });

    const result = game.result;
    $('#turnLabel').textContent = ui.analysisActive ? `Analysis · ${ui.analysisPly} / ${game.records.length}` : result ? 'Game over' : (pos.turn === 'w' ? 'White' : 'Black') + ' to move';
    $('#turnPill').classList.toggle('white', pos.turn === 'w');
    $('#turnPill').classList.toggle('black', pos.turn === 'b');
    $('#status').textContent = result ? describeOutcome(result) : (engine.inCheck(pos) ? 'Check' : ui.selectedDrop ? 'Tap an empty square to place the piece' : '');
    renderMoves(game.records, {
      analysis: ui.analysisActive,
      moves: ui.analysisData?.moves || [],
      selectedPly: ui.analysisPly,
      onSelect: setAnalysisPly,
    });
    $('#undoBtn').disabled = !game.history.length;
    $('.app').classList.toggle('analysis-active', ui.analysisActive);
    $('#analysisPanel').hidden = !ui.analysisActive;
    $('#analysisBtn').setAttribute('aria-pressed', String(ui.analysisActive));
    $('#analysisBtn').title = ui.analysisActive ? 'Close analysis' : 'Analyze game';
    $('#analysisBtn').setAttribute('aria-label', ui.analysisActive ? 'Close analysis' : 'Analyze game');
    if (ui.analysisActive) renderAnalysis(frame);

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
    ui.analysisData = null;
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
    if (ui.analysisActive) closeAnalysis(false);
    cancelAi();
    if (!game.history.length) return;
    game.undo(mode.value === 'ai' ? Math.min(2, game.history.length) : 1);
    clearSelection();
    render();
    if (isAiTurn()) requestAi();
  }

  function newGame() {
    cancelAi();
    ui.analysisActive = false;
    ui.analysisData = null;
    ui.analysisError = '';
    ui.gameOverDismissed = false;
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
    if (ui.analysisActive || isAiTurn() || game.result) return;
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

  function formatEvaluation(score = 0) {
    if (Math.abs(score) >= 90000) return score > 0 ? '+M' : '−M';
    const value = (score / 100).toFixed(1);
    return score > 0 ? '+' + value : value;
  }

  function renderAnalysis(frame) {
    const total = game.records.length;
    const score = frame?.evaluation || 0;
    $('#evaluationText').textContent = formatEvaluation(score);
    $('#evaluationFill').style.height = `${Math.max(3, Math.min(97, 50 + score / 24))}%`;
    $('#analysisStatus').textContent = ui.analysisError || (ui.analysisData
      ? `Depth ${ui.analysisData.depth} · ${total} half-moves analyzed`
      : `Analyzing ${total} half-moves…`);
    $('#analysisMoveText').textContent = frame?.bestMove
      ? 'Best move: ' + engine.notation(game.positionAt(ui.analysisPly), frame.bestMove)
      : 'Best move: —';

    const quality = ui.analysisPly > 0 ? ui.analysisData?.moves?.[ui.analysisPly - 1] : null;
    const label = quality?.quality;
    const qualityEl = $('#analysisQuality');
    qualityEl.textContent = label ? label[0].toUpperCase() + label.slice(1) : '';
    qualityEl.className = label ? `analysis-quality quality-${label}` : 'analysis-quality';
    $('#replayCount').textContent = `${ui.analysisPly} / ${total}`;
    $('#replayStart').disabled = ui.analysisPly <= 0;
    $('#replayPrev').disabled = ui.analysisPly <= 0;
    $('#replayNext').disabled = ui.analysisPly >= total;
    $('#replayEnd').disabled = ui.analysisPly >= total;
  }

  function setAnalysisPly(ply) {
    ui.analysisPly = Math.max(0, Math.min(game.records.length, ply));
    render();
  }

  function openAnalysis() {
    if (ui.analysisActive) return;
    sound();
    cancelAi();
    ui.analysisActive = true;
    ui.analysisPly = game.records.length;
    ui.analysisData = null;
    ui.analysisError = '';
    if (game.result) {
      ui.gameOverDismissed = true;
      $('#gameOver').classList.remove('open');
    }
    const request = ++analysisRequestId;
    render();
    const positions = Array.from({ length: game.records.length + 1 }, (_, ply) => game.positionAt(ply));
    const moves = Array.from({ length: game.records.length }, (_, ply) => game.moveAt(ply));
    aiClient.analyze({ variantId: variant.id, positions, moves, depth: ANALYSIS_DEPTH }, request, result => {
      if (request !== analysisRequestId || !ui.analysisActive) return;
      ui.analysisData = result;
      render();
    }, error => {
      if (request !== analysisRequestId || !ui.analysisActive) return;
      ui.analysisError = 'Analysis is unavailable.';
      console.error('Game analysis failed:', error);
      render();
    });
  }

  function closeAnalysis(restoreResult = true) {
    if (!ui.analysisActive) return;
    ui.analysisActive = false;
    analysisRequestId++;
    aiClient.reset();
    ui.analysisData = null;
    ui.analysisError = '';
    if (game.result && restoreResult) ui.gameOverDismissed = false;
    render();
    if (isAiTurn()) requestAi();
  }

  function start() {
    initAudio();
    initMuteButton();
    const modals = initModals({ undo, newGame, dismissGameOver: () => { ui.gameOverDismissed = true; } });
    $('#analysisBtn').onclick = () => ui.analysisActive ? closeAnalysis() : openAnalysis();
    $('#analysisClose').onclick = () => closeAnalysis();
    $('#gameOverAnalyze').onclick = openAnalysis;
    $('#replayStart').onclick = () => setAnalysisPly(0);
    $('#replayPrev').onclick = () => setAnalysisPly(ui.analysisPly - 1);
    $('#replayNext').onclick = () => setAnalysisPly(ui.analysisPly + 1);
    $('#replayEnd').onclick = () => setAnalysisPly(game.records.length);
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
