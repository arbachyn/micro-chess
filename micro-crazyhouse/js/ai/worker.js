/* Web Worker entry: runs the AI off the UI thread. Message in:
 *   { requestId, variantId, position, level }   message out: { requestId, move } */
import { getVariant } from '../variants/index.js';
import { createEngine } from '../engine/create-engine.js';
import { createAi } from './index.js';

const cache = new Map();
function aiFor(variantId) {
  if (!cache.has(variantId)) cache.set(variantId, createAi(createEngine(getVariant(variantId))));
  return cache.get(variantId);
}

onmessage = e => {
  const { requestId, variantId, position, level } = e.data;
  postMessage({ requestId, move: aiFor(variantId).chooseMove(position, level) });
};
