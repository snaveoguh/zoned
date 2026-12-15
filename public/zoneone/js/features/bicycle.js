import { registerSystem } from '../systems.js';
import { drive } from './bicycle/drive.js';
import { bicycleModel } from './bicycle/model.js';
registerSystem({
  id: 'bicycle',
  keys: ['KeyB'],
  init(ctx) {
    const p = ctx.player,
      b = drive(ctx);
    const state = (ctx.state.bicycle = { riding: false, speed: 0 });
    let model,
      hinted = false;
    function stop() {
      b.dismount();
      state.riding = false;
      state.speed = 0;
      if (model) model.root.visible = false;
    }
    const reset = ctx.events.on('run:started', () => {
      stop();
      hinted = false;
    });
    const end = ctx.events.on('run:ended', stop);
    this.onKey = (_, e) => {
      if (e.code !== 'KeyB' || e.repeat || !ctx.run.active || !p.enabled)
        return false;
      if (p.bicycle) {
        stop();
        ctx.hud.toast('On foot · B to ride', 1800);
      } else if (b.mount()) {
        model ??= bicycleModel(ctx);
        model.root.visible = true;
        model.draw(b, p);
        state.riding = true;
        hinted = true;
        ctx.hud.toast(
          'W pedal · Shift sprint · A / D steer · S brake · B dismount',
          4300,
        );
      } else ctx.hud.toast('Stand in the middle of the bridge to ride', 2100);
      return true;
    };
    this.update = () => {
      if (!p.bicycle) {
        if (state.riding) stop();
        if (!hinted && b.canRide() && ctx.state.route.s > 18) {
          ctx.hud.toast('B · Ride a bicycle along the crossing', 3400);
          hinted = true;
        }
        return;
      }
      state.speed = b.speed;
      model.draw(b, p);
    };
    this.dispose = () => {
      stop();
      end();
      reset();
      model?.dispose();
      delete ctx.state.bicycle;
    };
  },
});
