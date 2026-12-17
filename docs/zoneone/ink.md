# Illustrated world

The default renderer uses inverse-depth differences in the existing final pass for architectural silhouettes and corners. Near surfaces use stronger contours and soft transitions between print tones. The cast keeps its own negative-alpha outline. The lens drops colour fringing and most sensor noise. No extra geometry pass is required. The additional cost includes five depth samples per scenery pixel. Hardware frame cost is unmeasured. Thin wires and distant detail can shimmer at low resolution.

Kilima uses painted procedural evening clouds, eclipse lighting, inked window trim and stepped wall shading. Fold buildings use blue return walls, framed windows and slashes of reflected light. All changes use original shader code and existing project materials. Adding `&style=classic` disables the new final-pass styling only. The new material shaders remain active.

The four 1920×1080 pairs in shots/ink were captured from the browser game at the same camera positions with the HUD hidden. Before uses 9971ba3. The Fold glass trim was refined after loading the Night Swim captures. The two Play links are unsaved district previews. Use the village link to drive the connected route. The comparison page expects the preview server's /shots/ mount.
