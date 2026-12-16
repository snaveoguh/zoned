# Flood reef shark

An original procedural 4.24 m shark. The mesh, fin profiles, vertex colours, animation and surface wake in `public/zoneone/js/features/sharks/mesh.js` were created in code for this demo. No external models, textures, audio recordings or animations. Lighting uses the engine material patch and the splash uses the shared sound synthesizer.

Swimming starts a four-second approach. When the warning changes to **SWIM SIDEWAYS NOW**, the shark holds its line for the charge. Move across that line, use the winch or climb onto the quay. Contact costs 40 health at most once per pass. Zero health ends the run. The next pass comes from the other side. Only one animal is rendered at a time, and the model is created on first swim.

Run `node --test scripts/zoneone/tests/sharks.mjs` to check timing and evasion. The browser check verifies the mesh, warning, health loss and exit.
