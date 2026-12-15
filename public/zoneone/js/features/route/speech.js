// The mix is attached to the speaker on the deck. Keep speech intelligible
// at talking distance and roll it off when the runner leaves.
export function dialogue(ctx) {
  const lines = {},
    normal = {},
    alert = {};
  let audio, source, pan, level, origin;
  const delta = ctx.player.pos.clone();
  fetch('./assets/voices/lines.json')
    .then((r) => r.json())
    .then((data) => {
      Object.assign(lines, data);
      for (const [key, line] of Object.entries(lines)) {
        const match = /^(a?)[cg](\d+)$/.exec(key);
        if (match) (match[1] ? alert : normal)[+match[2]] = line;
      }
    })
    .catch(() => {}); // Text fallback on the actor also works offline.

  function update() {
    if (!audio || audio.paused || !origin) return;
    const p = ctx.player;
    delta.copy(origin).sub(p.pos);
    const distance = Math.max(0.1, delta.length());
    const volume = 0.83 / (1 + 0.13 * Math.max(0, distance - 2.5) ** 2);
    if (pan) {
      const right = delta.x * Math.cos(p.yaw) - delta.z * Math.sin(p.yaw);
      const t = ctx.sound.a.currentTime;
      pan.pan.setTargetAtTime((0.68 * right) / distance, t, 0.04);
      level.gain.setTargetAtTime(volume, t, 0.04);
    } else audio.volume = volume;
  }

  function speak({ id, guard, vendor, position }) {
    audio?.pause();
    const key =
      vendor || (ctx.state.wanted ? 'a' : '') + (guard ? 'g' : 'c') + id;
    if (!lines[key]) return;
    if (!audio) {
      audio = new Audio();
      const a = ctx.sound.a;
      if (a?.state === 'running' && a.createStereoPanner && ctx.sound.out) {
        source = a.createMediaElementSource(audio);
        pan = a.createStereoPanner();
        level = a.createGain();
        source.connect(pan).connect(level).connect(ctx.sound.out);
      }
    }
    origin = position;
    audio.src = './assets/voices/' + key + '.mp3';
    audio.play().catch(() => {});
    update();
  }
  const off = ctx.events.on('route:talk', speak);
  return {
    update,
    speak,
    lines,
    subtitle(id) {
      return (ctx.state.wanted ? alert : normal)[id];
    },
    stop() {
      audio?.pause();
    },
    dispose() {
      off();
      audio?.pause();
      source?.disconnect();
      pan?.disconnect();
      level?.disconnect();
    },
  };
}
