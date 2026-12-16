// Fictional residents. Stable index order is shared by the markets and shops.
// Each trade constrains its wardrobe and has a memory and line of its own.
const trades = [
  [
    'Sailmaker',
    'tunic',
    'wrap scarf turban',
    'I cut my first sail from a wedding tent.',
    'Keep a spare length of cord. The wind always wins.',
  ],
  [
    'Ferry clerk',
    'vest',
    'cap hijab none',
    'I stamped tickets through three days of rain.',
    'Last sailing leaves when that lamp goes green.',
  ],
  [
    'Kiln worker',
    'apron',
    'wrap none cap',
    'I found a vein of red clay under the tracks.',
    'Hear that ring? That is how you know a good pot.',
  ],
  [
    'Tide reader',
    'robe',
    'turban hijab scarf',
    'I learnt the tides from the stairs outside our house.',
    'Watch the third step. If it disappears, turn back.',
  ],
  [
    'Spice trader',
    'robe',
    'turban wrap hijab',
    'My aunt left me her scales and a tin of cloves.',
    'Smell the pods before you buy. Some are hollow.',
  ],
  [
    'Radio repairer',
    'vest',
    'cap scarf none',
    'I heard a voice from beyond the walls once.',
    'Keep the dial just shy of the weather band.',
  ],
  [
    'Fish seller',
    'apron',
    'wrap brim hijab',
    'I grew up gutting silverfish on a rocking deck.',
    'The boats got here early. We’re running low on ice.',
  ],
  [
    'Tailor',
    'tunic',
    'hijab scarf none',
    'I stitched my first suit by candlelight.',
    'I can turn that lining into a second pocket.',
  ],
  [
    'Roof gardener',
    'shirt',
    'brim wrap scarf',
    'I planted the first lemon tree on the ferry roof.',
    'There are bees up there again. Real ones.',
  ],
  [
    'Night porter',
    'coat',
    'cap scarf turban',
    'I kept the west lift running during the blackout.',
    'The stairs are quicker if you know the landings.',
  ],
  [
    'Glass blower',
    'apron',
    'wrap none cap',
    'I still keep the first bottle I blew.',
    'That blue comes from the copper in the sand.',
  ],
  [
    'Map seller',
    'vest',
    'brim hijab none',
    'I mapped the old canal before the last flood.',
    'Check the date. Half the lanes have moved.',
  ],
  [
    'Tea brewer',
    'robe',
    'scarf wrap turban',
    'My father taught me to toast cardamom in a spoon.',
    'Leave the cup on the sill when you’re done.',
  ],
  [
    'Courier',
    'shirt',
    'cap scarf hijab',
    'I crossed five districts on a single borrowed wheel.',
    'Delivery for the north gate. Let me through.',
  ],
  [
    'Tower cleaner',
    'coat',
    'hijab wrap cap',
    'Once I watched a cloud pass through the office.',
    'Those bright windows take all night to clean.',
  ],
  [
    'Bookbinder',
    'vest',
    'none turban hijab',
    'I dried a library of pages one leaf at a time.',
    'Open it flat. I made the spine flexible.',
  ],
  [
    'Boat painter',
    'tunic',
    'brim scarf wrap',
    'I painted both names on the new ferry.',
    'Gold paint fades first in this sun.',
  ],
  [
    'Net diver',
    'shirt',
    'none cap brim',
    'I found an old railway clock under the jetty.',
    'It gets cold fast past the second buoy.',
  ],
  [
    'Lamp keeper',
    'coat',
    'cap turban scarf',
    'I carried a lantern across the bridge every dusk.',
    'If you see red by the pier, fetch the mechanic.',
  ],
  [
    'Street musician',
    'robe',
    'turban scarf none',
    'I played at the opening of the lower crossing.',
    'That echo is the best part of this street.',
  ],
];
const ambitions = [
  'I’m saving for a skiff.',
  'My sister wants me to move inland.',
  'I send half my pay home.',
  'I sing with the dawn choir.',
  'I’m looking for my old neighbour.',
  'I keep a room above the baths.',
  'I owe the ferryman a favour.',
  'I study at night.',
  'My family moved to the gardens.',
  'I collect old keys.',
  'I’m teaching my niece the trade.',
  'I mend bikes on Sundays.',
  'I’m hoping for a stall by the water.',
  'I’m waiting on a letter.',
  'I still miss the old quay.',
  'My brother wants to open a café.',
  'I take the long way home.',
  'I sleep best on the water.',
  'I keep pigeons on the roof.',
  'I promised to be home by dusk.',
  'I’ve never seen Zone One.',
  'I swap stories for breakfast.',
  'I walk here from the flats.',
  'I’m building a roof garden.',
  'I want to see the far shore.',
];
const given =
  'Asha Juma Nuru Salim Zuri Baraka Imani Omar Lela Hamisi Rehema Musa Amina Bakari Saida Kito Mariam Taji Hawa Jabari Neema Ali Sifa Amari Pendo'.split(
    ' ',
  );
const family =
  'Kombo Mwinyi Mugo Omari Kale Rai Bahari Duma Rashid Njoro Kalu Malik Wema Manda Baya Noor Amani Zaki Patel Mosi'.split(
    ' ',
  );
// Fabric, binding, lower layer. Colours are sRGB for Three.Color.setHex.
const dyes = [
  [0x18626a, 0xf4ac46, 0x23313c],
  [0x97483b, 0xefc39c, 0x3e2625],
  [0x465785, 0xa4cde4, 0x262b47],
  [0xc28533, 0x493141, 0x553d36],
  [0x324542, 0xc1925d, 0x1d2f34],
  [0xbac9b0, 0x186059, 0x355654],
  [0x79384a, 0xcc9566, 0x32242b],
  [0x45385d, 0xe58167, 0x342e42],
  [0xd7bc8c, 0x793734, 0x685750],
  [0x2f7492, 0xebe8c6, 0x182238],
  [0x263346, 0xd67b41, 0x313139],
  [0xc45632, 0x243c4d, 0x454249],
  [0x436b43, 0xf4d582, 0x273328],
  [0x97658a, 0x413458, 0x453442],
  [0x242426, 0xa9aaa5, 0x3f4141],
  [0x448583, 0xd7afb5, 0x334754],
  [0x99662e, 0x233c33, 0x423b33],
];
const skins = [
  0x643929, 0x945631, 0x613527, 0xad714e, 0x4e3025, 0x784932, 0xbb8763,
  0x803a23, 0x50332c,
];
const hair = [0x1a1516, 0x302221, 0x362a24, 0x473b33, 0x211c1c, 0x75695d];
function resident(id) {
  const row = Math.floor(id / 20),
    col = id % 20;
  const [occupation, garment, options, memory, line] = trades[col];
  const [cloth, trim, trousers] = dyes[(id * 7 + row) % dyes.length];
  const j = (row * 11 + col * 7) % 25;
  let seed = id + 1971;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (items) => items[Math.floor(rand() * items.length)];
  rand();
  return Object.freeze({
    id,
    name: given[j] + ' ' + family[(col + j * 3) % 20],
    occupation,
    history: memory + ' ' + ambitions[j],
    line,
    cloth,
    trim,
    trousers,
    garment,
    skin: pick(skins),
    hair: pick(hair),
    headwear: pick(options.split(' ')),
    face: pick(['round', 'long', 'angular', 'square']),
    height: 0.9 + 0.21 * rand(),
    width: 0.81 + 0.46 * rand(),
    stride: 0.86 + 0.24 * rand(),
    pattern: pick(['stripe', 'plain', 'check', 'border']),
  });
}
export const characters = Object.freeze(
  Array.from({ length: 500 }, (_, i) => resident(i)),
);
export function character(i) {
  return characters[((Math.trunc(i) % 500) + 500) % 500];
}
