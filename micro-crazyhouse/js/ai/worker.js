/* Web Worker entry: runs the AI off the UI thread. Message in:
 *   { requestId, variantId, position, level }   message out: { requestId, move } */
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
      const result = analyzeGame(createEngine(getVariant(variantId)), positions, moves, { depth });
      postMessage({ requestId, type: 'analysis-result', result });
    } catch (error) {
      postMessage({ requestId, type: 'analysis-error', error: error.message });
    }
    return;
  }
  postMessage({ requestId, type: 'move-result', move: aiFor(variantId).chooseMove(position, level) });
};
