# Through the roof

From the mattress, walk to the centre of the patch of daylight under the living-room opening. Press E on PULL UP TO ROOF, or tap Space there. The player turns to grip the window-side lip. E on DROP INTO FLAT returns through the same opening. Maya stays in the flat. The roof is walkable and the guard can pass close by. The front door and street are still closed.

- Sprint forward with Shift and W, then tap C to slide. The slide brakes on contact or when it runs out of supporting ground.
- Walk or run at the low crate next to the mattress and tap Space while moving forward. A clear low obstacle with a supported landing triggers a vault. Try facing the south windows from just north of the crate. A normal jump remains available elsewhere.
- Press V to watch the body. The roof interaction also works in first person. Use `?off=parkour` for the old motor.

## Design and limits

The player motor checks an optional traversal callback before ordinary integration. The parkour system adds collision to the existing parapet, tank and motor house. Three motion curves drive the capsule and blend joint poses on the existing rig. No extra models, textures, dependencies or external animations. Traversal is original code. The design references the owner's [noun-wtf parkour motor](https://github.com/snaveoguh/noun-wtf/tree/6a8b39bd6fc18d646001df2b4d69d90e28934afc/packages/nouns-webapp/src/miniapps/world2/parkour/sim) for the distinction between a supported vault, slide and pull-up. No project files were imported.

The pull-up follows one authored opening. Hand placement is approximate. The coat tails can intersect the legs. The slide checks collision at the current frame and the vault samples level collision boxes at 9 cm intervals. No general wall runs, hanging system or unrestricted climbing. The guard is a patrolling sensor and has no capture routine.

[Before](shots/parkour/before.png) · [Reach](shots/parkour/reach.png) · [On the roof](shots/parkour/rooftop.png)

The before frame uses the wall-art branch. Reach and roof show the combined build with the new coat. All three use a fixed inspection camera and 1920×1080 output through the game post pass. The interior pair uses the same camera. The roof frame follows the actual climb, with a second camera above the opening.
