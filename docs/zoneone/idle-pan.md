# Idle panorama

Switch to third person with V. Stand still for six seconds outdoors on the roof or in the middle of the crossing. The camera eases into a 28-second orbit, dips to show the runner against the sky and rises back to the shoulder. It repeats after another six seconds. O still requests the separate seven-second roof reveal.

Moving or looking interrupts the sweep. The body keeps its heading and normal controls apply throughout the brief return blend. Driving, cycling, first person, an active pursuit, parkour and the archive suppress the automatic shot. The browser's reduced-motion setting disables it. It never activates in the apartment.

Camera clearance comes from the existing collider ray test. Clearance decreases immediately and recovers gradually. The check does not include decorative geometry missing from the collider list, so a foreground tree or sign can still overlap the rider. Market side streets are excluded because their visual walls use a different collision model.

The shot uses the existing camera and adds no render pass. Original code, no new assets. Run `node --test scripts/zoneone/tests/idle-pan.mjs` for the simulated camera and obstacle checks.
