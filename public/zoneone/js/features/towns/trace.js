// A district can vouch for you through either its public office or Low Tide.
// Derive this from the two saved ledgers so repeats cannot buy another clue.
import { stops } from './stops.js';
export function trace(state) {
  const linked = stops.map(
    ({ id }) =>
      state.towns?.shift?.[id] === 4 || state.rebels?.stages?.[id] === 3,
  );
  const missing = stops.filter((s) => !linked[s.id]);
  const count = stops.length - missing.length;
  return {
    count,
    missing,
    record:
      count === 3
        ? 'NORA · Ward 33, Zone 1. They told her I died. She’s still on the night rota.'
        : 'NORA · Transfer confirmed. Ward sealed. ' +
          count +
          '/3 witnesses · Night Line at Salt Quay.',
  };
}
