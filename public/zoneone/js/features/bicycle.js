import { registerSystem } from '../systems.js';
import { drive } from './bicycle/drive.js';
import { bicycleModel } from './bicycle/model.js';
registerSystem({
  id: 'bicycle',
  keys: ['KeyB'],
  init(ctx) {
    const p = ctx.player,
      b = drive(ctx);
    const state = (ctx.state.bicycle = {
      riding: false,
      speed: 0,
      progress: 0,
      stage: 'carried',
    });
    let model,
      spine,
      hinted = false;
    function stop() {
      b.dismount();
      state.riding = false;
      state.speed = 0;
      state.progress = 0;
      state.stage = 'carried';
      if (model) model.root.visible = false;
    }
    const reset = ctx.events.on('run:started', () => {
      stop();
      hinted = false;
    });
    const end = ctx.events.on('run:ended', stop);
    this.onKey = (_, e) => {
      if (ctx.state.outback?.active) return false;
      // J on the bike must never abandon an active job.
      if (p.bicycle && e.code === 'KeyJ') return true;
      if (e.code !== 'KeyB' || p.vehicle || e.repeat || !ctx.run.active || !p.enabled)
        return false;
      if (p.bicycle) {
        if (b.direction === 0) {
          b.direction = -1;
          state.riding = false;
          ctx.hud.toast('Packing bicycle', 1500);
        } else b.direction *= -1;
      } else if (b.mount()) {
        model ??= bicycleModel(ctx);
        model.root.visible = true;
        model.draw(b, p, spine);
        state.stage = 'unfolding';
        hinted = true;
        ctx.hud.toast(
          'W pedal · Shift sprint · Hold J then release to hop · Space brake · B fold',
          4300,
        );
      } else ctx.hud.toast(ctx.state.wilds?.inside
        ? 'Stand on foot to unfold the bicycle'
        : 'Stand in the middle of the bridge to ride', 2100);
      return true;
    };
    this.update = () => {
      if (p.vehicle) {
        if (model) model.root.visible = false;
        return;
      }
      if (!spine && ctx.state.worker?.ready)
        spine = ctx.scene.getObjectByName('Worker')?.getObjectByName('Spine');
      if (!model && spine && p.mode === 'tp') model = bicycleModel(ctx);
      if (!p.bicycle) {
        if (state.stage !== 'carried') stop();
        if (model) {
          if (spine && p.mode === 'tp') model.draw(b, p, spine);
          else model.root.visible = false;
        }
        if (!hinted && !ctx.state.wilds?.inside && b.canRide() && ctx.state.route.s > 18) {
          ctx.hud.toast('B · Ride a bicycle along the crossing', 3400);
          hinted = true;
        }
        return;
      }
      state.progress = b.progress;
      state.riding = b.direction === 0;
      state.stage = state.riding
        ? 'riding'
        : b.direction < 0
          ? 'folding'
          : 'unfolding';
      state.speed = b.speed;
      model.draw(b, p, spine);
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
