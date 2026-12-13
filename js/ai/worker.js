/* Web Worker entry: runs the AI off the UI thread. Messages in:
 *   { requestId, variantId, position, level }                  → { requestId, type: 'move-result', move }
 *   { requestId, variantId, type: 'analyze-game', positions, moves, depth }
 *                                                              → 'analysis-progress' …, then 'analysis-result' */
import { getVariant } from '../variants/index.js';
import { createEngine } from '../engine/create-engine.js';
import { createAi } from './index.js';
import { analyzeGame } from './analysis.js';

const cache = new Map();
function aiFor(variantId) {
  if (!cache.has(variantId)) cache.set(variantId, createAi(createEngine(getVariant(variantId))));
  return cache.get(variantId);
}

onmessage = e => {
  const { requestId, variantId, position, level, type: action, positions, moves, depth } = e.data;
  if (action === 'analyze-game') {
    try {
      const onProgress = (done, total) => postMessage({ requestId, type: 'analysis-progress', done, total });
      const result = analyzeGame(createEngine(getVariant(variantId)), positions, moves, { depth, onProgress });
      postMessage({ requestId, type: 'analysis-result', result });
    } catch (error) {
      postMessage({ requestId, type: 'analysis-error', error: error.message });
    }
    return;
  }
  postMessage({ requestId, type: 'move-result', move: aiFor(variantId).chooseMove(position, level) });
};
