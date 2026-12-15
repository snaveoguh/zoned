import { lap } from './orbit.js';

// Four repetitions per orbit, one approach board and one exit per sector.
export const span = lap / 24;
export const names = [
  'Pump Courts',
  'Relay Row',
  'Orchid Galleries',
  'Aureate Court',
  'The Lens',
  'Silt Exchange',
];
export function nextExit(s, paid) {
  const sector = Math.floor((s + span / 192) / span);
  const index = ((sector % 6) + 6) % 6;
  return {
    index,
    name: names[index],
    at: (sector + 1 - 1 / 192) * span,
    open: index === 5 || index <= paid,
    zone: index === 5 ? 5 : Math.max(1, 4 - index),
  };
}
export function landing(index, paid, gates, end) {
  if (index === 5) return 20;
  if (index > paid) return null;
  if (index === 4) return end - 12;
  // Arrive beside existing salvage, on the legal side of the patrol.
  return gates[index] + (paid === index ? -22 : 12);
}

// Keep each stream evenly spaced. Only nearby cars need render objects.
// The inside passing lane stays clear. The player's starting lane has a gap.
export function flow(s, time, start = 0, x = 0, delays = new Map()) {
  const cars = [];
  for (const [lane, speed, count, offset] of [
    [-10, 29, 54, 51],
    [-6, 38, 51, 98],
    [-2, 41, 39, 226],
    [6, 34, 52, 68],
    [10, 25, 67, 29],
  ]) {
    const spacing = lap / count;
    let origin = start + offset + speed * time - (delays.get(lane) || 0);
    // Hold the approaching stream behind a stopped driver.
    if (Math.abs(lane - x) < 1.91) {
      const behind = origin + Math.floor((s - origin) / spacing) * spacing;
      const wait = behind - s + 6;
      if (wait > 0) {
        delays.set(lane, (delays.get(lane) || 0) + wait);
        origin -= wait;
      }
    }
    const first = Math.ceil((s - 100 - origin) / spacing);
    for (let j = first; ; j++) {
      const at = origin + j * spacing;
      if (at > s + 410) break;
      cars.push({ s: at, lane, speed, id: ((j % count) + count) % count });
    }
  }
  return cars;
}
export function follow(car, traffic) {
  for (const other of traffic) {
    const d = other.s - car.s;
    if (Math.abs(other.lane - car.x) >= 1.91 || d < 0 || d > 6) continue;
    if (car.speed > other.speed) {
      car.speed = other.speed;
      car.s = Math.min(car.s, other.s - 5);
    }
  }
}
