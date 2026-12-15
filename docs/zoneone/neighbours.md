# Side street work

Start on the roof bridge and walk about 24 m. The local work panel points to the nearest available neighbour within 27 m. Look down either side street for an amber light on a resident’s tablet. Dismount first. Use E or gamepad A within two metres to take the job, work a device, hear the brief again and collect the reward. J or gamepad RB leaves an unfinished job without charging you. The resident will offer it again. Only one neighbourhood request can be active. The existing shop courier jobs are independent.

| Zone | Resident | Request | How it plays | Credits |
| --- | --- | --- | --- | ---: |
| 5 | Edda | Dry beds | Open two blue valves in either order | 8 |
| 5 | Ivo | Last recording | Find a three-band tape locker | 5 |
| 5 | Lin | Brownout | Switch on the lanes in order 2, 1, 3 | 10 |
| 5 | Sol | Cold chain | Reach the clinic within 24 seconds | 9 |
| 4 | Ro | Night shift | Restart the looms in order 3, 2, 1 | 12 |
| 3 | Nell | Salt burn | Flush three irrigation lines | 14 |
| 2 | Venn | Proof of life | Find the single-band archive locker | 16 |
| 1 | Ora | The last bell | Submit the appeal within 31 seconds | 20 |

The inner requests are in the first open market block in each zone. Turquoise lamps identify the active street equipment. The HUD shows distance to the next turn or target, a facing-relative arrow, and a short reminder. Wrong switches reset the circuit. Timers use unpaused game time and stop on arrival, so the return trip is free. Collect the credits in person. A missed deadline leaves the job available.

## Implementation and verification

All names, dialogue, mechanisms, procedural character geometry and materials are original code. The eight contacts use the engine’s bundled Three.js primitives and patched standard material, with separate light strips and contact discs. Five instanced batches show jobs within 89 m along the route. The first block has 13,324 triangles across all batches before shadow or reflection passes. One CPU-only test at the first intersection averaged 0.050 ms per pose update in Node over 2,400 calls after 150 warmups. This excludes rendering, upload and HUD cost. Pose updates are capped at 20 Hz. The residents are simplified figures with text dialogue, no dedicated voice, navigation or physical collision. The directional helper uses the alley grid and does not find arbitrary detours through rooms.

The run record stores completed IDs, the active request, used switches and timer. Restore replays valid steps and recomputes earnings from known unique jobs before the route wallet subtracts paid tolls. Starting a new run clears the ledger. No progress goes into settings. The route wallet restore accepts a third optional earnings argument and the route system passes the restored neighbourhood earnings. With the feature off that amount defaults to zero.

Run `node --test scripts/zoneone/tests/neighbours*.mjs scripts/zoneone/tests/economy.mjs` for reachability, in-world interaction hooks, state reset, payouts, timer and one-resume checks. The browser check in `scripts/zoneone/checks/neighbours.cjs` covers both valves, payout, duplicate hand-in and cancellation.
