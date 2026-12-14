// Flood fill backwards from the nearest reachable cell to the player.
export function navigation(boxes, O) {
  const W = 66,
    N = W * 46;
  const free = new Uint8Array(N),
    queue = new Int32Array(N),
    parent = new Int32Array(N);
  const x = (i) => O.x + (i % W) * 0.2,
    z = (i) => O.z + Math.floor(i / W) * 0.2;
  const obstacles = boxes.filter(
    (b) => b.max.y > O.y + 0.15 && b.min.y < O.y + 0.66,
  );
  for (let i = 0; i < N; i++)
    free[i] =
      i % W > 0 &&
      i % W < W - 1 &&
      i >= W &&
      i < N - W &&
      !obstacles.some(
        (b) =>
          x(i) > b.min.x - 0.22 &&
          x(i) < b.max.x + 0.22 &&
          z(i) > b.min.z - 0.22 &&
          z(i) < b.max.z + 0.22,
      );
  function nearest(p) {
    let best = -1,
      d = Infinity;
    for (let i = 0; i < N; i++)
      if (free[i]) {
        const r = (x(i) - p.x) ** 2 + (z(i) - p.z) ** 2;
        if (r < d) {
          d = r;
          best = i;
        }
      }
    return best;
  }
  return (a, b) => {
    const start = nearest(a),
      end = nearest(b);
    if (start < 0 || end < 0) return [];
    parent.fill(-1);
    queue[0] = start;
    parent[start] = start;
    let tail = 1;
    for (let i = 0; i < tail; i++) {
      const j = queue[i];
      if (j === end) break;
      for (const k of [j - 1, j + 1, j - W, j + W])
        if (free[k] && parent[k] < 0) {
          parent[k] = j;
          queue[tail++] = k;
        }
    }
    if (parent[end] < 0) return [];
    // Remove the grid stair-step along clear diagonals. Test the two
    // neighbouring cells at corners to avoid cutting through chair legs.
    function clear(from, to) {
      const a = from % W,
        b = Math.floor(from / W),
        dx = (to % W) - a,
        dy = Math.floor(to / W) - b;
      const n = 2 * Math.max(Math.abs(dx), Math.abs(dy));
      let lastX = a,
        lastY = b;
      for (let i = 1; i <= n; i++) {
        const X = Math.round(a + (dx * i) / n),
          Y = Math.round(b + (dy * i) / n);
        if (!free[X + Y * W] || !free[lastX + Y * W] || !free[X + lastY * W])
          return false;
        lastX = X;
        lastY = Y;
      }
      return true;
    }
    const result = [];
    for (let j = end; j !== start;) {
      result.push({ x: x(j), z: z(j) });
      let k = parent[j];
      while (k !== start && clear(j, parent[k])) k = parent[k];
      j = k;
    }
    return result.reverse();
  };
}
