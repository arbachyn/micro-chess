/* ENGINE — composes the classical core rules (js/rules/) with the extra
 * rule modules a variant declares (variants/<name>/rules/). Pure: no DOM, no
 * workers, safe to use from the UI, the AI worker, tests or analysis tools.
 *
 * POSITION  { board, turn, ...fields added by rule modules (e.g. pockets) }
 *
 * RULE MODULE  `(geometry) => ({ ...hooks })`, every hook optional:
 *   init(pos)                  add the module's fields to a fresh position
 *   clone(src, dst)            copy the module's fields
 *   pseudoMoves(pos, out)      push extra moves (drops, castling, ...)
 *   make(pos, move)            execute a move the core doesn't know; return an undo record (or null)
 *   unmake(pos, undo)          reverse a move this module executed
 *   afterMake(pos, move, undo) side effects of any move (before the turn flips)
 *   beforeUnmake(pos, undo)    reverse those side effects
 *   key(pos)                   string added to the position key (repetition)
 *   preventsInsufficient(pos)  true if material is not really "insufficient"
 *   outcome(pos)               extra end conditions, checked before the classical ones
 *   notate(pos, move)          notation for moves the core doesn't know */
import { createCoreRules } from '../rules/core.js';
import { classicOutcome } from '../rules/outcome.js';
import { notatePlain } from '../rules/notation.js';
import { color, type, opponent, cloneBoard } from '../rules/pieces.js';

export function createEngine(variant) {
  const geo = { width: variant.width, height: variant.height, promotionPieces: variant.promotionPieces };
  const core = createCoreRules(geo);
  const rules = (variant.rules || []).map(factory => factory(geo));

  function initialPosition() {
    const pos = { board: variant.initialBoard(), turn: 'w' };
    for (const r of rules) r.init?.(pos);
    return pos;
  }

  function clonePosition(pos) {
    const copy = { board: cloneBoard(pos.board), turn: pos.turn };
    for (const r of rules) r.clone?.(pos, copy);
    return copy;
  }

  function positionKey(pos) {
    return pos.board.map(row => row.map(p => p || '.').join('')).join('/') + pos.turn + rules.map(r => r.key?.(pos) || '').join('');
  }

  function pseudoMoves(pos) {
    const out = core.pseudoMoves(pos.board, pos.turn);
    for (const r of rules) r.pseudoMoves?.(pos, out);
    return out;
  }

  /** Plays the move (promotion already chosen in move.promotion) and passes the turn. Returns an undo record. */
  function make(pos, m) {
    const prevTurn = pos.turn;
    let undo = null, by = null;
    for (const r of rules) {
      if (!r.make) continue;
      undo = r.make(pos, m);
      if (undo) { by = r; break; }
    }
    if (!undo) undo = core.make(pos.board, m);
    undo.by = by;
    undo.prevTurn = prevTurn;
    for (const r of rules) r.afterMake?.(pos, m, undo);
    pos.turn = opponent(prevTurn);
    return undo;
  }

  function unmake(pos, undo) {
    for (const r of rules) r.beforeUnmake?.(pos, undo);
    if (undo.by) undo.by.unmake(pos, undo); else core.unmake(pos.board, undo);
    pos.turn = undo.prevTurn;
  }

  const inCheck = (pos, c = pos.turn) => core.inCheck(pos.board, c);
  const findKing = (pos, c = pos.turn) => core.findKing(pos.board, c);

  /** All legal moves for the side to move; promotions are expanded to one move per piece. */
  function legalMoves(pos) {
    const mover = pos.turn, result = [];
    for (const m of pseudoMoves(pos)) {
      for (const promotion of m.promotion || [null]) {
        const move = { ...m, promotion };
        const undo = make(pos, move);
        const safe = !core.inCheck(pos.board, mover);
        unmake(pos, undo);
        if (safe) result.push(move);
      }
    }
    return result;
  }

  const isInsufficient = pos => !rules.some(r => r.preventsInsufficient?.(pos)) && core.insufficientMaterial(pos.board);

  /** Stable text identity of a move (same move => same key), whatever fields a rule module adds. */
  const sortKeys = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
  const moveKey = m => JSON.stringify(m, sortKeys);

  const engine = {
    variant, width: geo.width, height: geo.height, promotionPieces: geo.promotionPieces,
    color, type, opponent,
    initialPosition, clonePosition, positionKey,
    pseudoMoves, legalMoves, make, unmake, moveKey,
    inCheck, findKing, attacked: (pos, x, y, by) => core.attacked(pos.board, x, y, by),
    isCapture: (pos, m) => core.isCapture(pos.board, m),
    isInsufficient,
    /** Game result after a move, or null. `repetitions` = how many times this position occurred. */
    outcome(pos, repetitions) {
      for (const r of rules) {
        const result = r.outcome?.(pos);
        if (result) return result;
      }
      return classicOutcome(engine, pos, repetitions);
    },
    /** Notation of `m` in `pos`, computed before the move is played. */
    notation(pos, m) {
      for (const r of rules) {
        const text = r.notate?.(pos, m);
        if (text != null) return text;
      }
      return notatePlain(geo.height, pos.board, m);
    },
  };
  return engine;
}
