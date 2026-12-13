/* Evaluator registry. An evaluator is { id, values, evaluate(pos, side) }:
 *   values   piece values, also used for move ordering
 *   evaluate static score of `pos` from `side`'s point of view
 * To add one: create a file here, register it below, set `evaluator` in the variant. */
import { createMaterialEvaluator } from './material.js';

const evaluators = { material: createMaterialEvaluator };

export function createEvaluator(id, engine) {
  const factory = evaluators[id];
  if (!factory) throw new Error('Unknown evaluator: ' + id);
  return factory(engine);
}
