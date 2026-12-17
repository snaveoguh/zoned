# Kaskazi ferry

Follow the shoreline roughly 60 metres from the port entrance to quay 05. Approach the water side on foot. The overhead sign shows boarding or the seconds until the next arrival. Press E during boarding for a 28-second sightseeing ride, including the ramp crossing at each end. You return to your original spot and facing. There is no fare or second landing.

The silhouette borrows the idea of a double-ended ferry crossing a busy coastal channel from Mombasa. Kaskazi is a fictional vessel. The hull, gantries, passenger silhouettes, dock, moorings, lights, skiffs and wake are original Three.js geometry in `public/zoneone/js/features/port/ferry.js`. The paint is procedural and the departure panel uses the browser's system fonts. There are no downloaded models, textures, recordings or other third-party assets.

The ferry uses instanced parts, a simplified local daylight shader, an animated wake and a fixed travel path. Its seated passengers are scenery. There is no walkable cabin or buoyancy simulation. The island system owns activation and the moving floor.

Run `node --test scripts/zoneone/tests/ferry.mjs` to check the route, boarding conditions, return and control release.
