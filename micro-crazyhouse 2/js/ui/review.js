/* Game review state: whether it is open, which ply is shown, and the analysis coming back from the worker.
 * No DOM here — app.js renders from `state`, analysis-view.js draws it. */
export function createReview({ engine, game, aiClient, beforeOpen, afterClose, onChange }) {
  const state = { active: false, ply: 0, data: null, error: '', progress: null };
  let requestId = 0;

  const clamp = ply => Math.max(0, Math.min(game.records.length, ply));
  const frame = () => state.data?.frames[state.ply] || null;

  function open() {
    if (state.active) return;
    beforeOpen();
    Object.assign(state, { active: true, ply: game.records.length, data: null, error: '', progress: null });
    const request = ++requestId;
    const isCurrent = () => request === requestId && state.active;
    onChange();
    aiClient.analyze({
      variantId: engine.variant.id,
      positions: Array.from({ length: game.records.length + 1 }, (_, ply) => game.positionAt(ply)),
      moves: Array.from({ length: game.records.length }, (_, ply) => game.moveAt(ply)),
    }, request, {
      onProgress: (done, total) => { if (isCurrent()) { state.progress = { done, total }; onChange(); } },
      onResult: result => { if (isCurrent()) { state.data = result; onChange(); } },
      onFail: error => {
        if (!isCurrent()) return;
        state.error = 'Analysis unavailable';
        console.error('Game analysis failed:', error);
        onChange();
      },
    });
  }

  function close() {
    if (!state.active) return;
    requestId++;
    Object.assign(state, { active: false, data: null, error: '', progress: null });
    afterClose();
  }

  /** Forget results of a game that no longer exists (new game, undo). */
  function discard() {
    requestId++;
    Object.assign(state, { active: false, data: null, error: '', progress: null });
  }

  function setPly(ply) {
    state.ply = clamp(ply);
    onChange();
  }

  /** Engine suggestion for the position on the board, drawn as an arrow. */
  function arrows() {
    const best = frame()?.best;
    return best ? [{ move: best, side: game.positionAt(state.ply).turn, kind: 'best' }] : [];
  }

  return { state, open, close, discard, setPly, step: delta => setPly(state.ply + delta), arrows };
}
