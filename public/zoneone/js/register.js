// Optional art reference. Uses the exact same catalog entries as the game.
import { characters } from './features/catalog/people.js';
import { buildings } from './features/catalog/buildings.js';
import { locate } from './features/catalog/locations.js';
const el = (id) => document.getElementById(id);
const state = new URLSearchParams(location.search);
let sites = state.get('view') === 'buildings',
  page = Math.max(0, Number(state.get('page')) | 0);
el('search').value = state.get('q') || '';
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function textile(a) {
  const c = hex(a.cloth),
    t = hex(a.trim),
    d = hex(a.trousers);
  const pattern = { stripe: 14, plain: 64, check: 36, border: 52 }[a.pattern];
  const second = a.pattern === 'check' ? t + '88' : 'transparent';
  return (
    '<div class="fabric" style="background-image:repeating-linear-gradient(88deg,#eee4 0 1px,#0004 1px 2px),repeating-linear-gradient(0deg,#0004 0 1px,#fff3 1px 2px),repeating-linear-gradient(0deg,transparent 0 14px,' +
    second +
    ' 14px 19px),repeating-linear-gradient(112deg,' +
    c +
    ' 0 ' +
    (pattern - 6) +
    'px,' +
    t +
    ' ' +
    (pattern - 6) +
    'px ' +
    (pattern - 4) +
    'px,' +
    d +
    ' ' +
    (pattern - 4) +
    'px ' +
    pattern +
    'px);border-bottom:5px solid ' +
    t +
    '"></div>'
  );
}
function drawing(a) {
  let s = '<svg viewBox="0 0 250 190" aria-label="Massing study">';
  const line = (points, c) => {
    s +=
      '<polygon stroke="#0e2425" stroke-width=".8" fill="' +
      c +
      '" points="' +
      points
        .map(([x, z, y]) =>
          [125 + 87 * (x - z), 141 + 37 * (x + z) - 116 * y].join(','),
        )
        .join(' ') +
      '"/>';
  };
  line(
    [
      [-0.58, -0.58, 0],
      [0.58, -0.58, 0],
      [0.58, 0.58, 0],
      [-0.58, 0.58, 0],
    ],
    '#345351',
  );
  for (const [x, z, w, d, h] of [...a.parts].sort(
    (a, b) => a[0] + a[1] - b[0] - b[1],
  )) {
    const l = x - w / 2,
      r = x + w / 2,
      t = z - d / 2,
      b = z + d / 2;
    line(
      [
        [l, b, 0],
        [r, b, 0],
        [r, b, h],
        [l, b, h],
      ],
      '#658e8b',
    );
    line(
      [
        [r, t, 0],
        [r, b, 0],
        [r, b, h],
        [r, t, h],
      ],
      '#335958',
    );
    for (let i = 0.11; i < h - 0.03; i += 0.115)
      line(
        [
          [l, b, i],
          [r, b, i],
          [r, b, i + 0.026],
          [l, b, i + 0.026],
        ],
        '#c9a873',
      );
    line(
      [
        [l, t, h],
        [r, t, h],
        [r, b, h],
        [l, b, h],
      ],
      '#bad8c9',
    );
  }
  return s + '</svg>';
}
function card(a) {
  const plot = sites ? locate(a.id) : null;
  const subtitle = sites ? a.trade + ' / ' + a.roof : a.occupation;
  const detail = sites
    ? 'Block ' +
      plot.x +
      ' / ' +
      plot.z +
      ' · ' +
      Math.round(plot.plot.h) +
      ' m'
    : a.history;
  return (
    '<article><small>' +
    String(a.id + 1).padStart(3, '0') +
    ' &nbsp; ' +
    subtitle +
    '</small>' +
    (sites ? drawing(a) : textile(a)) +
    '<h2>' +
    a.name +
    '</h2><small>' +
    (sites ? 'The Fold' : a.garment + ' · ' + a.headwear + ' · ' + a.pattern) +
    '</small><p>' +
    detail +
    '</p><a href="./?gi=fast&wake=0&save=0&tour=' +
    (sites ? 'building' : 'person') +
    '&id=' +
    a.id +
    '">' +
    (sites ? 'Visit this block' : 'Meet at Salt Quay') +
    ' ↗</a></article>'
  );
}
// Mix the 25 families in the browser. Keep stable IDs in exported data.
const exhibits = buildings.map((_, i) => buildings[(i * 137) % 500]);
const list = () => (sites ? exhibits : characters);
function render() {
  const q = el('search').value.toLowerCase().trim();
  const filtered = list().filter((a) =>
    q
      .split(/\s+/)
      .every((w) =>
        [
          a.name,
          a.occupation,
          a.history,
          a.headwear,
          a.garment,
          a.trade,
          a.roof,
          a.pattern,
          String(a.id + 1).padStart(3, '0'),
        ]
          .join(' ')
          .toLowerCase()
          .includes(w),
      ),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  page = Math.min(page, pages - 1);
  const start = page * 12;
  el('people').setAttribute('aria-pressed', !sites);
  el('sites').setAttribute('aria-pressed', sites);
  el('about').textContent = sites
    ? 'Explore 500 buildings across the Fold. The drawings show the main volumes. Visit a block to see its shops, roof and street details.'
    : 'Meet 500 residents of Salt Quay. Each swatch shows a clothing palette. Visits open a separate preview and leave your run untouched.';
  el('search').placeholder = sites
    ? 'Search by plan, trade or roof'
    : 'Search by name, trade or fabric';
  el('count').textContent = filtered.length
    ? start +
      1 +
      '–' +
      Math.min(start + 12, filtered.length) +
      ' of ' +
      filtered.length
    : 'No matches. Try a shorter search.';
  el('cards').innerHTML = filtered
    .slice(start, start + 12)
    .map(card)
    .join('');
  el('prev').disabled = page === 0;
  el('next').disabled = page + 1 === pages;
  el('number').textContent = page + 1 + ' / ' + pages;
  history.replaceState(
    null,
    '',
    '?' +
      new URLSearchParams({ view: sites ? 'buildings' : 'people', page, q }),
  );
}
for (const id of ['sites', 'people'])
  el(id).onclick = () => {
    sites = id === 'sites';
    page = 0;
    el('search').value = '';
    render();
  };
el('search').oninput = () => {
  page = 0;
  render();
};
for (const id of ['prev', 'next'])
  el(id).onclick = () => {
    page += id === 'next' ? 1 : -1;
    render();
    el('count').scrollIntoView();
  };
el('download').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(sites ? buildings : characters, null, 2)], {
      type: 'application/json',
    }),
  );
  a.download = sites ? 'zone-one-buildings.json' : 'zone-one-people.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
render();
