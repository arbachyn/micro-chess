/* Texts for the end of the game. */
export function gameOverMessage(result, { vsAi, humanSide }) {
  if (result.type === 'stalemate') return 'Stalemate.';
  if (result.type !== 'checkmate') return 'Draw.';
  if (vsAi) return result.winner === humanSide ? 'You won!' : 'Your opponent won.';
  return result.winner === 'w' ? 'White won!' : 'Black won!';
}
