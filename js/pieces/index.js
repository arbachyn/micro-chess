/* Piece sets registry + the two side colors. Add a set: create pieces/<name>.js, register it here. */
import classic from './classic.js';

export const PIECE_COLORS = { w: '#FF9D00', b: '#3B0E6B' };

const sets = { classic };
let active = classic;

export const setPieceSet = id => { if (sets[id]) active = sets[id]; };
export const listPieceSets = () => Object.values(sets);
export const pieceSvg = t => active.svg(t);
