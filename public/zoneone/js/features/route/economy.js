export const tolls = [8, 14, 20, 26];
export const fees = [...tolls, 30];
export const items = ['salt', 'pump seal', 'tape', 'cuttings', 'ledger'];
export const halls = ['Cold Store', 'Pump Hall', 'Archive', 'Nursery', 'Vault'];
export function economy(gates) {
  const jobs = fees.map(() => 0); // 0 available, 1 requested, 2 carrying, 3 delivered
  const caches = [], favours = [];
  // Two finds suffice in each ward, with spares for anyone who missed one.
  gates.forEach((stop, i) => {
    const start = gates[i - 1] || 0;
    for (const [j, s] of [
      start + 3,
      start + 46,
      (start + stop) / 2,
      stop - 18,
      stop - 4,
    ].entries()) {
      if (i && j === 0) continue;
      caches.push({
        s,
        lane: j === 0 ? -0.48 : j % 2 ? 1.2 : -1.2,
        value: tolls[i] / 2,
        taken: false,
      });
    }
  });
  return {
    caches,
    jobs,
    collect(i) {
      if (jobs[i] !== 0 && jobs[i] !== 1) return false;
      jobs[i] = 2;
      return true;
    },
    visit(i, state) {
      if (jobs[i] === 2) {
        jobs[i] = 3;
        state.money += fees[i];
        return 'd';
      }
      if (jobs[i] === 0) jobs[i] = 1;
      return jobs[i] === 1 ? 'j' : 'v';
    },
    paid: 0,
    reset() {
      for (const c of caches) c.taken = false;
      jobs.fill(0);
      favours.length = 0;
      this.paid = 0;
    },
    snapshot() {
      return {
        jobs: jobs.slice(),
        favours: favours.slice(),
        paid: this.paid,
        taken: caches.map((c) => c.taken),
      };
    },
    restore(data, state, earnings = 0) {
      if (
        !Array.isArray(data?.taken) ||
        data.taken.length !== caches.length ||
        !Number.isInteger(data.paid) ||
        data.paid < 0 ||
        data.paid > gates.length
      )
        return false;
      // Rebuild the balance from collected salvage less fares, never a second payout.
      const progress = data.jobs ?? fees.map(() => 0);
      if (
        !Array.isArray(progress) ||
        progress.length !== jobs.length ||
        progress.some((v) => ![0, 1, 2, 3].includes(v))
      )
        return false;
      const spent = data.favours ?? [];
      if (!Array.isArray(spent) || spent.length > (state.neighbours?.done?.length ?? 0) ||
          new Set(spent).size !== spent.length ||
          spent.some(i => !Number.isInteger(i) || i < 0 || i >= data.paid)) return false;
      const balance =
        (Number.isSafeInteger(earnings) && earnings > 0 ? earnings : 0) +
        fees.reduce((sum, fare, i) => sum + (progress[i] === 3 ? fare : 0), 0) +
        caches.reduce(
          (n, c, i) => n + (data.taken[i] === true ? c.value : 0),
          0,
        ) -
        tolls.slice(0, data.paid).reduce((n, fare, i) => n + (spent.includes(i) ? 0 : fare), 0);
      if (balance < 0) return false;
      caches.forEach((c, i) => {
        c.taken = data.taken[i] === true;
      });
      jobs.splice(0, jobs.length, ...progress);
      favours.splice(0, favours.length, ...spent);
      this.paid = data.paid;
      state.money = balance;
      return true;
    },
    take(c, state) {
      if (!c || c.taken || !caches.includes(c)) return false;
      c.taken = true;
      state.money += c.value;
      return true;
    },
    hasFavour(state) {
      return (state.neighbours?.done?.length ?? 0) > favours.length;
    },
    pay(i, state) {
      if (i === this.paid && i < gates.length && this.hasFavour(state)) {
        favours.push(i);
        this.paid++;
        return true;
      }
      if (i !== this.paid || i >= gates.length || state.money < tolls[i])
        return false;
      state.money -= tolls[i];
      this.paid++;
      return true;
    },
    zone(s) {
      return 5 - gates.slice(0, this.paid).filter((g) => s > g).length;
    },
  };
}
