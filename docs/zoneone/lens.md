# The Lens

A single 1,920 m tower replaces the needle, four overlapping hoops and 46 centre blocks while the transit system is active. It stands at the original city centre, 3,307 m from the flat. Look west along the canal for a split white and gold crown with an open circular instrument between the two unequal spires. Five podium terraces echo the district walls. Swept buttresses, six smaller observation spires and illuminated transfer floors step back from the base. The optical chamber sits 1,397 m above the flood datum.

The approach runs along the tower's local positive Z axis, toward the flat. There is a covered arrival court with paving at y 62.67 and soffit at y 99. The walkway endpoint 160 m from the centre sits between the column rows. The court and sealed doors are scenery. This module adds no collision, walkable floor, security, mission logic, interior or opening in the outer walls.

All geometry and shading are original code in `public/zoneone/js/features/city/lens.js`. No external assets or texture downloads. One static merged mesh, 19,544 triangles per visible pass, one material and no per-frame CPU work. The shader uses the sky's constant SH coefficient, analytic glazing and emissive strips. Individual windows become light bands at distance. Fog and bloom come from the engine post chain. Emissive architectural details do not light other objects. The original centre is restored when the transit group is removed.

The Node geometry check verified finite buffers, dimensions, old centre visibility restoration, and sight lines at y 64 from 440 m to 150 m along the centre and 19 m either side of it. It covers this mesh only. Overall approach clearance depends on the surrounding city and route.
