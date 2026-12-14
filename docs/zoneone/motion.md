# Worker locomotion

This revision changes the existing worker, with no new model or art dependencies. The rig and sources are in player.md. No controls changed. Press V for third person, then use A and D to sidestep, W and S for forward and reverse, Shift to run, C to crouch and Space to jump. Stop at a wall to check settling. Use the engine's existing `?off=player` to fall back to its placeholder.

The motion controller measures actual movement after player collision instead of commanded velocity. It filters acceleration and local direction, shortens the step in a crouch, turns the hips towards sideways travel, and keeps the head closer to the look direction. The return foot follows an arc. Ground contact uses a linear stance segment and a two-link ankle solve with lateral reach. Jumping tucks the legs asymmetrically. Landing compresses and releases the pelvis. Doorway teleports and new runs reset the gait.

The foot solve assumes a flat local floor. Quick reversals and crossing a step can still produce visible sliding. The body turns independently of the gaze but the input and bodycam remain the engine's. The skinned worker still has stylized rigid clothing folds and the fingers retain their original pose.

The matched images in shots/motion sample a sideways step in the living room. Both use 35 fixed motor updates at 60 Hz from (3.8, 0, 5.5) with D held after update nine, a camera at (2.78, 1.18, 3.47) in flat coordinates, fast GI, low preset and 1920×1080 output. The normal camera follows the player in play. The node tests exercise foot trajectory, blocking, yaw wrapping, resets and landing. The browser check covers the sideways pose and stopping.
