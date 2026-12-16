import { defend } from './player/combo.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';

// Each side has one travelling wave. The guard broadcasts its destination
// before sending the wave. Moving away from that point avoids the tag.
const CYAN = new T.Color(0.14, 3.1, 4.4),
  RED = new T.Color(5.1, 0.32, 0.06);
const UP = new T.Vector3(0, 1, 0),
  EMPTY = [];
function source(out, a) {
  out.copy(a.pos);
  out.y += a.guard ? 0.82 : 1.17;
  return out;
}
function effects(root, color) {
  const material = new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const group = new T.Group();
  root.add(group);
  function shape(geometry) {
    const mesh = new T.Mesh(geometry, material);
    group.add(mesh);
    return mesh;
  }
  const ring = shape(new T.TorusGeometry(1, 0.032, 5, 36));
  const line = shape(new T.CylinderGeometry(1, 1, 1, 6));
  const mote = shape(new T.IcosahedronGeometry(1, 1));
  const delta = new T.Vector3();
  group.visible = false;
  return {
    hide() {
      group.visible = false;
    },
    show(camera, a, b, progress, charging = false) {
      group.visible = true;
      const impact = Math.max(0, progress - 1),
        u = Math.min(1, progress);
      const end = mote.position.lerpVectors(a, b, charging ? 0 : u);
      const tail = line.position.lerpVectors(
        a,
        b,
        charging ? 1 : Math.max(0, u - 0.31),
      );
      const len = delta.subVectors(end, tail).length();
      line.visible = !impact && len > 0.001;
      line.quaternion.setFromUnitVectors(UP, delta.normalize());
      line.scale.set(charging ? 0.008 : 0.026, len, charging ? 0.008 : 0.026);
      line.position.lerp(end, 0.5);
      ring.position.copy(end);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(charging ? 0.52 - 0.36 * u : 0.13 + 0.63 * impact);
      mote.scale.setScalar(charging ? 0.07 + 0.12 * u : 0.07 + 0.06 * impact);
      material.opacity = charging ? 0.22 + 0.48 * u : 1 - impact;
    },
  };
}

registerSystem({
  id: 'pulse',
  keys: ['KeyX', 'Pad6'],
  init(ctx) {
    const {
      scene,
      camera,
      player: p,
      state,
      events,
      hud,
      run,
      builder,
      sound,
    } = ctx;
    const status = (state.pulse = { sent: 0, tags: 0, warning: false });
    const { fight } = state;
    const panel = hud.addPanel(document.createElement('div'), { slot: 'bl' });
    panel.style.cssText =
      'font:600 12px monospace;letter-spacing:.1em;white-space:pre-line;text-shadow:0 1px 5px black';
    const feedback = hud.addPanel(document.createElement('div'), {
      slot: 'free',
    });
    feedback.style.cssText =
      'position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 15vmin #ff48226b;opacity:0;transition:opacity .18s';
    const root = new T.Group();
    root.name = 'Pulse';
    const blue = effects(root, CYAN),
      red = effects(root, RED);
    // A floating, segmented induction dial on the lower edge of the bodycam.
    const dial = new T.Group();
    dial.name = 'Pulse dial';
    const segment = new T.Mesh(
      new T.TorusGeometry(0.052, 0.003, 6, 20, 1.59),
      new T.MeshBasicMaterial({
        color: CYAN,
        depthTest: false,
        depthWrite: false,
        transparent: true,
      }),
    );
    for (let i = 0; i < 3; i++) {
      const arc = segment.clone();
      arc.rotation.z = (i * 2 * Math.PI) / 3;
      arc.renderOrder = 8;
      dial.add(arc);
    }
    dial.visible = false;
    root.add(dial);
    root.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
    scene.add(root);
    const from = new T.Vector3(),
      to = new T.Vector3(),
      incoming = new T.Vector3(),
      destination = new T.Vector3();
    const direction = new T.Vector3(),
      rel = new T.Vector3(),
      center = new T.Vector3(),
      playerPoint = new T.Vector3();
    let target = null,
      sender = null,
      flight = 0,
      returnTime = 0,
      recharge = 0,
      glow = 0,
      flash = 0;
    const hostiles = () => state.port?.inside ? EMPTY : state.route?.hostiles || EMPTY;
    const playing = () => run.active && p.enabled && !state.hud?.paused;
    function point() {
      playerPoint.copy(p.pos);
      playerPoint.y += 1.18 - 0.54 * p.crouch;
      return playerPoint;
    }
    function clear(a, b) {
      rel.subVectors(b, a);
      const d = rel.length();
      return builder.rayDist(a, rel.normalize(), d) >= d - 0.015;
    }
    function dialPoint(out) {
      const h = 0.42 * Math.tan((camera.fov * Math.PI) / 360);
      return out
        .set(0.52 * h * camera.aspect, -0.57 * h, -0.42)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    }
    function reset() {
      target = sender = null;
      flight = returnTime = recharge = glow = flash = 0;
      status.warning = dial.visible = false;
      status.tags = status.sent = 0;
      fight.health = fight.maxHealth;
      panel.hidden = true;
      feedback.style.opacity = '0';
      red.hide();
      blue.hide();
    }
    reset();
    const off = events.on('run:started', reset);
    const unpersist = run.persist('pulse', {
      get: () => fight.health,
      set: (n) => {
        if (Number.isFinite(n) && n > 0 && n <= fight.maxHealth)
          fight.health = n;
      },
    });
    this.onKey = (_, e) => {
      if (!this.keys.includes(e.code) || !playing()) return false;
      if (e.repeat || flight > 0) return true;
      status.sent++;
      glow = 1;
      point();
      if (p.mode === 'fp') dialPoint(from);
      else from.copy(playerPoint);
      camera.getWorldDirection(direction);
      const range = builder.rayDist(camera.position, direction, 22);
      to.copy(camera.position).addScaledVector(direction, range);
      let best = Infinity;
      target = null;
      for (const a of hostiles()) {
        if (!a.active || a.stun > 0) continue;
        source(center, a);
        rel.subVectors(center, camera.position);
        const along = direction.dot(rel);
        if (along <= 0 || along > range || center.distanceTo(playerPoint) > 20)
          continue;
        const miss =
          rel.addScaledVector(direction, -along).length() /
          (0.7 + 0.16 * along);
        if (
          miss >= 1 ||
          miss >= best ||
          !clear(camera.position, center) ||
          !clear(playerPoint, center)
        )
          continue;
        best = miss;
        target = a;
        to.copy(center);
      }
      flight = 0.5;
      sound.burst(2100, 0.9, 0.35, 0.41);
      return true;
    };
    this.update = (_, dt, time) => {
      if (!playing()) {
        if (root.visible) {
          panel.hidden = true;
          root.visible = false;
          feedback.style.opacity = '0';
        }
        return;
      }
      root.visible = true;
      point();
      let closest = null,
        near = 14,
        engaged = false;
      for (const a of hostiles()) {
        if (!a.active || a.stun > 0) continue;
        const d = a.pos.distanceTo(p.pos);
        if (d < 20) engaged = true;
        if (a.guard && d < near && clear(source(center, a), playerPoint)) {
          closest = a;
          near = d;
        }
      }
      if (flight > 0) {
        const prev = flight;
        flight = Math.max(0, flight - dt);
        if (
          prev > 0.25 &&
          flight <= 0.25 &&
          target?.active &&
          !(target.stun > 0) &&
          hostiles().includes(target) &&
          source(center, target).distanceTo(to) < 1.3 &&
          clear(from, center)
        ) {
          target.stun = 5;
          status.tags++;
          hud.toast('PULSE TAG  ·  5 S', 1000);
          sound.burst(720, 1.5, 0.39, 0.6);
        }
        blue.show(camera, from, to, (0.5 - flight) * 4);
        if (!flight) blue.hide();
      }
      if (
        sender &&
        returnTime > 0.7 &&
        (!sender.active ||
          sender.stun > 0 ||
          !hostiles().includes(sender) ||
          !clear(source(incoming, sender), destination))
      ) {
        returnTime = 0;
        sender = null;
        red.hide();
      }
      recharge = Math.max(0, recharge - dt);
      if (!sender && closest && !recharge && !(closest.stun > 0)) {
        sender = closest;
        source(incoming, sender);
        destination.copy(playerPoint);
        returnTime = 1.95;
        sound.burst(340, 3, 0.53, 0.51);
      }
      if (sender) {
        const prev = returnTime;
        returnTime = Math.max(0, returnTime - dt);
        if (prev > 0.7 && returnTime <= 0.7) sound.burst(1100, 0.9, 0.46, 0.49);
        if (
          prev > 0.25 &&
          returnTime <= 0.25 &&
          destination.distanceTo(playerPoint) < 0.85 &&
          clear(incoming, playerPoint) &&
          !defend(ctx)
        ) {
          fight.health = Math.max(0, fight.health - 25);
          flash = 0.38;
          sound.burst(160, 0.73, 0.45, 0.85, 'lowpass');
          if (!fight.health) {
            run.end('captured', { text: 'The patrol disabled your signal' });
            return;
          }
        }
        if (returnTime > 0.7)
          red.show(
            camera,
            incoming,
            destination,
            (1.95 - returnTime) / 1.25,
            true,
          );
        else
          red.show(
            camera,
            incoming,
            destination,
            returnTime > 0.25 ? (0.7 - returnTime) / 0.45 : 2 - returnTime * 4,
          );
        if (!returnTime) {
          sender = null;
          recharge = 1.35;
          red.hide();
        }
      }
      status.warning = returnTime > 0.7;
      glow = Math.max(0, glow - dt);
      flash = Math.max(0, flash - dt);
      const opacity = flash ? '1' : '0';
      if (feedback.style.opacity !== opacity) feedback.style.opacity = opacity;
      dial.visible = p.mode === 'fp' && (engaged || glow > 0);
      if (dial.visible) {
        dialPoint(dial.position);
        dial.quaternion.copy(camera.quaternion);
        dial.rotateY(-0.53);
        dial.rotateX(-0.29);
        dial.rotateZ(time * 0.92 + glow * 2);
        segment.material.opacity = 0.44 + 0.5 * glow;
      }
      const visible =
        engaged || !!returnTime || !!glow || fight.health < fight.maxHealth;
      if (panel.hidden === visible) panel.hidden = !visible;
      if (visible) {
        const label =
          'HEALTH ' +
          fight.health +
          '  ·  X / LT  PULSE' +
          (status.warning ? '\nINCOMING PULSE' : '');
        if (panel.textContent !== label) {
          panel.textContent = label;
          panel.style.color = status.warning ? '#ff9866' : '#abf6ff';
        }
      }
    };
    this.dispose = () => {
      off();
      unpersist();
      panel.remove();
      feedback.remove();
      root.removeFromParent();
      const resources = new Set();
      root.traverse((o) => {
        if (o.isMesh) {
          resources.add(o.geometry);
          resources.add(o.material);
        }
      });
      resources.forEach((o) => o.dispose());
      delete state.pulse;
    };
  },
});
