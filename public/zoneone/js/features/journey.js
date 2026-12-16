import { valleyMap } from "./outback/map.js";
import { registerSystem } from '../systems.js';
import { tolls, items, halls } from './route/economy.js';
import { shops } from './route/districts.js';
import { names } from './driving/junctions.js';

// A live strip map. Use only the run's authoritative state, even after resume.
registerSystem({
  id: 'journey',
  keys: ['KeyM'],
  init(ctx) {
    const { hud, state, events } = ctx;
    const panel = hud.addPanel(document.createElement('aside'), {
      slot: 'free',
    });
    panel.id = 'journey';
    panel.hidden = true;
    hud.addKeyHint('M route');
    const style = hud.addStyle(`
      #journey{position:absolute;left:4%;top:50%;transform:translateY(-50%);width:min(360px,88vw);box-sizing:border-box;
        background:linear-gradient(108deg,#081820fa,#071014eb);padding:21px 23px;color:#e2edef;
        font:13px/1.45 system-ui;text-transform:none;letter-spacing:normal;text-align:left;border-top:2px solid #83f2f5;
        box-shadow:0 12px 55px #0007;text-shadow:none}
      #journey small,#journey b{font:bold 11px/1.4 monospace;letter-spacing:1px;color:#8ededf;text-transform:uppercase}
      #journey h2{font:600 24px/1.2 system-ui;margin:5px 0 18px}
      #journey section{border-left:2px solid #375359;padding:0 0 15px 18px;margin-left:5px;position:relative;color:#97a9b1}
      #journey section:before{content:"";position:absolute;left:-6px;top:5px;border:2px solid #637b83;border-radius:50%;width:6px;height:6px;background:#09161a}
      #journey .open:before{background:#8ededf;border-color:#8ededf}
      #journey .here:before{background:#ffc783;border-color:#ffc783;box-shadow:0 0 9px #fb8b3e}
      #journey .here strong,#journey .here b{color:#ffc783}
      #journey strong{display:block;color:#ebf3f5;font-size:14px}
      #journey b{float:right}
      #journey footer{border-top:1px solid #3d5256;padding-top:12px;color:#c8dce4}
      @media(max-height:610px){#journey{padding:9px 14px;font-size:11px}#journey section{padding-bottom:4px}#journey h2{font-size:16px;margin:3px 0}}
    `);
    const close = () => {
      panel.hidden = true;
    };
    const off = [
      events.on('run:ended', close),
      events.on('run:started', close),
    ];
    let prev, map;
    this.update = () => {
      const r = state.route;
      if (panel.hidden || !r) return;
      if (state.outback?.active) {
        map ??= valleyMap(panel, state.outback.huts);
        map(ctx);
        prev = undefined;
        return;
      }
      map = null;
      const trip = state.driving;
      const key = [
        state.zone,
        state.money,
        r.paid,
        r.favour,
        ...r.jobs,
        trip?.active,
        trip?.highway,
        trip?.exit?.index,
        state.lobby?.complete,
      ].join('/');
      if (key === prev) return;
      prev = key;
      const wards = [names[5], ...names.slice(0, 4)];
      const rows = wards
        .map((name, i) => {
          const job = [
            shops[i].name + ' · Ask for work',
            'Collect ' + items[i] + ' at ' + halls[i],
            'Deliver ' + items[i] + ' to ' + shops[i].name,
            'Delivered · ' + shops[i].name,
          ][r.jobs[i]];
          const note =
            i === 4
              ? 'Lens'
              : i < r.paid
                ? 'Clear'
                : i === r.paid && r.favour
                  ? 'Favour'
                  : tolls[i] + ' CR';
          return (
            '<section class="' +
            (state.zone === 5 - i ? 'here' : i <= r.paid ? 'open' : '') +
            '"><b>' +
            note +
            '</b><strong>0' +
            (5 - i) +
            ' &nbsp; ' +
            name +
            '</strong>' +
            job +
            '</section>'
          );
        })
        .join('');
      const detail = trip?.highway
        ? 'E selects or cancels the next open exit. Y returns to your street.'
        : trip?.active
          ? 'Y joins the Halo. Brake with Space and park with T. Maya rides with you.'
          : 'E to help neighbours or sell amber salvage. B for the hoverboard. T beside a coupe. First car left of the roof crossing.';
      panel.innerHTML =
        '<small>West crossing &nbsp; / &nbsp; M close</small><b>' +
        state.money +
        ' CR</b><h2>' +
        (state.lobby?.complete
          ? 'Transfer confirmed'
          : 'Trace Nora to the Lens') +
        '</h2>' +
        rows +
        '<footer>' +
        detail +
        '</footer>';
    };
    this.onKey = (_, e) => {
      if (e.code !== 'KeyM' || !ctx.run.active || !state.awake || !state.route)
        return false;
      if (!e.repeat) panel.hidden = !panel.hidden;
      this.update();
      // The guide is non-modal. Other input listeners still receive M.
      return false;
    };
    this.dispose = () => {
      off.forEach((fn) => fn());
      panel.remove();
      style.remove();
    };
  },
});
