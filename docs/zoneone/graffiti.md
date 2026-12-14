# Wall paintings

The living room's missing-person plea is a single hand-drawn piece. The kitchen has a marker warning with crossed tallies, and the hall has two protest pieces. The ring map and keepsake photo are unchanged. No new controls or URL options.

The four images replace the original sprayCanvas calls in `js/props.js`. They occupy the same four planes, use the same patched material with the flat's GI and reflections, and receive shadows. No new draw calls, update hook or runtime painting. Combined WebP transfer is under 500 KiB. Each texture is 1536 × 768 with alpha. The images start loading alongside the flat's textures and can appear late on a slow connection. The grain and chips are baked into the alpha, with no height or relief mapping.

## Sources and reproduction

- Original lettering, piece outlines, drips, colour and wear drawn in code in `scripts/zoneone/paint.cjs`.
- Secondary marks come from the opacity mask of [ambientCG Graffiti Set 001](https://ambientcg.com/view?id=GraffitiSet001), [CC0 1.0](https://docs.ambientcg.com/license/). The script selects small crops, recolours and overlaps them. No third-party typefaces.

The finished WebP files ship with the game. For offline edits only, extract `GraffitiSet001_1K-JPG_Opacity.jpg` from [the asset ZIP](https://ambientcg.com/get?file=GraffitiSet001_1K-JPG.zip). With Playwright and Chromium installed, run `node scripts/zoneone/paint.cjs /path/to/GraffitiSet001_1K-JPG_Opacity.jpg` at the repo root. This rewrites the four images in `public/zoneone/assets/graffiti/`.

For the living room comparison, use `__z1.setView(3.96,0,6.68,-1.78,-0.15)` after waking up. The captures use the low graphics preset, fast GI, no HUD and a 1920 × 1080 render.

The kitchen's lower line is faint where plaster has flaked away. The living-room piece is a relatively polished mural, with a small photo overlapping the punctuation. The two hall pieces were checked in the source atlas only.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.
