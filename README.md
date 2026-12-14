# ZONE ONE

An original first/third-person browser game with a photoreal, bodycam look, built on a custom three.js engine (no build step: plain ES modules, three.js r183 vendored).

**2140.** A central AI, The Voice, rules a city of five walled rings from the Lens in Zone 1. Drones spray the Haze; women who can still have children are taken. You wake in an abandoned council flat on floor 21 of Zone 5 with Maya, your German Shepherd. Your wife Nora is somewhere in Zone 1. One life. No saves.

## Run it

```bash
python3 -m http.server 8080 --directory public
```

Open http://localhost:8080/zoneone/ (it must be served under `/zoneone/`). The first load bakes the lighting for about 20–30 s.

Useful URL switches: `?gi=fast` (quicker bake), `?wake=0` (skip the wake-up), `?perf=1` (frame timings). More in `docs/engine.md`.

## Contribute

Read **AGENTS.md** first (humans too). Short version: every feature is one file in `public/zoneone/js/features/` that registers a system, plus one import line in `features.js`, then `node scripts/zoneone/smoke.cjs` must say `ALL PASS`.

## Deploy

`Dockerfile` + `Caddyfile` serve `public/zoneone` (Railway, Fly, anything that runs a container). `/` redirects to `/zoneone/`.
