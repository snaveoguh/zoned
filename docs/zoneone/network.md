# Kilima and the coast

Start at `/zoneone/?tour=village&save=0&wake=0&gi=fast`. This is an unsaved drive. Use T beside the red coupe and W to accelerate. The main route continues through the patrols to the Lens. Press D between Sun Gate and the fork to take the 1.4 km east descent. Release D as the road branches. The viaduct assists steering. Brake to a crawl and hold A with light throttle for a U-turn on the wide span.

On the Fold grid use A and D to steer. Take the first south road for the Salt Quay bridge, or keep heading east through Night Swim. Turn south under the Three Towns sign. The first two signed east roads go to Brineglass and Rootwake. Continue south for Night Loom. Use Space to stop and T to park or take another car. Use M for the live map and + or − for scale.

## Implementation and limits

The driver keeps one suspension simulation and one camera through the junction. The Fold has a fixed origin at (1180, 3, 182) for this drive. Peripheral parcels stream around the player. The port ring, bridge and adjacent waterfront share the same ground height. The connected market puts parked vehicles on the north curb and moving vehicles on a service lane. Taking one exchanges the active mesh with its fleet slot.

The map shows the signed network and nearby streets. Legacy standalone tours, optional fast travel and separate interiors still exist. Roads have assisted boundaries and the coast grid is level. Distant scenery can stream in visibly. First visits can cost frames while geometry and materials initialise. No hardware GPU frame budget was measured. All new meshes, map artwork, signs and lane details are generated in code.

Run the network and spine browser checks and the network, east and world-chart Node tests. Captures in shots/network show the map, the east descent, the market approach and the second run inside the market.
