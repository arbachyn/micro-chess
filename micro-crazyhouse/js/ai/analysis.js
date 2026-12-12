/* Game analysis shared by the UI worker and offline analysis callers. */
import { createAi } from './index.js';

const QUALITY_LIMITS = { best: 25, mistake: 150, blunder: 300 };

const moveKey = move => move.drop
  ? `drop:${move.piece}:${move.to.x},${move.to.y}`
  : `${move.from.x},${move.from.y}:${move.to.x},${move.to.y}:${move.promotion || ''}`;

function qualityFor(loss) {
  if (loss <= QUALITY_LIMITS.best) return 'best';
  if (loss >= QUALITY_LIMITS.blunder) return 'blunder';
  if (loss >= QUALITY_LIMITS.mistake) return 'mistake';
  return '';
}

/** Analyze each recorded position at a consistent depth and return replay-ready data. */
export function analyzeGame(engine, positions, moves, { depth = 2 } = {}) {
  const ai = createAi(engine);
  const frames = [];
  const moveAnalysis = [];

  for (let ply = 0; ply < positions.length; ply++) {
    const position = engine.clonePosition(positions[ply]);
    const report = ai.analyze(position, { depth });
    const best = report.best;
    const evaluation = best
      ? (position.turn === 'w' ? best.score : -best.score)
      : report.lines.length === 0
        ? (engine.inCheck(position) ? (position.turn === 'w' ? -100000 : 100000) : 0)
        : ai.evaluate(position, 'w');

    frames.push({
      evaluation,
      bestMove: best?.move || null,
    });

    if (ply >= moves.length) continue;
    const played = report.lines.find(line => moveKey(line.move) === moveKey(moves[ply]));
    const loss = best && played ? Math.max(0, best.score - played.score) : 0;
    moveAnalysis.push({ quality: qualityFor(loss), loss });
  }

  return { depth, frames, moves: moveAnalysis };
}
