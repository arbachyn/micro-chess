/* GAME — one game in progress: position, history, notation, repetition and result.
 * Pure logic (no DOM, no sound, no AI scheduling), built on an engine. */
export function createGame(engine) {
  let position, history, records, positions, reps, last, result;

  function reset() {
    position = engine.initialPosition();
    history = [];       // { undo, move, records }
    records = [];       // notation strings, one per ply
    positions = [engine.clonePosition(position)];
    reps = new Map([[engine.positionKey(position), 1]]);
    last = null;
    result = null;
  }
  reset();

  const legalMoves = () => (result ? [] : engine.legalMoves(position));

  /** Plays a legal move. Returns { san, captured, mover } for the UI (animation, sound). */
  function play(move) {
    const mover = position.turn;
    const captured = engine.isCapture(position, move);
    const san = engine.notation(position, move);
    const undo = engine.make(position, move);
    history.push({ undo, move, records: records.length });
    records.push(san);
    positions.push(engine.clonePosition(position));
    last = move;
    const key = engine.positionKey(position);
    const count = (reps.get(key) || 0) + 1;
    reps.set(key, count);
    result = engine.outcome(position, count);
    return { san, captured, mover };
  }

  /** Takes back `plies` moves (clamped to the history length). */
  function undo(plies = 1) {
    let n = Math.min(plies, history.length);
    while (n--) {
      const key = engine.positionKey(position);
      reps.set(key, reps.get(key) - 1);
      const h = history.pop();
      engine.unmake(position, h.undo);
      records.length = h.records;
      positions.pop();
    }
    result = null;
    last = history.length ? history[history.length - 1].move : null;
  }

  return {
    reset, legalMoves, play, undo,
    positionAt(ply) { return engine.clonePosition(positions[Math.max(0, Math.min(ply, positions.length - 1))]); },
    moveAt(ply) { return history[ply]?.move || null; },
    get position() { return position; },
    get history() { return history; },
    get records() { return records; },
    get last() { return last; },
    get result() { return result; },
  };
}
