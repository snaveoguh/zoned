# District register artwork

Open `/zoneone/catalog.html`. Select an image to enlarge it, or follow the visit link to a temporary session with saves off. The register requests twelve WebPs per full page. The game never imports the two studio modules or the 1,000 images.

## Art and sources

- Salt Quay uses the existing worker GLB, the commuter tailor, a crop of the CC0 MakeHuman head from the [player sources](runner2.md), and original procedural hair, clothing, glasses, facial variation and studio lighting. Faces share a base mesh. A portrait includes details that a distant pedestrian lacks.
- The Fold uses original geometry from buildPlot at each record's actual parcel dimensions. The 500 variations draw from 25 plan families. The skyline, wet road, lighting, window treatment and facade details are staged for the register. Neighbouring buildings in play will differ.

The studies are offline renders, separate from gameplay screenshots. To regenerate both batches after installing Playwright Chromium, run `node scripts/zoneone/render-register.cjs`. For a subset use `node scripts/zoneone/render-register.cjs people 0 12` or substitute `buildings`. The range starts at zero and excludes its upper bound. Run `node --test scripts/zoneone/tests/register-art.mjs` to check file dimensions and duplicates. Chromium WebP encoding may differ across versions.
