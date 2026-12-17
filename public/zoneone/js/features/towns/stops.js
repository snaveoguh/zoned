// Parcel coordinates persist across the Fold's floating-origin shifts.
export const stops = [
  { id: 0, name: 'Brineglass', x: 29, z: 29 },
  { id: 1, name: 'Rootwake', x: 39, z: 40 },
  { id: 2, name: 'Night Loom', x: 17, z: 62 },
];

export const briefs = [
  {
    name: 'Safi',
    trade: 'Salt Office',
    fee: 12,
    tint: 0xff7262,
    staff: 0,
    start: 'They sealed our wells after the surge. Check the salinity meter.',
    first: 'Read the well meter',
    second: 'Open the rinse line',
    middle: 'The intake is clear. Open the rinse line before the tide turns.',
    end: 'My brother took tea to a midwife at the clinic. Nora. He kept the receipt.',
  },
  {
    name: 'Tamu',
    trade: 'Canopy Service',
    fee: 15,
    tint: 0x82ecae,
    staff: 1,
    start: 'The sap pumps went quiet. Check the roof battery.',
    first: 'Charge the battery',
    second: 'Restart the pump',
    middle: 'We have power. Prime the pump for the nursery.',
    end: 'I found Nora’s initials on a seed tray. She’s growing mint at the ward.',
  },
  {
    name: 'Ziya',
    trade: 'Signal House',
    fee: 18,
    tint: 0xb294ff,
    staff: 2,
    start: 'I lost the night ferry on the radio. Tune our relay.',
    first: 'Tune the relay',
    second: 'Light the beacon',
    middle: 'Six people out there. Switch on the landing light.',
    end: 'They made it. A passenger saw a midwife on the Lens train.',
  },
];
export const points = [
  [10, 24],
  [5, 13],
  [10, 5],
  [10, 24],
];
export function advance(shift, id) {
  const phase = shift[id];
  if (!Number.isInteger(phase) || phase < 0 || phase >= 4) return 0;
  shift[id]++;
  return phase === 3 ? briefs[id].fee : 0;
}
