import { fork, extent } from './outback/east.js';
import { gate, join } from './outback/viaduct.js';
import { trace } from './towns/trace.js';
import { stops } from './towns/stops.js';
import { registerSystem } from '../systems.js';
import {
  coords,
  gates,
  parkStart,
  parkEnd,
  length,
  isQuarter,
} from './route/path.js';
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
  const ride = state.driving;
  if (ride?.active && ride.network) {
    if (ride.network === 'east') {
      const returning = p.vel.x < 0 || (ride.s < 80 && p.vel.z > 0);
      const next = returning ? 'Sun Gate' : 'The Fold';
      const metres = Math.ceil(returning ? ride.s : extent - ride.s);
      return ['EAST DESCENT', next + ' · ' + metres + ' m · M map'];
    }
    if (ride.network === 'quay')
      return ['SALT QUAY', 'East bridge to the Fold · M map'];
    const { x, z } = p.pos;
    let hint = 'M map · Space brake · T park';
    if (Math.abs(z - 110) < 14 && x < 1792) {
      if (p.vel.x < 0) hint = 'Sun Gate ramp · ' + Math.ceil(x - 1180) + ' m';
      else if (x < 1576) hint = 'Night Swim · ' + Math.ceil(1576 - x) + ' m';
      else hint = 'South turn · ' + Math.ceil(1792 - x) + ' m';
    } else if (Math.abs(x - 1792) < 15 && p.vel.z > 0) {
      const stop = stops.find(t => z < 182 + t.z * 36);
      if (stop) hint = (stop.x > 17 ? 'East to ' : 'Ahead · ') + stop.name +
        ' · ' + Math.ceil(182 + stop.z * 36 - z) + ' m';
    }
    return [state.wilds?.name?.toUpperCase() || 'THE FOLD', hint];
  }
  if (ride?.spine) {
    if (ride.s >= fork - 50 && ride.s < fork)
      return ['SUN GATE', 'D for Night Swim · Straight for Zone 1'];
    const at = state.driving.s, i = state.route.paid;
    const next = at < gate ? gate : at < join ? join : gates[i] ?? length;
    const label = at < gate ? 'Sun Gate' : at < join ? 'West crossing'
      : i < 4 ? 'Patrol · automatic payment' : 'The Lens';
    return [
      at < gate ? 'KILIMA' : at < join ? 'SUN VIADUCT' : 'ZONE ' + state.zone + ' · ' + districts[state.zone],
      at >= length - 5 ? 'Park with Space · T to step out'
        : label + ' · ' + Math.max(0, Math.ceil(next - at)) + ' m · M map',
    ];
  }
  if (state.outback?.interior) return [state.outback.interior.name, 'E to interact · Return to the door to leave'];
  if (state.outback?.active) {
    const { x, y, z } = p.pos;
    if (x >= -0.3 && x <= 13.3 && z >= -0.3 && z <= 9.3)
      return [
        'KILIMA · SALT FLATS',
        y > O.y + 2.5
          ? 'Drop through the west parapet gap. Head north.'
          : 'E by the mattress opening · Lift Maya and climb.',
      ];
    if (state.outback.stub === 1)
      return [
        'KILIMA · ' + state.money + ' CR',
        'Search beneath the wind pump west of the bar · ' +
          Math.round(Math.hypot(x + 5.14, z + 30.08)) +
          ' m',
      ];
    const d = Math.hypot(x - 5, z + 264);
    return [
      'KILIMA · ' + state.money + ' CR',
      'Sun Gate · ' +
        Math.round(d) +
        ' m · ' +
        (Math.abs(x - 5) > 12 ? (x > 5 ? 'Northwest' : 'Northeast') : 'North'),
    ];
  }
  if (state.driving?.highway) {
    const { exit, armed } = state.driving;
    const action = armed
      ? 'EXIT SELECTED'
      : exit?.open
        ? 'E · SELECT EXIT'
        : 'PATROL LOCKED';
    return [
      'HALO · ORBITAL EXPRESSWAY',
      exit ? action + '  /  ' + exit.name : 'Y · Return to the crossing',
    ];
  }
  const run = state.route;
  if (state.wilds?.inside) {
    const area = state.wilds;
    if (p.vehicle?.night) return [area.name.toUpperCase() + ' · M MAP', 'W drive · S brake / reverse · Tap Space to drift · V camera'];
    if(state.quayRide?.candidate() && !area.door?.())return [area.name.toUpperCase() + ' · T to drive','Space brakes · T exits when stopped'];
    if (area.interior) return [area.interior.name + " · " + state.money + " CR", "Left counter · Right console · Rear bench · L leave"];
    if (area.climbing)
      return [
        area.name.toUpperCase(),
        'W climb · S descend · E return to ground',
      ];
    if (area.deck)
      return [
        area.name.toUpperCase(),
        'E to interact or descend · L to return',
      ];
    if (area.parcel?.village)
      return ['THE SOUNDINGS', 'Walk to the ladder · Press E then hold W'];
    const stop = stops.find((s) => s.x === area.x && s.z === area.z);
    if (stop) {
      const { count, missing } = trace(state);
      const pending = missing.includes(stop);
      return [
        stop.name.toUpperCase() + ' · NORA ' + count + '/3',
        pending
          ? 'Earn a lead · Zone office or Low Tide crew'
          : missing.length
            ? 'Witness found · Next lead in ' + missing[0].name
            : 'Three witnesses · Check the Lens archive.',
      ];
    }
    const { name, x, z, found } = state.wilds;
    return [
      'THE FOLD · ' + name.toUpperCase() + ' · ' + x + ' / ' + z,
      found + ' echoes · Explore glowing circles · L to return on foot',
    ];
  }
  if (state.port?.inside)
    return [
      'ZONE 5 · SALT QUAY',
      p.swimming
        ? 'Swim to the wall and press E to climb out.'
        : state.port.riding
          ? 'On the Kaskazi ferry.'
          : state.railway
            ? 'Train 17 m seaward · Blue ring 32 m · Ferry 60 m'
            : 'Blue ring at 32 m · Ferry at 60 m · E to interact',
    ];
  if (state.lobby?.inside) {
    const { stage, complete, hidden, pursuit, blocked, direction } =
      state.lobby;
    if (stage === 'climb')
      return [
        'ZONE 1 · LENS FACADE',
        blocked
          ? 'X · Pulse the Eye'
          : 'Climb with W + ' + (direction || 'A') + ' · E to retreat',
      ];
    if (stage === 'roof')
      return [
        'ZONE 1 · LENS ROOF',
        complete
          ? trace(state).count === 3
            ? 'Ward 33. She still thinks I’m dead.'
            : 'Find three witnesses on the Salt Quay Night Line.'
          : 'Search the glass archive for Nora.',
      ];
    return [
      'ZONE 1 · LENS OFFICES',
      hidden
        ? 'Stay low.'
        : pursuit
          ? 'Crouch by a desk or reach the far window.'
          : 'Find the open window past the turnstiles.',
    ];
  }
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
  if (p.vehicle && s >= length - 15)
    return [where, 'Stop and press T to approach the entrance on foot.'];
  if (s >= length - 5)
    return [
      where,
      state.lobby?.complete
        ? trace(state).count === 3
          ? 'Read the full record on the roof.'
          : 'Night Line · Find witnesses in three towns.'
        : 'Use E at the entrance to enter the Lens.',
    ];
  if (state.neighbours?.active) return [where, ''];
  if (run?.hostiles?.some((a) => a.active))
    return [where, 'Shake off the pursuit or stun your pursuer.'];
  if (p.vehicle) {
    const gap = gates[run?.paid] - s;
    if (gap < 32)
      return [
        where,
        run.favour || state.money >= tolls[run.paid]
          ? 'Drive up to the patrol. Use E to cross.'
          : 'Brake and park with T. Sell amber salvage with E.',
      ];
    return [
      where,
      'Y · Take the Halo to ' +
        (run?.paid === 4 ? 'the Lens' : 'the next patrol'),
    ];
  }
  if (s < 19)
    return [
      where,
      'First left for Salt Quay · Right for the Fold · B to cycle',
    ];
  if (s < 32 && lateral > 3)
    return [where, 'E for Salt Quay · T beside the coupe.'];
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
  keys: ['Slash'],
  init(ctx) {
    const hud = ctx.hud.root;
    const guide = ctx.hud.addStyle(`
      #hud:not(.telemetry) #cam :is(.rec,br,#ts),
      #hud:not(.telemetry) :is(#camR,#keys) {display:none}
      #hud:not(.telemetry) #hud-br::after{content:'M   Map     /   Controls'; white-space:pre; font:600 12px system-ui; color:#fffbecde;text-shadow:0 1px 4px black}
      #hud #loc, #hud #prompt, #hud #obj, #hud #toast {font-family:'Arial Narrow',system-ui,sans-serif;
        text-shadow:0 1px 5px #050915,0 1px 12px #050915;letter-spacing:0}
      #hud #loc{font-size:12px;letter-spacing:.08em;font-weight:750}
      #hud #obj{font-size:clamp(13px,1.1vw,17px);font-weight:550;line-height:1.32;text-align:center;
        width:max-content;max-width:76vw;bottom:7.5vh;letter-spacing:.008em;text-transform:none;background:linear-gradient(90deg,transparent,#09121da6 14%,#09121da6 86%,transparent);
        padding:8px 34px;backdrop-filter:none;border:0;box-sizing:border-box}
      #hud #prompt{font-weight:700;font-size:13px;letter-spacing:.035em;width:max-content;max-width:85vw;
        background:#0a101cba;padding:8px 12px 8px 7px}
      #hud #prompt b{display:inline-block;background:#f1deaa;border:0;color:#101624;text-shadow:none;font-weight:800;padding:2px 7px;margin-right:9px}
      #hud #toast{font-weight:550;width:min(75vw,580px);line-height:1.45}
      #hud.telemetry #keys{opacity:1;background:#070c16b8;padding:10px;max-width:80vw}
      #hud #thirst{width:clamp(90px,10vw,150px)}
    `);
    hud.classList.toggle('telemetry', ctx.params.get('perf') === '1');
    this.onKey = (_, e) => {
      if (e.code !== 'Slash' || e.repeat || !ctx.run.active) return false;
      hud.classList.toggle('telemetry');
      return true;
    };
    this.dispose = () => {
      guide.remove();
      hud.classList.remove('telemetry');
    };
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
