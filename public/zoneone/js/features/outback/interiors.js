import * as T from 'three';
import { cottage } from './cottage.js';

const households = [
  [
    'Weaver',
    'Mend the loom',
    'The shuttle catches again. A length of mourning cloth is on the frame.',
    'A receipt for six indigo coats, delivered to the north gate.',
  ],
  [
    'Mapmaker',
    'Sort the charts',
    'You save a week of surveying. The cartographer marks a safe trail.',
    'In the margin, a note reads “The old well divides the three paths.”',
  ],
  [
    'Tea seller',
    'Pack the tea',
    'Twelve parcels bound for the night train. Tea leaves cling to your sleeves.',
    'One order is always left by the window for a passenger who never came home.',
  ],
  [
    'Lamplighter',
    'Refill the lamps',
    'The next watch will have light. Someone has left two coins for you.',
    'A brass tag bears a station name. Night Loom.',
  ],
  [
    'Dyer',
    'Hang the yarn',
    'The first twist of yarn turns violet. The household leaves a small tip.',
    'A faded ferry ticket, folded into a bird. The return half is unused.',
  ],
  [
    'Archivist',
    'Bind water records',
    'A rain ledger is whole again. The lost page lists the missing wells.',
    'The oldest spring was buried beneath the road to the Sun Gate.',
  ],
];
export function interiors(ctx, root, huts, rep) {
  const { state, player: p, hud, camera } = ctx;
  const area = state.outback;
  const homes = huts.filter((h) => h.roof);
  const ledger = new Uint8Array(homes.length);
  const origin = new T.Vector3(0, 950, -32);
  const inner = new T.Box3(
    origin.clone().add(new T.Vector3(-3.04, 0.19, -2.61)),
    origin.clone().add(new T.Vector3(3.04, 2.87, 2.61)),
  );
  const local = new T.Vector3();
  let visit = null;
  function balance() {
    area.cottageEarnings = ledger.reduce(
      (sum, n, i) => sum + (n & 2 ? 2 : n & 4 ? 5 + (i % 4) : 0),
      0,
    );
  }
  function entrance() {
    if (
      !p.enabled ||
      !p.grounded ||
      p.vehicle ||
      p.skate ||
      p.bicycle ||
      !ctx.run.active ||
      state.parkour?.move ||
      Math.abs(p.pos.y - root.position.y) > 0.34
    )
      return -1;
    local.copy(p.pos).sub(root.position);
    return homes.findIndex(
      (h) =>
        Math.abs(local.x - h.x) < 1.23 &&
        Math.abs(local.z - h.z) >= h.d * 0.5 &&
        Math.abs(local.z - h.z) < h.d * 0.5 + 1.87,
    );
  }
  const panel = hud.addPanel(document.createElement('div'), { slot: 'tl' });
  panel.style.cssText =
    'background:#17121be3;color:#ffe6ac;padding:9px 13px;font:600 12px/1.65 monospace;white-space:pre-line;border-left:2px solid #ff9d42';
  panel.hidden = true;
  function refresh() {
    const { id, side } = visit;
    const n = ledger[id];
    const help = side > 0 ? 'RIGHT' : 'LEFT',
      loot = side > 0 ? 'LEFT' : 'RIGHT';
    panel.textContent =
      visit.name +
      ' · ' +
      state.money +
      ' CR\n' +
      (n & 6
        ? n & 2
          ? 'WORK FINISHED'
          : 'TILL EMPTY'
        : help + ' · HELP   /   ' + loot + ' · STEAL') +
      '\n' +
      (n & 1 ? '' : 'WINDOW · SEARCH   /   ') +
      'DOOR · LEAVE';
  }
  function target() {
    local.copy(p.pos).sub(origin);
    if (local.z > 1.36 && Math.abs(local.x) < 1.25) return 'exit';
    if (local.z < -0.99 && Math.abs(local.x) < 1.19) return 'search';
    if (Math.abs(local.z) < 1.48 && Math.abs(local.x) > 1.06)
      return local.x * visit.side > 0 ? 'help' : 'take';
  }
  function prompt() {
    if (!visit) {
      const id = entrance();
      return id < 0
        ? null
        : 'ENTER · ' +
            households[id % 6][0].toUpperCase() +
            ' HOUSE ' +
            (id + 1);
    }
    const { id } = visit,
      n = ledger[id];
    switch (target()) {
      case 'exit':
        return 'LEAVE COTTAGE';
      case 'search':
        return n & 1 ? 'READ NOTE' : 'SEARCH THE WINDOW DESK';
      case 'help':
        return n & 6
          ? null
          : households[id % 6][1].toUpperCase() + ' · HELP +3 REP';
      case 'take':
        return n & 6 ? null : 'STEAL ' + (5 + (id % 4)) + ' CR · −5 REP';
      default:
        return null;
    }
  }
  function move(pos, yaw, pitch) {
    p.pos.copy(pos);
    p.yaw = yaw;
    p.pitch = pitch;
    p.grounded = true;
    p.speed = 0;
    p.vel.set(0, 0, 0);
    p.viewPan = 1;
    p.placeCamera(0);
  }
  function leave(warp) {
    if (!visit) return;
    p.col = visit.original;
    if (warp) move(visit.returnPoint, visit.yaw, visit.pitch);
    visit.room.dispose();
    visit = area.interior = null;
    panel.hidden = true;
  }
  function enter(id) {
    const name = households[id % 6][0].toUpperCase() + ' HOUSE ' + (id + 1);
    const side = id % 2 ? -1 : 1;
    const room = cottage(ctx, origin, id, side);
    visit = {
      id,
      side,
      name,
      room,
      original: p.col,
      returnPoint: p.pos.clone(),
      yaw: p.yaw + Math.PI,
      pitch: -0.06,
    };
    area.interior = { returnPoint: visit.returnPoint, name };
    p.col = room.colliders;
    move(origin.clone().add(new T.Vector3(0, 0, 1.68)), 0, -0.11);
    camera.position.clamp(inner.min, inner.max);
    refresh();
    panel.hidden = false;
  }
  const reset = ctx.events.on('run:started', () => {
    leave(false);
    ledger.fill(0);
    balance();
  });
  const forget = ctx.run.persist('cottages', {
    get: () => Array.from(ledger),
    set: (data) => {
      if (
        Array.isArray(data) &&
        data.length === ledger.length &&
        data.every((n) => Number.isInteger(n) && n >= 0 && n <= 5)
      ) {
        ledger.set(data);
        balance();
      }
    },
  });
  balance();
  return {
    get inside() {
      return !!visit;
    },
    prompt,
    interact() {
      if (!visit) {
        const id = entrance();
        if (id < 0) return false;
        enter(id);
        return true;
      }
      const { id } = visit;
      const which = target();
      if (which === 'exit') {
        leave(true);
        return true;
      }
      if (which === 'search') {
        ledger[id] |= 1;
        hud.toast(households[id % 6][3], 5000);
      } else if ((which === 'help' || which === 'take') && !(ledger[id] & 6)) {
        const help = which === 'help',
          amount = help ? 2 : 5 + (id % 4);
        ledger[id] |= help ? 2 : 4;
        state.money += amount;
        balance();
        rep.earn(help ? 3 : -5, help ? 'Household help' : 'Stole from a home');
        hud.toast(
          '+' +
            amount +
            ' CR · ' +
            (help
              ? households[id % 6][2]
              : 'The household will remember the missing wages.'),
          5100,
        );
      }
      refresh();
      return true;
    },
    update() {
      if (!visit) return;
      if (!area.active || !ctx.run.active) {
        leave(false);
        return;
      }
      local.copy(p.pos).sub(origin);
      if (
        Math.abs(local.x) > 3.2 ||
        Math.abs(local.z) > 2.8 ||
        local.y < -0.3 ||
        local.y > 3
      )
        move(origin, 0, 0);
      camera.position.clamp(inner.min, inner.max);
    },
    dispose() {
      leave(true);
      reset();
      forget();
      panel.remove();
    },
  };
}
