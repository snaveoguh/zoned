# ONE SHOT (owner's rule, overrides every brief)

ZONE ONE has NO SAVES. One life, one run.

- Any failure ends the run: death, collapse from thirst, arrest/stun by guards. No respawn at a "last safe spot", no checkpoints, no continue, no save slots, no load.
- Ending a run = a short end card (what got you, how far you reached: zone, time survived, credits), then you wake in the flat on floor 21 again with a fresh world. Fire `ctx.events.emit('run:ended', { cause, zone, time })`; a new run fires 'run:started'. Every feature must reset its own state on 'run:started' (inventory, money, papers, heat, missions, Maya, thirst).
- Do not write game progress with ctx.save. ctx.save may hold ONLY settings (graphics, audio, controls) and lifetime records (best zone reached, runs, the drone detector having been found once is NOT kept: it is per run).
- Title screen: NEW RUN (plus RESUME RUN once per run, see below). Pause is allowed.
- Because a run is one sitting, keep the stakes fair: clear warnings before anything fatal, no instant unavoidable deaths.

## Resume once (owner's decision)

A closed tab, crash or dead battery may be resumed ONE time per run, so an accident doesn't wipe a long run. It is not a save.

- The run module (js/features/run.js, owned by the core session) snapshots the run on `pagehide`/`visibilitychange` hidden and every ~30 s, under one ctx.save key.
- Features opt in with `ctx.run.persist(id, { get() -> plain JSON, set(data) })`. If ctx.run is missing, skip it. Keep snapshots small (ids and numbers, no meshes).
- Title screen shows RESUME RUN only when a snapshot exists and that run has not been resumed before. Resuming deletes the snapshot and marks the run as resumed: no more snapshots are written for it; closing again loses it.
- 'run:ended' always deletes the snapshot, and a snapshot is never written while dying, collapsing or being captured (no dodging death by closing the tab). There is no manual save and no way to load an earlier state.
- You resume at your position with the world as it was as far as features restored it; anything that did not opt in resets.
