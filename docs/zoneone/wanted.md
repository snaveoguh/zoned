# Causeway residents and wanted stars

The route system calls `people(ctx,root)` in `js/features/route/people.js`. The first resident stands 9 m from the roof at lateral 0.61 m. Face a resident or sentry within 2.6 m on the deck. E requests a line of dialogue, with salvage, district, gate and alert variants. Moving pedestrians pause to talk. Q shoves the nearest target ahead. A miss gives no heat. Nearby residents recoil or flee and sentries approach within their gate sector. Hits have a 0.58 s cooldown.

Each resident hit adds one star. Sentry hits add two. Fourteen quiet seconds remove one star, then each nine seconds clear another. At five stars the Programme commits to an arrest, invalidating resume immediately. After two seconds it ends the run through the existing run controller. Reset on a fresh run restores the original crowd. The HUD reads integer `ctx.state.wanted`, while `ctx.state.heat` remains the contracted 0–1 fraction.

All silhouettes, rain hoods, breathing filters, coats, articulated four-legged sentries and animations are original code using the engine's Three.js primitives. Four instanced batches use patched standard materials for solid parts, separate luminous sensors and translucent contact discs. Positions are in causeway metres. Individuals freeze outside the nearby window and disappear beyond 95 m along the route. This prototype has simple lane motion, no crowd body collision, no boarding or facial animation. These interactions apply to route characters only. Platform silhouettes belong to the separate transit system.

Run `node --test scripts/zoneone/tests/wanted.mjs` for conversation, correct facing, missed attacks, recoil, cooldown, arrest and restart, and a four-metre sweep of instanced buffers along the route.

Conversation emits `route:talk` with a numeric actor ID and guard flag. The optional external voice system can provide transcripts in `ctx.state.voices[id]`. The exported `population()` fixes speaker order. Civilian IDs are 0–86, 88, 91, 94 and 97. The other eight actors are gate sentries.
