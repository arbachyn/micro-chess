/* Main-thread side of the AI worker: lifecycle + request/response matching. */
export function createAiClient() {
  let worker = null;
  let pending = new Map();

  function reset() {
    if (worker) worker.terminate();
    pending = new Map();
    try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { worker = null; return; }
    worker.onmessage = e => {
      const request = pending.get(e.data?.requestId);
      if (!request) return;
      if (e.data.type === 'analysis-progress') { request.onProgress?.(e.data.done, e.data.total); return; }
      pending.delete(e.data.requestId);
      if (e.data.type === 'analysis-result') request.onResult(e.data.result);
      else if (e.data.type === 'analysis-error') request.onFail(e.data.error);
      else request.onMove(e.data.move);
    };
    worker.onerror = error => {
      const requests = [...pending.values()];
      pending.clear();
      worker = null;
      requests.forEach(request => request.onFail(error));
    };
  }

  /** Ask for a move. `onFail` runs if there is no worker (or it crashes) so the caller can fall back. */
  function ask(payload, requestId, onMove, onFail) {
    if (!worker) { onFail(); return; }
    pending.set(requestId, { onMove, onFail });
    worker.postMessage({ ...payload, requestId });
  }

  function analyze(payload, requestId, { onResult, onFail, onProgress }) {
    if (!worker) { onFail(); return; }
    pending.set(requestId, { onResult, onFail, onProgress });
    worker.postMessage({ ...payload, type: 'analyze-game', requestId });
  }

  reset();
  return { reset, ask, analyze };
}
