import { lens } from './city/lens.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { crowd } from './transit/crowd.js';
import { air } from './transit/air.js';
import { rail } from './transit/rail.js';
import { estates } from './transit/estates.js';

registerSystem({
  id: 'transit',
  init(ctx) {
    const root = new T.Group();
    root.name = 'West interchange';
    const state = (ctx.state.transit = { train: 0 });
    const train = rail(ctx, root);
    const fly = air(ctx, root);
    const platform = new T.Group();
    platform.name = 'Commuters';
    root.add(platform);
    const walk = crowd(ctx, platform);
    estates(ctx, root);
    lens(ctx, root);
    root.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
    ctx.scene.add(root);
    let last = -1;
    this.update = (_, dt, time) => {
      if (ctx.state.city?.outlook === 0) return;
      state.train = train(time);
      fly(time);
      if (time < last || time - last >= 1 / 30) {
        walk(time);
        last = time;
      }
    };
    this.dispose = () => {
      root.removeFromParent();
      const materials = new Set(),
        geometry = new Set();
      root.traverse((m) => {
        if (m.geometry) geometry.add(m.geometry);
        if (m.material) materials.add(m.material);
        m.dispose?.();
      });
      geometry.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      delete ctx.state.transit;
    };
  },
});
