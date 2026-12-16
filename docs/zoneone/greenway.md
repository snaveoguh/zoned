# Rain Gardens • Zone 3

The 280 m section of the crossing from 1,360 to 1,640 m widens to 24 m, with tapered approaches and 240 m of planted promenade. Visit it on foot after paying the first two tolls, or open [/zoneone/?gi=fast&wake=0&save=0&tour=park](http://localhost:8080/zoneone/?gi=fast&wake=0&save=0&tour=park) for a separate unsaved tour. Use V for the runner and B on the central path for the [courier bicycle](bicycle.md). Approach a garden seat on foot with W and press Space to vault.

The scene streams near the garden. A seeded generator plants rows of trees and places 22 seats. Branches, cutout foliage, grass, seats, lamps and wind motion are original. The same placement data drives seat collision and rendering. Residents use the existing crossing routes. The regular planted rows still look formal. The visible horizon remains the city backdrop.

The flat's shadow camera stays on the flat. The park approximates outdoor shade with ground darkening, moving dappled light and soft contacts under people and wheels. A tree does not cast a geometrically accurate moving shadow across a passing rider. Building the batches on first approach can hitch.

## Sources

Poly Haven supplies the following 1K CC0 images. Only the local JPEG copies are fetched during play.

* [Mossy Cobblestone](https://polyhaven.com/a/mossy_cobblestone) supplies diffuse colour and OpenGL normals for the path.
* [Leafy Grass](https://polyhaven.com/a/leafy_grass) supplies diffuse colour and OpenGL normals for the lawns.
* [Bark Willow](https://polyhaven.com/a/bark_willow) supplies diffuse colour for the trunks.

## The flood tree

At 1,506 m a wind-bent trunk grows six metres off the middle line. From the Zone 3 tour start, look along the crossing towards the violet canopy. Its roots, curved boughs, flowering racemes, glimmering insects and simulated light spill are original procedural work. The trunk reuses the garden's existing CC0 willow bark. The garden creates one 512 × 1024 flower texture at runtime. Three additional draw batches carry the indexed trunk, instanced cutout flowers and points. Individual roots and branches lack collision. The trunk has a broad collider and the travel lane stays clear.
