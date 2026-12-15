# Falling from floor 21

Near an open stretch of the roof parapet, face out and jump while pressing forward (W, Up or gamepad). The first approach warns of a fatal drop. Walking alone stops against the parapet. Forward jump adds enough lift to clear it. The normal player motor then applies gravity, steering and ground collision. The tower has a matching solid footprint below the flat.

Once descending faster than 10 m/s and more than 2 m below the flat floor, parkour calls `run.ending('fall')` to invalidate resume. The first solid landing or crossing of the flood plane at y=1.4 calls `run.end('fall')` once. The player remains at impact while the end card is up. A new run resets the latch, warning and traversal inputs. No new save or respawn path was added.

`node --test scripts/zoneone/tests/falls.mjs` drives the actual motor, compiled flat collision and one-shot run in Node with a pinned clock. Four of five new tests failed at 694dfb1. All five passed after the fix. The jump matrix covers 48 cases across four edges, two speeds, 20/60/144 Hz and two surfaces. It checks free fall before impact, one recorded death and a fresh run able to climb again. The y=3 surface is a test collider. Only actual level colliders and flood water can register impacts in play. Decorative distant geometry has no impact collision.
