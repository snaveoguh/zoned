// One ledger per run, indexed by absolute parcel and shop slot. Two copies of
// the same building kit are different employers even after the world shifts.
const trades = [
  [
    'woven sail',
    'Cut a sail',
    'Trace the warp',
    'Splice the hem',
    'Scan for tears',
    'Wind the spare thread',
  ],
  [
    'tea brick',
    'Blend night tea',
    'Read the tasting notes',
    'Roast the leaves',
    'Check the kettle',
    'Press the blend',
  ],
  [
    'ink roll',
    'Print ferry notices',
    'Set the type',
    'Ink the rollers',
    'Check registration',
    'Pull a proof',
  ],
  [
    'fare strip',
    'Restore a rail pass',
    'Read the route',
    'Clean the contacts',
    'Test the pass',
    'Stamp the seal',
  ],
  [
    'seed tin',
    'Save a seed bank',
    'Read the rain gauge',
    'Sort the pods',
    'Log the strains',
    'Seal the seeds',
  ],
];
const stations = ['LEFT COUNTER', 'RIGHT CONSOLE', 'REAR BENCH'];
const customers = [
  'the observatory',
  'the water guild',
  'the rooftop growers',
  'night radio',
];
// Positive codes need the console, negative codes need the bench.
const orders = [
  [2, -3, 4],
  [-3, 4, -5],
  [2, -5],
  [-3, 2, -5, 4],
];
const stationFor = (code) => (code > 0 ? 1 : code < 0 ? 2 : 0);
const sold = 1,
  stolen = 2,
  paid = 4;
const validKey = /^-?\d+,-?\d+,\d+$/;

export function activities(ctx) {
  const { state, hud } = ctx;
  const ledger = new Map();
  const stock = trades.map(() => 0);
  let earned = 0;
  function reset() {
    earned = 0;
    stock.fill(0);
    ledger.clear();
  }
  function recipe(id) {
    const shop = Math.floor(id / 4) % 5,
      cap = id % 4;
    const order = orders[(cap + Math.floor(id / 20)) % 4];
    return {
      shop,
      order,
      fee: 4 + order.length + cap,
      loot: 9 + cap,
      customer: customers[cap],
    };
  }
  function inspect(key, spec) {
    const { shop, order, fee, loot, customer } = recipe(spec.id);
    const entry = ledger.get(key) ?? { id: spec.id, step: 0, flags: 0 };
    const { step, flags } = entry;
    const done = !!(flags & (stolen | paid));
    const code = !done && step ? (order[step - 1] ?? 0) : 0;
    const target = stationFor(code);
    const goods = stock.findIndex((count, i) => count && i !== shop);
    const line = trades[shop];
    const task = code
      ? line[Math.abs(code)]
      : step
        ? 'Collect ' + fee + ' CR'
        : line[1] + ' · ' + fee + ' CR';
    return {
      entry,
      shop,
      fee,
      loot,
      customer,
      done,
      target,
      goods,
      line,
      task,
    };
  }
  function prompt(key, spec, station) {
    const { entry, loot, done, target, goods, task } = inspect(key, spec);
    if (!done && target === station) return task.toUpperCase();
    if (!done && !entry.step && station === 1)
      return 'STEAL ' + loot + ' CR · −10 RESPECT · +1 ★';
    if (station === 2 && !(entry.flags & sold) && goods >= 0 && !entry.step)
      return 'TRADE ' + trades[goods][0].toUpperCase() + ' · +5 CR';
    if (!done) return 'CHECK ORDER · ' + stations[target];
    return station === 2 ? 'CHECK TRADE STOCK' : 'READ DISPATCH';
  }
  function reward(amount, rep, why) {
    earned += amount;
    state.money += amount;
    state.respect?.earn(rep, why);
  }
  function interact(key, spec, station) {
    const {
      entry,
      shop,
      fee,
      loot,
      customer,
      done,
      target,
      goods,
      line,
      task,
    } = inspect(key, spec);
    const tell = (text) => hud.toast(text, 4500);
    if (!done && station === target) {
      ledger.set(key, entry);
      if (entry.step && !target) {
        entry.flags |= paid;
        entry.step = 0;
        stock[shop]++;
        reward(fee, 3, line[1]);
        tell(
          '+' +
            fee +
            ' CR · +3 respect · Trade your ' +
            line[0] +
            ' at a different trade’s rear bench.',
        );
      } else {
        entry.step++;
        const next = inspect(key, spec);
        tell(
          (entry.step === 1 ? 'Order for ' + customer : 'Step complete') +
            ' · ' +
            stations[next.target] +
            ' · ' +
            next.task,
        );
      }
    } else if (!done && !entry.step && station === 1) {
      entry.flags |= stolen;
      ledger.set(key, entry);
      reward(loot, -10, 'Stole the day’s receipts');
      state.route?.report?.();
      tell('+' + loot + ' CR · The owner reported you. No work here now.');
    } else if (
      station === 2 &&
      !(entry.flags & sold) &&
      goods >= 0 &&
      !entry.step
    ) {
      entry.flags |= sold;
      ledger.set(key, entry);
      stock[goods]--;
      reward(5, 1, 'Filled a trade order');
      tell(
        'Sold a ' +
          trades[goods][0] +
          ' to ' +
          customer +
          ' · +5 CR · +1 respect',
      );
    } else if (!done) {
      tell(stations[target] + ' · ' + task);
    } else if (station === 2) {
      tell(
        entry.flags & sold
          ? 'Their shelves are full.'
          : 'Bring goods from a different trade to sell here.',
      );
    } else {
      tell(
        entry.flags & stolen
          ? 'Dispatch suspended. The till is empty.'
          : 'Order delivered to ' +
              customer +
              '. Take your goods to a different trade.',
      );
    }
    return true;
  }
  const off = ctx.events.on('run:started', reset);
  const forget = ctx.run.persist('foldJobs', {
    get: () => ({
      entries: [...ledger].map(([key, e]) => [key, e.id, e.step, e.flags]),
      stock: stock.slice(),
    }),
    set(data) {
      if (
        !Array.isArray(data?.entries) ||
        !Array.isArray(data.stock) ||
        data.stock.length !== stock.length
      )
        return;
      const restored = new Map(),
        supplied = stock.map(() => 0);
      let sales = 0,
        balance = 0;
      for (const row of data.entries) {
        if (!Array.isArray(row)) return;
        const [key, id, step, flags] = row;
        if (
          typeof key !== 'string' ||
          !validKey.test(key) ||
          restored.has(key) ||
          !Number.isInteger(id) ||
          id < 0 ||
          id >= 500
        )
          return;
        const { shop, order, fee, loot } = recipe(id);
        if (
          !Number.isInteger(flags) ||
          flags < 0 ||
          flags > 5 ||
          !Number.isInteger(step) ||
          step < 0 ||
          step > order.length + 1 ||
          (step && flags > 1)
        )
          return;
        if (flags & sold) {
          sales++;
          balance += 5;
        }
        if (flags & paid) {
          supplied[shop]++;
          balance += fee;
        }
        if (flags & stolen) balance += loot;
        restored.set(key, { id, step, flags });
      }
      for (let i = 0; i < stock.length; i++) {
        const n = data.stock[i];
        if (!Number.isInteger(n) || n < 0 || n > supplied[i]) return;
        sales -= supplied[i] - n;
      }
      if (sales) return;
      reset();
      for (const [key, value] of restored) ledger.set(key, value);
      data.stock.forEach((n, i) => (stock[i] = n));
      earned = balance;
    },
  });
  state.foldJobs = {
    get earned() {
      return earned;
    },
  };
  return {
    prompt,
    interact,
    dispose() {
      off();
      forget();
      delete state.foldJobs;
    },
  };
}
