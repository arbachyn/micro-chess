/* Piece set: "classic" — the current artwork. Each set is { id, name, svg(type) } where
 * svg(type) returns an <svg> string drawn in `currentColor`, viewBox 0 0 48 48. */
const ART = {
  k: '<path d="M22 3h4v6h6v4h-6v4c5 1 8 5 8 10v4h3v4h-6l3 5H14l3-5h-6v-4h3v-4c0-5 3-9 8-10v-4h-6V9h6z"/>',
  q: '<circle cx="10" cy="9" r="3"/><circle cx="24" cy="5" r="3"/><circle cx="38" cy="9" r="3"/><path d="m10 13 5 18h18l5-18-10 8-4-12-4 12zM14 33h20v4H14zM10 40h28v4H10z"/>',
  r: '<path d="M9 7h7v7h5V7h7v7h5V7h7v13H9zM13 21h22v13H13zM10 35h28v4H10zM7 41h34v4H7z"/>',
  b: '<circle cx="24" cy="7" r="2.5"/><path d="M24 10c-4 4-10 9-11 15-1 5 3 8 8 9l-5 4h16l-5-4c5-1 9-4 8-9-1-6-7-11-11-15zM12 38h24v4H12zM8 44h32v3H8z"/><path d="m18 18 10 9" fill="none" stroke="var(--bg)" stroke-width="2.5"/>',
  p: '<circle cx="24" cy="12" r="8"/><path d="M19 21h10l5 13H14zM11 35h26v4H11zM7 41h34v5H7z"/>',
};
// The knight is drawn from a font glyph, the rest from paths scaled to a common size.
const FIT = {
  k: 'translate(-2.592 1.68) scale(1.108)',
  q: 'translate(-1.224 -.24) scale(1.051)',
  r: 'translate(3.6 7.75) scale(.85)',
  b: 'translate(.576 .15) scale(.976)',
  p: 'translate(4.8 9.2) scale(.8)',
};
const KNIGHT = '<svg viewBox="0 0 48 48" aria-hidden="true"><text x="24" y="46" text-anchor="middle" font-family="serif" font-size="54" fill="currentColor">♞</text></svg>';

export default {
  id: 'classic',
  name: 'Classic',
  svg(t) {
    if (t === 'n') return KNIGHT;
    return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" stroke="none"><g transform="' + FIT[t] + '">' + ART[t] + '</g></svg>';
  },
};
