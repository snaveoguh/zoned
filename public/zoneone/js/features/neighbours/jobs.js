import { offsetsFor } from '../route/blocks.js';
// Locations use the causeway's (along, across) metre coordinates.
export const jobs = [
  {
    id: 'pump',
    name: 'Edda',
    title: 'Dry beds',
    at: [24, -7],
    pay: 8,
    kind: 'repair',
    brief: 'The dormitory is taking water. Open both blue valves for me.',
    thanks: 'Hear that? Pump’s running. Forty beds stay dry tonight.',
    stops: [
      { at: [24, -15], label: 'Open laundry valve' },
      { at: [46, -15], label: 'Open dormitory valve' },
    ],
  },
  {
    id: 'reel',
    name: 'Ivo',
    title: 'Last recording',
    at: [24, 7],
    pay: 5,
    kind: 'search',
    brief:
      'My sister’s tapes went in the locker with THREE copper bands. Can you find them?',
    thanks: 'That’s her laugh. I’d almost forgotten it.',
    stops: [
      { at: [24, 15], label: 'Search locker', bands: 1 },
      { at: [24, 27], label: 'Search locker', bands: 3 },
      { at: [46, 27], label: 'Search locker', bands: 2 },
    ],
  },
  {
    id: 'lights',
    name: 'Lin',
    title: 'Brownout',
    at: [46, -7],
    pay: 10,
    kind: 'relay',
    brief:
      'Start the lane lights in order. Two, one, three. A wrong switch trips the circuit.',
    thanks: 'Now I can see the stairs from here.',
    stops: [
      { at: [46, -27], label: 'Switch 1' },
      { at: [46, -20], label: 'Switch 2' },
      { at: [46, -14], label: 'Switch 3' },
    ],
    sequence: [1, 0, 2],
  },
  {
    id: 'blood',
    name: 'Sol',
    title: 'Cold chain',
    at: [46, 7],
    pay: 9,
    kind: 'rush',
    seconds: 24,
    brief:
      'Blood for the clinic. You’ve got 24 seconds. Take the inner alley to the far end.',
    thanks: 'The midwife got it in time. She left these for you.',
    stops: [{ at: [70, 14], label: 'Deliver blood to clinic' }],
  },
];

// Place inner jobs in the first accessible side street beyond each toll.
export function districts(gates) {
  if (jobs.length > 4) return;
  const starts = offsetsFor(gates);
  const [four, three, two, one] = gates.map((g) => starts.find((s) => s > g));
  jobs.push(
    {
      id: 'loom',
      name: 'Ro',
      title: 'Night shift',
      kind: 'relay',
      pay: 12,
      brief:
        'The looms fell silent. Reset the three contacts in order. Three, two, one.',
      thanks: 'That clatter means we eat tomorrow.',
      at: [four + 24, 7],
      stops: [15, 21, 28].map((x, i) => ({
        at: [four + 24, x],
        label: 'Contact ' + (i + 1),
      })),
      sequence: [2, 1, 0],
    },
    {
      id: 'rain',
      name: 'Nell',
      title: 'Salt burn',
      kind: 'repair',
      pay: 14,
      brief:
        'The rain tastes of salt. Flush the three irrigation lines before it hits the gardens.',
      thanks: 'Already running clear. Take a few credits.',
      at: [three + 24, -7],
      stops: [24, 46, 70].map((s, i) => ({
        at: [three + s, -14],
        label: 'Flush line ' + (i + 1),
      })),
    },
    {
      id: 'film',
      name: 'Venn',
      title: 'Proof of life',
      kind: 'search',
      pay: 16,
      brief:
        'They filed her as dead. Find the photo in the locker with ONE copper band.',
      thanks: 'That’s her. Alive last Tuesday. I’ll get this to her sons.',
      at: [two + 24, 7],
      match: 1,
      stops: [2, 3, 1].map((bands, i) => ({
        at: [two + 24, 14 + i * 7],
        label: 'Check archive',
        bands,
      })),
    },
    {
      id: 'bell',
      name: 'Ora',
      title: 'The last bell',
      kind: 'rush',
      seconds: 31,
      pay: 20,
      brief:
        'They seal the hearing in 31 seconds. Get this appeal to the far end of the outer alley.',
      thanks: 'The clerk took the appeal. We have one more night.',
      at: [one + 24, -7],
      stops: [{ at: [one + 70, -28], label: 'Post appeal' }],
    },
  );
  // Keep the centre of every crossing open for runners and riders.
  for (const job of jobs) {
    job.at[0] += 1.1;
    for (const stop of job.stops) stop.at[0] += 1.1;
  }
}

export function ledger() {
  const info = {
    active: null,
    earned: 0,
    done: [],
    target: null,
    remaining: 0,
    used: [],
    ready: false,
  };
  const active = () => jobs.find((j) => j.id === info.active);
  function clear() {
    Object.assign(info, {
      active: null,
      used: [],
      remaining: 0,
      ready: false,
      target: null,
    });
  }
  function reset() {
    clear();
    info.earned = 0;
    info.done = [];
  }
  function target() {
    const j = active();
    if (!j) return null;
    if (info.ready) return j.at;
    if (j.kind === 'relay') return j.stops[j.sequence[info.used.length]].at;
    return j.stops.find((_, i) => !info.used.includes(i)).at;
  }
  function start(j) {
    if (info.active || info.done.includes(j.id)) return false;
    info.active = j.id;
    info.remaining = j.seconds || 0;
    info.target = target();
    return true;
  }
  function use(i) {
    const j = active();
    if (!j || info.ready || !j.stops[i]) return null;
    if (j.kind === 'relay' && j.sequence[info.used.length] !== i) {
      info.used = [];
      info.target = target();
      return 'Power cut · Retry ' + j.sequence.map((n) => n + 1).join(' → ');
    }
    if (info.used.includes(i)) return null;
    info.used.push(i);
    info.ready =
      j.kind === 'search'
        ? j.stops[i].bands === (j.match || 3)
        : info.used.length === j.stops.length;
    info.target = target();
    if (info.ready) return 'Done · Return to ' + j.name;
    if (j.kind === 'search')
      return j.match === 1
        ? 'Empty. Look for one copper band.'
        : 'Empty. Look for three copper bands.';
    return j.kind === 'relay'
      ? 'Contact · ' + info.used.length + ' / 3'
      : 'Open · ' + info.used.length + ' / ' + j.stops.length;
  }
  function tick(dt) {
    if (info.remaining <= 0 || info.ready) return false;
    info.remaining = Math.max(0, info.remaining - dt);
    if (info.remaining > 0) return false;
    clear();
    return true;
  }
  function finish(j, state) {
    if (info.active !== j.id || !info.ready || info.done.includes(j.id))
      return false;
    state.money += j.pay;
    info.earned += j.pay;
    info.done.push(j.id);
    clear();
    return true;
  }
  function snapshot() {
    const { done, active, used, remaining } = info;
    return { done: [...done], active, used: [...used], remaining };
  }
  function restore(data) {
    reset();
    if (!Array.isArray(data?.done)) return;
    for (const j of jobs)
      if (data.done.includes(j.id)) {
        info.done.push(j.id);
        info.earned += j.pay;
      }
    const j = jobs.find((j) => j.id === data.active);
    if (!j || !start(j)) return;
    if (Array.isArray(data.used))
      for (const i of data.used) {
        if (Number.isInteger(i)) use(i);
      }
    if (j.seconds) {
      if (!Number.isFinite(data.remaining) || data.remaining <= 0) clear();
      else info.remaining = Math.min(j.seconds, data.remaining);
    }
  }
  return {
    info,
    active,
    clear,
    reset,
    start,
    use,
    tick,
    finish,
    snapshot,
    restore,
  };
}
