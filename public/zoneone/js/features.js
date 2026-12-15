// ZONE ONE · features: the ONE list of what is in the game.
//
// Each line imports one feature file, and that file registers its system(s) (js/systems.js). The order
// of these lines is the order systems start, update, and get first refusal on keys, E and the prompt.
//
// RULES (they are what keeps eight branches from colliding in this file; CONTRACT.md "Files"):
//   * exactly ONE line per feature:   import './features/<name>.js';
//   * put it under the comment for its first letter, alphabetical within the letter. Never at the end.
//   * touch nobody else's line. No other code here.
// Two branches can only collide when their names start with the same letter and land in the same gap.
// Then keep both lines: the repo's .gitattributes marks this file merge=union, so a local `git merge`
// does exactly that by itself.

// a
// b
import './features/bicycle.js';
// c
import './features/city.js';
// d
// e
// f
import './features/flood.js';
// g
import './features/greenway.js';
// h
// i
// j
// k
// l
// m
import './features/maya.js';
// n
// o
// p
import './features/parkour.js';
import './features/player.js';
// q
// r
import './features/robodog.js';
import './features/route.js';
import './features/run.js';
// s
// t
import './features/transit.js';
import './features/thirst.js';
// u
// v
// w
// x
// y
// z
