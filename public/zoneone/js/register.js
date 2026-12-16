// Optional art reference. Uses the exact same catalog entries as the game.
import { characters } from './features/catalog/people.js';
import { buildings } from './features/catalog/buildings.js';
import { locate } from './features/catalog/locations.js';
const el = (id) => document.getElementById(id);
const state = new URLSearchParams(location.search);
let sites = state.get('view') === 'buildings',
  page = Math.max(0, Number(state.get('page')) | 0);
el('search').value = state.get('q') || '';
const looks = [
  'Indigo mantle · gold braid',
  'Ferry jacket · red visor',
  'Kiln apron · ceramic charms',
  'Split coat · lime lacing',
];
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
    `<article><button class="plate" aria-label="Enlarge ${a.name}"><img src="./assets/register/${sites ? 'buildings' : 'people'}/${a.id}.webp" alt="${a.name}" width="448" height="448" decoding="async"></button><small>` +
    String(a.id + 1).padStart(3, '0') +
    ' &nbsp; ' +
    subtitle +
    '</small>' +
    '<h2>' +
    a.name +
    '</h2><small>' +
    (sites
      ? 'The Fold'
      : (looks[a.id] ?? a.garment + ' · ' + a.headwear + ' · ' + a.pattern)) +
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
          sites ? '' : looks[a.id],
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
    ? '500 buildings in the Fold. Enlarge a study or visit its block in the game.'
    : '500 residents of Salt Quay. Enlarge a portrait or meet its subject in a separate game session.';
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

const viewer = el('viewer');
el('cards').onclick = (event) => {
  const plate = event.target.closest('.plate');
  if (!plate) return;
  const article = plate.closest('article');
  el('study').replaceChildren(plate.querySelector('img').cloneNode());
  el('caption').textContent = article.querySelector('h2').textContent;
  el('visit').replaceChildren(article.querySelector('a').cloneNode(true));
  viewer.showModal();
};
el('close').onclick = () => viewer.close();
viewer.onclick = (event) => {
  if (event.target === viewer) viewer.close();
};
