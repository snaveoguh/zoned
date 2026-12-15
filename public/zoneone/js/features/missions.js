import { registerSystem } from '../systems.js';
import { coords, parkStart, parkEnd, length, isQuarter } from './route/path.js';
import { tolls } from './route/economy.js';

const districts = [
  '',
  'AUREATE COURT',
  'ORCHID GALLERIES',
  'RELAY ROW',
  'PUMP COURTS',
  'SILT EXCHANGE',
];
export function guidance(ctx) {
  const { state, player: p, O } = ctx,
    { s, lateral } = coords(p.pos);
  if (state.driving?.highway)
    return [
      'HALO · ORBITAL EXPRESSWAY',
      'Shift to boost · A/D steer · Y return to the street',
    ];
  const run = state.route;
  if (state.lobby?.inside)
    return [
      'ZONE 1 · LENS ARCHIVE',
      state.lobby.complete
        ? 'Return to the lift.'
        : 'Read the transfer record at the archive.',
    ];
  if (state.parkour?.swimming)
    return ['ZONE 5 · FLOOD', 'Swim to the west winch. Use E to return.'];
  if (p.pos.y < O.y - 0.6) return ['ZONE 5 · HOLLOWAY HEIGHTS', ''];
  if (p.pos.y < O.y + 2.55 && (s < 0 || p.pos.x >= -0.3))
    return [
      'ZONE 5 · HOLLOWAY HEIGHTS · FL 21',
      state.parkour?.move === 'boost'
        ? 'Maya first.'
        : state.parkour?.move
          ? ''
          : ctx.systems.live('thirst') && state.thirst < 0.95
            ? 'You need water. Try the kitchen sink.'
            : 'Use E under the opening by the mattress.',
    ];
  if (s < 0)
    return [
      'ZONE 5 · HOLLOWAY HEIGHTS · ROOF',
      'Head west through the gap in the parapet.',
    ];
  const z = state.zone;
  const place =
    s >= length - 5
      ? 'THE LENS'
      : s >= parkStart && s <= parkEnd
        ? 'RAIN GARDENS'
        : isQuarter(s)
          ? districts[z]
          : 'WEST CROSSING';
  const where = 'ZONE ' + z + ' · ' + place;
  if (p.vehicle && s >= length - 5)
    return [where, 'Stop and press T to approach the lift on foot.'];
  if (s >= length - 5)
    return [
      where,
      state.lobby?.complete
        ? 'Transfer confirmed. Return along the crossing.'
        : 'Use E at the gold lift to enter the Lens.',
    ];
  if (state.neighbours?.active) return [where, ''];
  if (run?.hostiles?.some((a) => a.active))
    return [where, 'Shake off the pursuit or stun your pursuer.'];
  if (p.vehicle && isQuarter(s))
    return [where, 'Follow the main crossing to the Lens.'];
  if (s < 19)
    return [where, 'Take either side street for work. B unfolds the bike.'];
  if (isQuarter(s) && Math.abs(lateral) > 4)
    return [where, 'Explore the shops and alleys. E to interact.'];
  const fare = tolls[run?.paid];
  return [
    where,
    !fare
      ? 'Reach the Lens.'
      : run?.favour
        ? 'Use E at the patrol gate to call in a favour.'
        : state.money < fare
          ? 'Help a neighbour to cross free or collect amber salvage.'
          : 'Bribe the patrol or earn a favour in a side street.',
  ];
}
registerSystem({
  id: 'missions',
  init(ctx) {
    let where = '',
      task;
    this.update = () => {
      if (!ctx.state.awake || !ctx.run.active) return;
      const [loc, text] = guidance(ctx);
      if (loc !== where) ctx.hud.setLocation((where = loc));
      if (task !== text) {
        ctx.state.missions.objective = task = text;
        ctx.hud.setObjective(text);
      }
    };
  },
});
