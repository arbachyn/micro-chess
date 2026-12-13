/* Game review panel: eval bar, accuracy, eval graph, current-move card, move list, replay buttons.
 * Draws whatever the review state says; clicks go back through the handlers it is given. */
import { $, esc } from './dom.js';
import { renderMoves } from './moves-view.js';
import { createEvalGraph } from './eval-graph.js';
import { formatScore } from '../ai/scoring.js';

const QUALITY_LABEL = { best: 'Best move', good: 'Good move', inaccuracy: 'Inaccuracy', mistake: 'Mistake', blunder: 'Blunder' };
const QUALITY_MARK = { best: '★', good: '✓', inaccuracy: '?!', mistake: '?', blunder: '??' };
const SIDE_NAME = { w: 'White', b: 'Black' };
const FLAGGED = ['inaccuracy', 'mistake', 'blunder'];
const BAR_LIMITS = [4, 96];   // keeps the score label readable on a lopsided bar

function renderEvalBar(frame, flip) {
  const bar = $('#evalBar'), share = Math.min(BAR_LIMITS[1], Math.max(BAR_LIMITS[0], frame ? frame.win : 50));
  const text = frame ? formatScore(frame) : '0.0', label = frame ? formatScore(frame, { compact: true }) : text;
  bar.style.setProperty('--share', share + '%');
  bar.classList.toggle('flipped', flip);
  bar.classList.toggle('white-ahead', share >= 50);
  bar.setAttribute('aria-label', 'Evaluation ' + text);
  $('#evalValue').textContent = label;
}

function summaryHtml(summary) {
  return ['w', 'b'].map(side => {
    const own = summary?.[side];
    const accuracy = own?.accuracy == null ? '–' : Math.round(own.accuracy);
    const counts = FLAGGED.filter(q => own?.counts[q]).map(q => `<i data-quality="${q}" title="${QUALITY_LABEL[q]}">${own.counts[q]}</i>`).join('');
    return `<div class="acc-card ${side === 'w' ? 'white' : 'black'}${summary ? '' : ' is-loading'}"><span class="acc-name">${SIDE_NAME[side]}</span><b class="acc-value">${accuracy}<small>%</small></b><span class="acc-counts">${counts}</span></div>`;
  }).join('');
}

export function createReviewView({ engine, game, onSelectPly }) {
  const graph = createEvalGraph($('#evalGraph'), onSelectPly);
  let drawnData = Symbol('none');

  const notate = (ply, move) => esc(engine.notation(game.positionAt(ply), move));

  function moveCardHtml({ ply, data }) {
    const frame = data?.frames[ply], judged = ply > 0 ? data?.moves[ply - 1] : null;
    const title = ply === 0 ? 'Starting position' : `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${esc(game.records[ply - 1])}`;
    const badge = judged ? `<span class="quality-badge" data-quality="${judged.quality}" title="${QUALITY_LABEL[judged.quality]}">${QUALITY_MARK[judged.quality]}</span>` : '';
    const verdict = judged ? QUALITY_LABEL[judged.quality] : '';
    const better = judged && FLAGGED.includes(judged.quality) && data.frames[ply - 1].best
      ? ` · <button type="button" class="card-link" title="Go back and show the best move">${notate(ply - 1, data.frames[ply - 1].best)} was best</button>` : '';
    const lines = (frame?.lines || []).map(line => `<li><b>${notate(ply, line.move)}</b><span>${formatScore(line)}</span></li>`).join('');
    return `<div class="card-top">${badge}<strong>${title}</strong><span class="card-eval">${frame ? formatScore(frame) : ''}</span></div>`
      + `<div class="card-sub">${data ? verdict + better : 'Analyzing…'}</div>`
      + (lines ? `<ul class="card-lines" aria-label="Engine lines">${lines}</ul>` : '');
  }

  /** state: { active, ply, data, error, progress }. */
  return function render(state, { flip }) {
    $('#analysisPanel').hidden = !state.active;
    $('#evalBar').hidden = !state.active;
    if (!state.active) return;
    const { ply, data } = state, total = game.records.length, frame = data?.frames[ply] || null;

    renderEvalBar(frame, flip);
    const progress = state.progress ? state.progress.done / state.progress.total * 100 : 0;
    $('#reviewStatus').textContent = state.error || (data ? `Depth ${data.depth}` : 'Analyzing…');
    $('#reviewProgress').style.width = (data ? 100 : progress) + '%';
    $('#reviewProgress').parentElement.classList.toggle('is-done', !!data || !!state.error);
    $('#reviewSummary').innerHTML = summaryHtml(data?.summary);
    if (drawnData !== data) { graph.draw(data?.frames, data?.moves); drawnData = data; }
    graph.setPly(ply);
    $('#moveCard').innerHTML = moveCardHtml({ ply, data });
    const showBest = $('#moveCard .card-link');
    if (showBest) showBest.onclick = () => onSelectPly(ply - 1);
    renderMoves($('#reviewMoves'), game.records, { moves: data?.moves, selectedPly: ply, onSelect: onSelectPly });

    $('#replayCount').textContent = `${ply} / ${total}`;
    ['replayStart', 'replayPrev'].forEach(id => { $('#' + id).disabled = ply <= 0; });
    ['replayNext', 'replayEnd'].forEach(id => { $('#' + id).disabled = ply >= total; });
  };
}
