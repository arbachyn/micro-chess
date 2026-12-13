/* Variant registry. To add a variant: create variants/<name>/index.js and list it here. */
import microChess from './micro-chess/index.js';

export const DEFAULT_VARIANT_ID = microChess.id;
const variants = { [microChess.id]: microChess };

export const getVariant = id => {
  const v = variants[id];
  if (!v) throw new Error('Unknown variant: ' + id);
  return v;
};
export const listVariants = () => Object.values(variants);
