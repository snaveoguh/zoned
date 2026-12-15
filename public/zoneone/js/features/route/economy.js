export const tolls = [8, 14, 20, 26];
export function economy(gates) {
  const caches = [];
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
    paid: 0,
    reset() {
      for (const c of caches) c.taken = false;
      this.paid = 0;
    },
    take(c, state) {
      if (!c || c.taken || !caches.includes(c)) return false;
      c.taken = true;
      state.money += c.value;
      return true;
    },
    pay(i, state) {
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
