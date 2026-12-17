import { paths } from './trail.js';

// North up. Draw in metres and move only the pointer each frame.
export function valleyMap(panel, huts) {
  panel.innerHTML =
    '<small>Kilima / M close</small><b></b><svg viewBox="-100 -292 210 343" style="display:block;width:100%;height:min(55vh,450px);margin:12px 0"><rect x="-69" y="-263" width="148" height="298" fill="#143531"/></svg><footer></footer>';
  const svg = panel.querySelector('svg');
  function mark(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.append(node);
    return node;
  }
  for (const { x, z, w, d } of huts)
    mark('rect', {
      x: x - w / 2,
      y: z - d / 2,
      width: w,
      height: d,
      fill: '#73a29a',
    });
  for (let i = 0; i < 3; i++) {
    const points = Array.from(
      { length: 264 },
      (_, s) => paths(s)[i].toFixed(1) + ',' + -s,
    ).join(' ');
    mark('polyline', {
      fill: 'none',
      stroke: '#c09b6b',
      'stroke-width': i === 1 ? 3 : 1.5,
      points,
    });
  }
  for (const [y, name] of [
    [-263, 'SUN GATE'],
    [-243, 'Nori'],
    [-125, 'Sal'],
    [-23, 'Imani'],
    [4, 'HOME'],
  ]) {
    mark('circle', { cx: 5, cy: y, r: y === -263 ? 6 : 3, fill: '#ffd08c' });
    mark('text', {
      x: 16,
      y: y + 3,
      fill: '#ffdfab',
      'font-family': 'monospace',
      'font-size': 9,
    }).textContent = name;
  }
  const pointer = mark('path', {
    d: 'M0 -8 L5 5 L0 3 L-5 5Z',
    fill: '#68ffec',
    stroke: '#081820',
    'stroke-width': 1.4,
  });
  return ({ player: p, state }) => {
    pointer.setAttribute(
      'transform',
      'translate(' +
        p.pos.x +
        ' ' +
        p.pos.z +
        ') rotate(' +
        (-p.yaw * 180) / Math.PI +
        ')',
    );
    panel.querySelector('b').textContent = state.money + ' CR';
    const t = state.trailTrade;
    panel.querySelector('footer').textContent =
      t.chase === 1
        ? 'Follow the red signal. E to take back your purse.'
        : state.outback?.stub === 1
          ? 'Look under the wind pump west of the bar for the ferry stub.'
          : t.first === 0
            ? 'Imani needs a runner. Or head straight for the brass sun.'
            : t.first === 1
              ? 'Take the filter to Sal at the wells.'
              : t.second === 0
                ? 'Ask Sal for the letters.'
                : t.second === 1
                  ? 'Bring the letters to Nori near Sun Gate.'
                  : 'Press E under the brass sun to enter the Fold.';
  };
}
