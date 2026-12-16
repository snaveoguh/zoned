# Fold workshops

See [The Fold](wilds.md) for entry links, controls and the one-room limit. A resumed run restores stock and payments through the existing run ledger. Starting a new run clears the ledger.

The street remains loaded but hidden during a visit. The player temporarily uses the workshop's collision boxes. A visit preserves the original street position, camera mode and ground query, so the same doorway works across floating-origin shifts. The room uses up to three instanced prop batches and a worker. The occupier mesh loads asynchronously, so the counter can be used before the worker appears. Equipment and stock are set dressing around three interaction areas. Work is a sequence of prompted actions.

The street adds six pedestrian batches, two entrance batches and a portrait screen batch. Citizens use distance-based detail. Doors and screens refresh only on parcel changes. Indoor visits skip updates to all three of those systems. GPU frame times on player hardware remain unmeasured.

All new meshes and shaders use original code. Workers use the existing worker.glb and commuter tailoring. Halftone signs sample 16 existing studies from assets/register/people. The room uses existing wall paint and rust maps. No external assets added.
