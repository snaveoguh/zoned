# Salt House • Ice run

On foot, follow the amber diamond inland to the first counter. Use **E** to
accept the job, collect ice two counters farther toward the ferry, then hand
it to the seller at the next counter. The delivery pays **12 CR** once per
run. Other residents stop for short text exchanges. A hit through the port's
**Q** action alerts nearby residents and reports the assault to the route.

The three counter locations are 8, 40 and 56 metres along the quay. The run
snapshot stores only the completed step count. The ledger must register before
the route so wallet restoration includes a completed job exactly once.

The circuit has 141 sellers, 564 stationary bystanders and 846 walkers. Only
residents within 115 metres along the quay are drawn. They share three body
batches, a contact shadow batch and one job marker. Beyond 24 metres they lose
facial and garment details, then switch to silhouettes beyond 48 metres.
Pedestrians follow lanes and can pass through the player and each other.
Conversations draw on a shared pool of text, without recorded dialogue.
Models, animations and dialogue are original code and writing in
`public/zoneone/js/features/port/crowd.js`. No external assets.

Run `node --test scripts/zoneone/tests/port-crowd.mjs` for counts, instance
buffers, the seam, interactions, payouts, save validation and disposal.

## Green Light

At the repair counter 24 metres from the landing, use **E** to take the
mechanic’s relay. Follow the blue diamond to the red navigation beacon on the
waterside edge, five metres before the ferry. Use **E** to fit the relay.
The beacon pulses green after the repair. Return to the counter to collect
9 CR once. The two jobs can be completed in either order.

The ledger accepts old ice-only integer saves and stores both stages when
a repair has started. The mechanic uses the existing seller slot with a
separate model. The beacon uses the crowd’s shared instance batches.

## Residents

`js/features/catalog/people.js` provides 500 deterministic fictional profiles.
Each trade has compatible garments, head coverings, a memory and a greeting.
Residents combine those with personal ambitions, a fabric palette, a face
shape and body proportions. Talk twice to hear the greeting and history.
The quay reuses these profiles across 1,551 slots. Similar faces and shared
lines will recur. Closer figures have tapered limbs, patterned hems, individual
garment cuts and headwear including moving scarf tails. These are procedural
instanced figures with text dialogue. All profiles and clothing are authored
in code with no third-party assets.
