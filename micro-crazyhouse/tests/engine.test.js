/* Engine + AI self-tests. Browser: open index.html?test (results in console).
 * Terminal: node tests/run.mjs */
import { getVariant } from '../js/variants/index.js';
import { createEngine } from '../js/engine/create-engine.js';
import { createAi } from '../js/ai/index.js';

export function runTests(log = console) {
  const plain_isInsufficient = pos => createEngine({ ...getVariant('micro-chess'), rules: [] }).isInsufficient({ board: pos.board, turn: pos.turn });
  let pass = 0, fail = 0;
  const test = (name, fn) => {
    try { if (!fn()) throw Error('assertion failed'); log.log('✓ Micro Crazyhouse:', name); pass++; }
    catch (e) { log.error('✗ Micro Crazyhouse:', name, e); fail++; }
  };

  const variant = getVariant('micro-chess');
  const engine = createEngine(variant);
  const position = (rows, turn = 'w') => {
    const pos = engine.initialPosition();
    pos.board = rows.map(r => r.map(p => (p === '.' ? null : p)));
    pos.turn = turn;
    return pos;
  };
  const asTurn = (pos, turn) => ({ ...engine.clonePosition(pos), turn });

  // --- Classical rules (shared by every variant) ---
  const start = engine.initialPosition();
  test('opening position has 11 legal moves for each side', () => engine.legalMoves(start).length === 11 && engine.legalMoves(asTurn(start, 'b')).length === 11);
  const mate = position([['.', '.', '.', 'k'], ['.', 'K', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', 'R']], 'b');
  test('known checkmate detected', () => engine.inCheck(mate) && engine.legalMoves(mate).length === 0);
  test('checkmate is reported as the game result', () => { const r = engine.outcome(mate, 1); return r && r.type === 'checkmate' && r.winner === 'w'; });
  const pin = position([['.', '.', '.', 'k'], ['.', '.', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', '.'], ['K', '.', 'R', 'r']]);
  test('pinned rook cannot leave king exposed', () => !engine.legalMoves(pin).some(m => m.from && m.from.x === 2 && m.from.y === 4 && m.to.y !== 4));
  test('promotion expands to four choices', () => engine.legalMoves(position([['.', '.', '.', 'k'], ['.', '.', 'P', '.'], ['.', '.', '.', '.'], ['.', '.', '.', '.'], ['K', '.', '.', '.']])).filter(m => m.from && m.from.y === 1).length === 4);
  test('stalemate detected', () => { const s = position([['k', '.', '.', '.'], ['.', '.', 'Q', '.'], ['.', 'K', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', '.']], 'b'); const r = engine.outcome(s, 1); return !engine.inCheck(s) && r && r.type === 'stalemate'; });

  const bareKnight = position([['k', '.', '.', '.'], ['.', '.', '.', '.'], ['.', 'N', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', 'K']]);
  test('king + lone minor piece is insufficient material', () => engine.isInsufficient(bareKnight));
  test('...unless a piece is in hand (Crazyhouse)', () => { const p = engine.clonePosition(bareKnight); p.pockets.b.p = 1; return !engine.isInsufficient(p) && plain_isInsufficient(bareKnight); });

  // --- Crazyhouse (Micro Chess extra rule) ---
  const withPawn = engine.initialPosition();
  withPawn.pockets.w.p = 1;
  const pawnDrops = engine.legalMoves(withPawn);
  test('reserve pawn cannot be dropped directly on its last row', () => !pawnDrops.some(m => m.drop && m.piece === 'p' && m.to.y === 0) && pawnDrops.some(m => m.drop && m.piece === 'p' && m.to.y === 1));
  const pos = engine.initialPosition();
  const capture = engine.legalMoves(pos).find(m => m.from && m.from.x === 0 && m.from.y === 4 && m.to.x === 0 && m.to.y === 1);
  if (capture) {
    const undo = engine.make(pos, capture);
    test('capture adds the captured piece to the mover reserve', () => pos.pockets.w.p === 1);
    test('making a move passes the turn', () => pos.turn === 'b');
    pos.turn = 'w'; // let White drop it right away
    const drops = engine.legalMoves(pos);
    test('captured piece can be dropped as a legal move', () => drops.some(m => m.drop && m.piece === 'p'));
    const drop = drops.find(m => m.drop && m.piece === 'p');
    const dropUndo = engine.make(pos, drop);
    test('dropping spends reserve', () => pos.pockets.w.p === 0 && pos.board[drop.to.y][drop.to.x] === 'P');
    engine.unmake(pos, dropUndo);
    test('undo drop returns the square to empty and refills the reserve', () => pos.pockets.w.p === 1 && pos.board[drop.to.y][drop.to.x] === null);
    pos.turn = 'w';
    engine.unmake(pos, undo);
    test('undo restores the captured piece, the reserve and the turn', () => pos.pockets.w.p === 0 && pos.board[1][0] === 'p' && pos.board[4][0] === 'R' && pos.turn === 'w');
  } else test('capture reserve setup is available', () => false);

  // --- Layering: the classical core works without the variant's extra rules ---
  const plain = createEngine({ ...variant, rules: [] });
  const plainPos = plain.initialPosition();
  test('core engine alone has no pockets and no drops', () => !plainPos.pockets && plain.legalMoves(plainPos).every(m => !m.drop));

  // --- AI (reusable for analysis) ---
  const ai = createAi(engine);
  const mateInOne = position([['.', '.', '.', 'k'], ['.', 'K', '.', '.'], ['.', '.', '.', '.'], ['.', '.', '.', '.'], ['R', '.', '.', '.']]);
  const analysis = ai.analyze(mateInOne, { depth: 2 });
  test('analysis finds mate in one and ranks every legal move', () => analysis.best.move.to.x === 3 && analysis.best.move.to.y === 4 && analysis.best.score > 90000 && analysis.lines.length === engine.legalMoves(mateInOne).length);
  const before = JSON.stringify(start);
  test('every AI level returns a legal move and leaves the position untouched', () => {
    for (let level = 1; level <= 5; level++) {
      const m = ai.chooseMove(start, level);
      if (!m || !engine.legalMoves(start).some(l => JSON.stringify(l) === JSON.stringify(m))) return false;
    }
    return JSON.stringify(start) === before;
  });
  test('AI returns null when there are no legal moves', () => ai.chooseMove(mate, 5) === null);

  log.log('Micro Crazyhouse self-tests:', pass + ' passed, ' + fail + ' failed');
  return { pass, fail };
}
