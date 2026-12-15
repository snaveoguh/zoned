# Market gradients

Each of 21 markets has two raised runs between flat intersections. The outer streets at 28 m either side have individual risers alongside a continuous lane. Inner alleys stay flat at shop entrances. Longer ramps outside the markets rise up to 2.94 m. The surface, shader and stepped geometry are original procedural work. The masonry uses existing floor material inputs from the flat. The wet screen-space reflection pass still targets the original deck level. Inclined surfaces use specular highlights.

The player, Maya, pedestrians and wheels sample the street profile. The car and bicycle use their wheel spans for pitch. Ground checks follow the new road height with the same 1 cm tolerance, and require grounded movement. Street mist now decays below eye level. The distant cloud and spray layers remain.
