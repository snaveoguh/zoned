# Movement and water

The engine uses exponential horizontal response with a softer sprint launch, faster braking, restrained camera banking and landing compression. Shoulder distance retracts immediately when blocked. The animated GLB blends torso and limb motion for turns, airtime, landing and swimming. The first-person material discards nearby cloth and the vest at fragment level. Moving individual skinned vertices off screen could stretch triangles across the camera. The user's exact GPU artifact still needs hardware confirmation.

All new poses and movement are procedural. The existing player model and material sources are listed in player.md. No new character assets.
