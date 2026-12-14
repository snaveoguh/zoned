# The canal crossing

Open [the flat](http://localhost:8080/zoneone/?gi=fast&wake=0) and look west through the broken living-room window. The four-car local crosses the canal roughly every 18 seconds. Look for a hanging service cage on the maintenance crane, condenser exhaust, a moving cloud deck and three segmented hoops around the distant Lens. Clear weather (`&city=golden`) hides the storm ceiling. Night (`&city=night`) darkens it.

## Construction and sources

All new imagery and geometry are generated in code. The existing [view materials](view.md) supply the CC0 concrete. No additional downloads. The crane and wall racks share the service batches. The train uses one instanced draw and advances in the vertex shader. Six exhaust planes and the cloud ceiling use a shared seeded 256-square noise field. The Lens rings use three torus meshes. The facade shader varies bay widths, glazing, light temperatures, blinds and cabinets. Film grain is reduced while the city is active.

## Review

[Previous view](shots/skyline/before.png) · [Revised view](shots/skyline/after.png) · [Canal](shots/skyline/canal.png)

The first pair uses the same window position and look direction, fast GI, low quality and a HUD-free 1920×1080 post pass. The canal shot moves the camera up to the sill. The new captures use the revised gait. The tags are behind the camera.

The exhaust is transparent billboard geometry. Buildings still share a common modular structure. The local is scenery with no passengers or boarding. Its loop is concealed by buildings from the flat but can be visible from other angles. The reflection pass is cached until the camera moves, so a moving carriage can have a stale reflection. The front door remains boarded. The corridor and descent in the [street brief](briefs/street.md) are separate work.
