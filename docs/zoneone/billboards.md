# Canyon billboards

[Reed alphabet and artwork at 1920 × 1080](shots/billboards/alphabet.png)

The LED panels show four original in-world campaigns. Duskpith sells a citrus ration, Nacre advertises perfume from Orchid House, the Voice promotes Agenda 33, and a vermilion fish advertises Nightfin ferries. Japanese captions read 夕陽の果実 (fruit of the setting sun), 蘭の香り (orchid scent), ひとつの街 (one city) and 夜の渡し船 (night ferry).

## Reading Reed

The imaginary script runs right to left along a continuous waterline. Its joined curves take inspiration from Arabic calligraphy and its pictorial forms from Egyptian hieroglyphs. It encodes Latin A–Z. It does not represent Arabic or Egyptian words.

| Plain | Diamond above | Motif |
|---|---|---|
| A | N | Reed |
| B | O | Eye |
| C | P | Ibis |
| D | Q | Lily |
| E | R | Urn |
| F | S | Sail |
| G | T | Key |
| H | U | Curl |
| I | V | Gate |
| J | W | Vessel |
| K | X | Plume |
| L | Y | Hook |
| M | Z | Ripple |

Import `reed` from `billboards/script.js` and call `reed(context, 'NIGHTFIN', x, y, width, height, colour)` with a Canvas 2D context. The renderer uppercases letters, retains spaces and skips punctuation. Each stroke is an original vector path. Latin and Japanese captions use browser system fonts, so Japanese coverage varies by device. All illustrations, props and shader code were created for this game. There are no downloaded images, branded assets or font files.

## Runtime

The `billboards` system builds a single 2048 × 2048 canvas texture once and uses two instanced draws per visible pass for the screens and housings. It updates LED scan and brightness uniforms, and rebuilds the nearby list every 22 metres. No new lights or camera passes. Use `?off=billboards` for comparison. The only state is `ctx.state.billboards.faces`. No keys or events.

The west tower has a flower panel at (−60.28, 79, −34.2). The first Nightfin span is 59 metres down the route. The atlas and an isolated WebGL view from metre 46 were reviewed. Full-scene timing and sightlines require integrated captures.
