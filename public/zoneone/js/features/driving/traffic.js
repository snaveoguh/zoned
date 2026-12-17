import * as T from 'three';
import { endlessFrame as frame } from './orbit.js';
import { names, span } from './junctions.js';

function sign(i, advance) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const c = canvas.getContext('2d');
  const accent = advance ? '#88faff' : '#ffcc77';
  c.fillStyle = '#06232e';
  c.fillRect(0, 0, 1024, 192);
  c.strokeStyle = accent;
  c.lineWidth = 5;
  c.strokeRect(5, 5, 1014, 182);
  c.fillStyle = accent;
  c.fillRect(16, 16, 150, 160);
  c.font = 'bold 90px sans-serif';
  c.fillStyle = '#071b24';
  c.fillText('0' + (i + 1), 39, 128);
  c.fillStyle = accent;
  c.font = 'bold 32px monospace';
  c.fillText(
    'HALO  /  Z' +
      [4, 3, 2, 1, 1, 5][i] +
      '     ' +
      (advance ? '300 M' : 'EXIT'),
    199,
    61,
  );
  c.fillStyle = '#ffffff';
  c.font = 'bold 75px sans-serif';
  c.fillText(names[i].toUpperCase(), 193, 145, 667);
  c.lineWidth = 15;
  c.beginPath();
  c.moveTo(887, 135);
  c.lineTo(970, 52);
  c.moveTo(892, 52);
  c.lineTo(970, 52);
  c.lineTo(970, 130);
  c.stroke();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.85, 1.85, 1.85) });
}

export function traffic(ctx, group) {
  const panels = new T.PlaneGeometry(17, 3.3);
  const materials = names.flatMap((_, i) => [sign(i, false), sign(i, true)]);
  function signs(piece, j) {
    for (const k of [0, 1]) {
      const f = frame((j + 1 - 1 / 192 - k / 2) * span);
      const board = new T.Mesh(panels, materials[(((j % 6) + 6) % 6) * 2 + k]);
      board.position.set(f.x, f.y + 10.9, f.z);
      board.rotation.y = f.yaw + Math.PI;
      piece.add(board);
    }
  }
  const pool = [];
  const colours = [0x937146, 0xb4cbd4, 0x215867, 0x3f4354, 0xaa3921];
  return {
    signs,
    update(cars, time) {
      while (pool.length < cars.length) {
        const car = ctx.systems.get('motors').trafficCar();
        group.add(car);
        pool.push(car);
      }
      pool.forEach((mesh, i) => {
        const other = cars[i];
        mesh.visible = !!other;
        if (!other) return;
        const f = frame(other.s, other.lane);
        mesh.position.copy(f);
        mesh.rotation.set(f.pitch, f.yaw, 0, 'YXZ');
        const u = mesh.material.uniforms;
        u.enamel.value.setHex(
          colours[(other.id + Math.abs(other.lane)) % colours.length],
        );
        u.spin.value = (time * other.speed) / 0.318;
      });
    },
    dispose() {
      panels.dispose();
      for (const m of materials) {
        m.map.dispose();
        m.dispose();
      }
      for (const car of pool) car.material.dispose();
    },
  };
}
