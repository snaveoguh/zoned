// Each encounter is confined to a single straight street. Turning down a
// cross street breaks pursuit. Never remove more than the current balance.
export function pursue(a, s, lateral, dt, state, toast) {
  const along = s - a.s,
    across = lateral - a.lane;
  const d = Math.hypot(along, across);
  const inLane = Math.abs(lateral - a.street) < (a.guard ? 3.9 : 1.93);
  const near = inLane && Math.abs(s - a.home) < (a.guard ? 17 : 12);
  if (a.stun > 0) {
    if (a.loot) {
      state.money += a.loot;
      toast('Recovered ' + a.loot + ' CR', 1700);
      a.loot = 0;
    }
    a.done = true;
    a.active = false;
    a.stun = Math.max(0, a.stun - dt);
    return;
  }
  if (!a.active && !a.done && near && d < (a.guard ? 11 : 7)) {
    a.active = true;
    toast(
      a.guard
        ? 'Corrupt patrol · X to stun or turn off the main road'
        : 'Pickpocket · Keep moving or use X',
      2200,
    );
  }
  if (!near || a.done) a.active = false;
  a.contact = a.active && d < 1.55 ? a.contact + dt : 0;
  if (a.contact >= 0.5) {
    a.loot = Math.min(a.guard ? 3 : 2, state.money);
    state.money -= a.loot;
    a.done = true;
    a.active = false;
    toast(
      a.loot
        ? 'Lost ' + a.loot + ' CR · Stun the thief to recover it'
        : 'They found no credits',
      2200,
    );
  }
  // A thief carrying the take remains targetable until the player gets away.
  if (a.loot && near) a.active = true;
  const fleeing = a.loot && near;
  const dir = fleeing
    ? a.s > a.home
      ? 1
      : -1
    : Math.sign(a.active ? along : a.home - a.s);
  const amount = fleeing
    ? 3.1 * dt
    : Math.min(
        Math.abs(a.active ? along : a.home - a.s),
        (a.active ? (a.guard ? 5.8 : 3.4) : 1.2) * dt,
      );
  a.s = Math.max(a.low, Math.min(a.high, a.s + dir * amount));
  const lane = a.active && !fleeing ? lateral : a.street;
  a.lane += Math.max(-dt * 3, Math.min(dt * 3, lane - a.lane));
}
