import { locations } from './data.js';

export const width = 432;
export const height = 268;
export const spawn = { x: 221, y: 180 };
const trails = [
  [[221, 276], [221, 155], [221, 86]],
  [[75, 139], [108, 139], [120, 127], [120, 101]],
  [[105, 141], [179, 141], [193, 150], [252, 150], [269, 138], [345, 138], [364, 154], [387, 154]],
  [[318, 139], [318, 102]],
  [[108, 138], [108, 202]],
  [[318, 139], [318, 207]],
  [[108, 202], [135, 218], [188, 218], [201, 208], [221, 208], [273, 208], [294, 217], [337, 217]],
];
const sprites = {
  flag: ['..#####.', '..#...#.', '..#####.', '..#.....', '..#.....', '..#.....', '.###....'],
  sword: ['.....###', '.....###', '....###.', '...###..', '.#.##...', '..##....', '.#..#...', '#.......'],
  book: ['.###.###', '.#.#.#.#', '.#.#.#.#', '.###.###', '.#.#.#.#', '.###.###', '....#...'],
  gem: ['..####..', '.######.', '########', '.######.', '..####..', '...##...'],
  scroll: ['.######.', '##....#.', '.######.', '.#..##..', '.####...', '.#..#...', '.####...'],
  cup: ['.######.', '##.##.##', '#..##..#', '.######.', '...##...', '...##...', '..####..'],
  tower: ['.#.#.#..', '.#####..', '..###...', '..#.#...', '..###...', '..###...', '.#####..'],
  code: ['..#....#', '.#....#.', '#....#..', '.#..#..#', '..#...#.'],
  gear: ['...##...', '.#.##.#.', '..####..', '###..###', '###..###', '..####..', '.#.##.#.', '...##...'],
  spark: ['...#....', '...#....', '..###...', '#######.', '..###...', '...#....', '...#....'],
  cloud: ['...##...', '..####..', '######..', '########', '.######.'],
};

export function drawIcon(ctx, kind, x, y, color) {
  ctx.fillStyle = color;
  sprites[kind].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === '#') ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  });
}

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function terrain(canvasWidth, canvasHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  return canvas;
}

function strokeTrails(ctx, color, thickness, scale = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const points of trails) {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x * scale, y * scale);
      else ctx.lineTo(x * scale, y * scale);
    });
    ctx.stroke();
  }
}

function tree(ctx, { x, y, variant }) {
  const palettes = [
    ['#142a23', '#224330', '#315a3b', '#487047', '#618352'],
    ['#172e25', '#2b4c33', '#3b653d', '#57804c', '#77955a'],
    ['#152b27', '#213f34', '#2d5743', '#3c6b50', '#558563'],
  ];
  const [shade, dark, middle, light, tip] = palettes[variant];
  rect(ctx, '#21392a', x - 10, y - 3, 22, 4);
  rect(ctx, '#4b3b2b', x - 2, y - 10, 5, 10);
  rect(ctx, '#886341', x, y - 9, 2, 7);
  for (let row = 0; row < 16; row++) {
    const tier = row < 5 ? row : row < 10 ? row - 2 : row - 3;
    const half = tier + 2;
    const top = y - 32 + row * 2;
    rect(ctx, shade, x - half, top, half * 2 + 1, 2);
    if (row < 15) rect(ctx, row % 5 === 4 ? dark : middle, x - half + 1, top, half * 2 - 2, 2);
    if (row % 3 !== 2) rect(ctx, row < 5 ? tip : light, x - half + 2, top, half, 1);
  }
  rect(ctx, '#73915a', x - 1, y - 34, 2, 2);
  rect(ctx, dark, x + 6, y - 12, 5, 2);
  rect(ctx, light, x - 8, y - 7, 5, 1);
}

function roof(ctx, x, y, half, rise, palette) {
  const [edge, base, highlight] = palette;
  for (let row = 0; row <= rise; row++) {
    const span = Math.min(half, 2 + Math.floor(row * (half - 2) / (rise * .67)));
    rect(ctx, edge, x - span - 1, y + row, span * 2 + 3, 1);
    if (row > 1 && row < rise - 1) {
      rect(ctx, row % 4 === 0 ? highlight : base, x - span + 1, y + row, span * 2 - 1, 1);
      if (row % 4 === 2) {
        for (let tile = x - span + 4; tile < x + span; tile += 7) rect(ctx, edge, tile, y + row, 1, 1);
      }
    }
  }
  rect(ctx, highlight, x - half, y + rise - 2, half * 2 + 1, 1);
}

function windowTile(ctx, x, y) {
  rect(ctx, '#272b29', x, y, 8, 10);
  rect(ctx, '#cc9d57', x + 1, y + 1, 6, 7);
  rect(ctx, '#f0ca78', x + 2, y + 2, 4, 4);
  rect(ctx, '#7b5739', x + 3, y + 1, 1, 7);
  rect(ctx, '#7b5739', x + 1, y + 4, 6, 1);
}

const buildings = {
  guild: { half: 28, wall: '#a88761', roof: ['#3d2a24', '#873e34', '#bd624a'] },
  house: { half: 20, wall: '#ad9171', roof: ['#262d3c', '#3a5668', '#628799'] },
  hall: { half: 22, wall: '#b19562', roof: ['#443628', '#877041', '#b59959'] },
  tower: { half: 11, wall: '#918493', roof: ['#312942', '#59456e', '#8d72a0'] },
};

function buildLandmark(ctx, location) {
  const { x, y, kind } = location;
  const bottom = y - 8;
  if (kind === 'camp') {
    rect(ctx, '#53674b', x - 14, y + 2, 28, 3);
    rect(ctx, '#394738', x - 12, y - 11, 24, 13);
    rect(ctx, '#7c805e', x - 10, y - 10, 20, 10);
    rect(ctx, '#606b55', x - 8, y - 8, 16, 6);
    rect(ctx, '#efce82', x - 1, y - 7, 2, 4);
    rect(ctx, '#efce82', x - 2, y - 6, 4, 2);
    return;
  }
  if (kind === 'board') {
    rect(ctx, '#352b23', x - 10, bottom - 10, 20, 13);
    rect(ctx, '#6f4f36', x - 7, bottom - 9, 3, 16);
    rect(ctx, '#6f4f36', x + 5, bottom - 9, 3, 16);
    rect(ctx, '#a97641', x - 12, bottom - 12, 24, 3);
    rect(ctx, '#8e5f38', x - 9, bottom - 8, 18, 9);
    rect(ctx, '#e1bf7f', x - 6, bottom - 7, 6, 6);
    rect(ctx, '#d2ad70', x + 2, bottom - 6, 5, 5);
    return;
  }
  if (kind === 'shrine') {
    rect(ctx, '#3c5143', x - 16, bottom - 1, 32, 5);
    rect(ctx, '#728278', x - 13, bottom - 5, 26, 5);
    rect(ctx, '#a0a387', x - 10, bottom - 9, 20, 4);
    rect(ctx, '#57685f', x - 5, bottom - 18, 10, 10);
    rect(ctx, '#788a7a', x - 3, bottom - 19, 6, 8);
    drawIcon(ctx, 'gem', x - 4, bottom - 22, '#bfe1ad');
    return;
  }

  const { half, wall, roof: colors } = buildings[kind];
  const wallTop = bottom - (kind === 'tower' ? 35 : 17);
  rect(ctx, '#293328', x - half - 2, bottom - 2, half * 2 + 8, 6);
  rect(ctx, '#433b31', x - half, wallTop, half * 2 + 1, bottom - wallTop);
  rect(ctx, wall, x - half + 1, wallTop + 1, half * 2 - 1, bottom - wallTop - 3);
  for (let row = wallTop + 4; row < bottom - 2; row += 5) {
    rect(ctx, '#5b54454f', x - half + 1, row, half * 2 - 1, 1);
    for (let brick = x - half + 3 + row % 7; brick < x + half - 2; brick += 8) rect(ctx, '#5b544560', brick, row, 1, 3);
  }
  if (kind === 'tower') {
    windowTile(ctx, x - 4, wallTop + 6);
    windowTile(ctx, x - 4, wallTop + 18);
  } else {
    windowTile(ctx, x - half + 4, wallTop + 5);
    windowTile(ctx, x + half - 11, wallTop + 5);
  }
  rect(ctx, '#3b3027', x - 4, bottom - 11, 9, 11);
  rect(ctx, '#795639', x - 3, bottom - 9, 7, 8);
  rect(ctx, '#e6b36c', x + 1, bottom - 5, 1, 1);
  rect(ctx, '#a18f70', x - 6, bottom, 13, 2);
  roof(ctx, x, wallTop - (kind === 'tower' ? 19 : 18), half + 3, 19, colors);
  if (kind === 'guild') {
    rect(ctx, '#a18b61', x - 1, wallTop - 31, 1, 14);
    rect(ctx, '#ca8654', x, wallTop - 30, 10, 5);
    rect(ctx, '#9f5341', x, wallTop - 26, 8, 2);
  }
}

function drawMarker(ctx, x, y, location, active, time) {
  const above = { guild: 60, house: 53, tower: 70, hall: 52, camp: 25, board: 33, shrine: 42 };
  const top = Math.max(4, y - above[location.kind]) + (active ? Math.round(Math.sin(time * 5) * 2) : 0);
  rect(ctx, '#1a2824', x - 8, top, 17, 14);
  rect(ctx, location.color, x - 7, top + 1, 15, 12);
  rect(ctx, active ? '#3c4a32' : '#24372e', x - 6, top + 2, 13, 10);
  rect(ctx, location.color, x - 1, top + 13, 3, 2);
  drawIcon(ctx, location.icon, x - 4, top + 3, location.color);
}

export function createWorld() {
  const ground = terrain(width, height);
  const ctx = ground.getContext('2d');
  const random = randomFrom(2211);
  rect(ctx, '#365337', 0, 0, width, height);

  for (let i = 0; i < 2900; i++) {
    const colors = ['#3c593b', '#345137', '#425f3e', '#304b35', '#385739'];
    rect(ctx, colors[i % colors.length], random() * width, random() * height, 2 + Math.floor(random() * 8), 1 + Math.floor(random() * 5));
  }

  // A stream and shoreline separate the clearing from the eastern forest.
  for (let y = 0; y < height; y++) {
    const bank = 413 + Math.round(Math.sin(y / 24) * 6);
    rect(ctx, '#526d57', bank - 4, y, 25, 1);
    rect(ctx, '#2e5354', bank, y, 22, 1);
    rect(ctx, '#39676a', bank + 3, y, 13, 1);
    if (y % 7 === 1) rect(ctx, '#5b8380', bank + 2 + random() * 12, y, 3 + Math.floor(random() * 5), 1);
  }

  for (let i = 0; i < 740; i++) {
    const x = 5 + random() * 397;
    const y = random() * height;
    const color = i % 13 === 0 ? '#d7b95f' : i % 7 === 0 ? '#a6a56b' : '#648050';
    rect(ctx, color, x, y, 1, 1);
    rect(ctx, '#2c4832', x + 1, y + 1, 2, 1);
  }

  strokeTrails(ctx, '#536246', 21);
  strokeTrails(ctx, '#8b7854', 17);
  strokeTrails(ctx, '#a48a60', 13);
  strokeTrails(ctx, '#ae9368', 7);
  const pathPixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < 1150; i++) {
    const x = Math.floor(random() * width);
    const y = Math.floor(random() * height);
    if (pathPixels[(y * width + x) * 4] === 174) {
      rect(ctx, i % 2 ? '#93805b' : '#bda478', x, y, 1 + (i % 3), 1);
    }
  }

  const trees = [];
  for (let row = 0; row < 14; row++) {
    for (let column = 0; column < 25; column++) {
      const x = column * 18 + Math.floor(random() * 13) - 6;
      const y = row * 21 + Math.floor(random() * 13) + 2;
      const edge = x < 65 || y < 39 || y > 245 || x > 421;
      const grove = ((x >= 145 && x <= 173) || (x > 268 && x < 290)) && y > 72 && y < 125;
      const clearing = locations.some(spot => Math.abs(x - spot.x) < 33 && Math.abs(y - spot.y + 13) < 36);
      if ((edge || grove) && !clearing && !(x > 201 && x < 242 && y > 240)) {
        trees.push({ x, y, variant: Math.floor(random() * 3) });
      }
    }
  }
  const treeSprites = [0, 1, 2].map(variant => {
    const canvas = terrain(36, 40);
    tree(canvas.getContext('2d'), { x: 17, y: 35, variant });
    return canvas;
  });
  const scenery = [...trees.map(spot => ({
    y: spot.y,
    draw: target => target.drawImage(treeSprites[spot.variant], spot.x - 17, spot.y - 35),
  })),
    ...locations.map(spot => ({ y: spot.y - 6, draw: target => buildLandmark(target, spot) }))].sort((a, b) => a.y - b.y);
  const motes = Array.from({ length: 24 }, () => ({ x: 37 + random() * 365, y: 35 + random() * 208, phase: random() * Math.PI * 2 }));
  const obstacles = [
    ...trees.map(({ x, y }) => ({ left: x - 4, right: x + 4, top: y - 5, bottom: y + 1 })),
    ...locations.filter(spot => spot.kind !== 'camp').map(({ x, y, kind }) => {
      const half = buildings[kind]?.half ?? 10;
      return { left: x - half, right: x + half, top: y - (kind === 'tower' ? 44 : 27), bottom: y - 7 };
    }),
  ];
  return { ground, scenery, motes, obstacles };
}

export function canWalk(world, x, y) {
  return x >= 6 && x <= 402 && y >= 32 && y <= height - 5 &&
    !world.obstacles.some(box => x + 3 > box.left && x - 3 < box.right && y > box.top && y - 4 < box.bottom);
}

export function renderWorld(ctx, world, player, active, time) {
  ctx.drawImage(world.ground, 0, 0);
  let playerDrawn = false;
  for (const item of world.scenery) {
    if (!playerDrawn && player.y < item.y) {
      player.draw(ctx);
      playerDrawn = true;
    }
    item.draw(ctx);
  }
  if (!playerDrawn) player.draw(ctx);

  if (time > 0) {
    const dusk = (1 - Math.cos(time * Math.PI / 85)) * .135;
    rect(ctx, 'rgba(16, 22, 51, ' + dusk + ')', 0, 0, width, height);
  }
  for (const mote of world.motes) {
    const flicker = Math.sin(mote.phase + time * 1.8);
    if (flicker > .36) rect(ctx, flicker > .8 ? '#e0ce7b' : '#94a367', mote.x + Math.sin(time * .8 + mote.phase) * 2, mote.y + Math.cos(time + mote.phase) * 2, 1, 1);
  }
  for (const location of locations) drawMarker(ctx, location.x, location.y, location, active === location, time);
}

export function renderMinimap(ctx, player) {
  const scale = .25;
  rect(ctx, '#223b30', 0, 0, 108, 67);
  strokeTrails(ctx, '#8d7957', 8, scale);
  for (const location of locations) rect(ctx, location.color, location.x * scale - 1, location.y * scale - 1, 3, 3);
  rect(ctx, '#1a211a', player.x * scale - 2, player.y * scale - 2, 5, 5);
  rect(ctx, '#fff0b9', player.x * scale - 1, player.y * scale - 1, 3, 3);
}

