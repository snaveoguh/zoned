# Salt Quay cast

Open `/zoneone/cast.html` to compare the four outfits. Select a resident to isolate the mesh, drag to orbit or use Face, Walk and Rotate. Visit opens a separate, unsaved appearance preview. On the quay, these four detailed rigs replace their standing or walking crowd counterparts within 32 metres. Seated and distant residents still use crowd geometry. The studio uses a separate walk preview. Its poses do not represent recorded controller input.

Asha wears an indigo sailcloth wrap with a contrasting pleated lining. Omar wears an ivory jacket with an orange harness and red glasses. Saida has a single fired-clay sleeve and a tool apron. Ali's green lacing continues into the tails of his split coat. Their garments are modeled in the existing worker's bind space and follow the skeleton. They can clip at extreme joint angles. The four expressions use shaped brows, curved eyes, catches of light and individual mouth silhouettes. Blinks and small changes of gaze run in the vertex shader. There is no speech animation.

The user changed the art direction for characters to anime. The player and featured NPCs retain the probe and shadow inputs, with warm stepped highlights and violet shadows. The cast shader marks the linear HDR buffer with negative alpha and the final colour pass draws inward contours. The studio provides an independent half-float target for this treatment. The illustrated style does not cover the entire environment, dog or distant extras. Exported GLB geometry and Blender vertex colours do not contain the custom GLSL look.

## Sources

* Original character designs, clothes, hair, facial inlays, animation and shaders authored for Zone One. Hands and skeleton are based on the existing worker. See [runner sources](runner2.md) for CC0 MakeHuman data. No artwork from other games was imported.
* The user's Noun world2 renderer in `render/Toon.ts` and `render/charStyle.ts` suggested marking character pixels and using separate shadow hues. This project implements its own GLSL for the Zone One post chain.
* The original lineup and cover are generated concept art outside the runtime. The screenshots in `shots/cast` show Three.js renders. The expression contact sheet is a pose study with the eyelids held open.

## Movement

Tap jump again after launching from the ground to tuck forward. Hold backward on the second tap to rotate backward. Camera roll stays level. At the east or south Holloway roof edge or the top of a supported Fold climb, C catches the ledge. A and D shimmy, S drops, and a fresh W or Space pulls up. Recessed roofs use parcel collision and can push the player sideways on release.

## Checks and limits

The optional studio runs independently of the game. Click Face again to return to the whole figure. The artwork exporter holds the blink animation open and omits the HDR mask when drawing directly to the browser canvas.

An apartment test measured wall time over 13 frames after 11 settling frames at 320 × 180, low quality, gi=fast, perf=1, wake=0, dpr=1 and save=0 in Chromium SwiftShader. The pre-cast build measured 1611.4 ms per frame, the first wardrobe pass 521.9 and the later ink pass 1210.1. The shared CPU was also running other rendering jobs during these samples, including the live studio during the last one. These measurements cannot isolate the cost of the shader or predict hardware frame rates.
