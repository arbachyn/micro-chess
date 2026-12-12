/* Main-thread side of the AI worker: lifecycle + request/response matching. */
export function createAiClient() {
  let worker = null;

  function reset() {
    if (worker) worker.terminate();
    try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { worker = null; }
  }

  /** Ask for a move. `onFail` runs if there is no worker (or it crashes) so the caller can fall back. */
  function ask(payload, requestId, onMove, onFail) {
    if (!worker) { onFail(); return; }
    worker.onmessage = e => {
      if (!e.data || e.data.requestId !== requestId) return;
      onMove(e.data.move);
    };
    worker.onerror = () => { worker = null; onFail(); };
    worker.postMessage({ ...payload, requestId });
  }

  reset();
  return { reset, ask };
}
