// A 480 × 272 pixel room. Coordinates use the floor grid, independent of CSS zoom.
const ctx = document.querySelector("canvas").getContext("2d");
const ink = "#36304a",
  wood = "#ac6150",
  gold = "#f3aa68",
  cream = "#ffedc0",
  mint = "#84ebce",
  shade = "#704555";
function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function box(x, y, w, h, c, b = ink, s = 2) {
  rect(x, y, w, h, b);
  rect(x + s, y + s, w - 2 * s, h - 2 * s, c);
}
function shadow(x, y, w) {
  rect(x + 3, y - 2, w - 6, 6, "#b57461");
  rect(x, y, w, 3, "#b57461");
}
function sprite(x, y, rows, colors, s = 2) {
  rows.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (colors[key]) rect(x + i * s, y + j * s, s, s, colors[key]);
    }),
  );
}
function plant(x, y, s = 2) {
  sprite(
    x,
    y,
    [
      "    kk      ",
      "   khgk  kk ",
      "   khgk khgk",
      " kk kgkkhggk",
      "khhkkgkhggk ",
      "kghhkgkggk  ",
      " kkggdgkkhk ",
      "   kkdgggk  ",
      "  kkkkkkkk  ",
      "  kwwwwwok  ",
      "   koooak   ",
      "   kooook   ",
      "    kkkk    ",
    ],
    {
      k: ink,
      h: "#a3d86a",
      g: "#48aa75",
      d: "#27746c",
      w: cream,
      o: "#ed8758",
      a: "#ba5e51",
    },
    s,
  );
}
function books(x, y, n) {
  const colors = ["#fa9b69", "#6ed0bc", "#8192df", "#f4cb79", "#ee7782"];
  for (let i = 0; i < n; i++) {
    const h = 10 + ((i * 7) % 6);
    box(x + i * 5, y - h, 6, h, colors[i % 5], ink, 1);
    rect(x + 1 + i * 5, y - h + 3, 4, 1, cream);
  }
}
function windowView(x) {
  box(x, 7, 114, 55, "#fff0c4", shade);
  const sky = ["#85c9ea", "#a4e1f7", "#bce7ed", "#ffe1b7", "#ffd29c"];
  sky.forEach((c, i) => rect(x + 4, 11 + 9 * i, 106, 9, c));
  for (const a of [8, 66]) {
    const b = a === 8 ? 21 : 15;
    rect(x + a, b + 3, 27, 4, "#fff5da");
    rect(x + a + 6, b, 13, 5, "#fff5da");
    rect(x + a + 10, b - 2, 6, 3, "#fff5da");
  }
  for (let i = 0; i < 10; i++) {
    const h = 7 + ((i * 17 + x) % 20),
      a = x + 4 + i * 10;
    rect(a, 56 - h, 11, h, "#91b4d1");
    rect(a + 7, 56 - h, 4, h, "#8299be");
    for (let j = 0; j < h - 4; j += 5) rect(a + 2, 58 - h + j, 3, 2, "#c5e1ea");
  }
  for (let i = 0; i < 8; i++) {
    const a = x + 4 + i * 13,
      h = 5 + ((i * 7) % 10);
    rect(a, 56 - h, 14, h, "#657fa9");
    rect(a, 56 - h, 13, 2, "#7794b2");
    rect(a + 3, 59 - h, 3, 2, "#ffcd95");
    rect(a + 8, 59 - h, 3, 2, "#b1d5e1");
  }
  for (const a of [36, 74]) {
    rect(x + a, 10, 5, 48, shade);
    rect(x + a, 10, 3, 48, "#fff0d0");
  }
  rect(x + 3, 30, 108, 3, "#fff0d0");
  box(x - 3, 56, 120, 7, "#e29a6c", shade);
  rect(x - 1, 57, 116, 2, cream);
  rect(x - 2, 4, 118, 4, ink);
  rect(x, 5, 114, 2, "#8b5361");
  for (const a of [0, 105]) {
    rect(x + a, 8, 9, 47, "#477991");
    rect(x + a + 2, 8, 4, 46, "#6ab6b7");
    rect(x + a, 36, 9, 3, gold);
  }
}
function wall() {
  rect(0, 0, 480, 75, "#e9c69e");
  for (let x = 0; x < 480; x += 16) rect(x, 0, 1, 69, "#dfb893");
  rect(0, 0, 480, 4, "#93585a");
  rect(0, 4, 480, 2, "#bc8067");
  rect(0, 65, 480, 10, shade);
  rect(0, 66, 480, 4, "#bf785f");
  windowView(61);
  windowView(305);
  box(195, 12, 90, 42, "#fff1c9", shade);
  rect(198, 15, 84, 36, "#f9ebc9");
  for (let i = 0; i < 3; i++) {
    const x = 203 + i * 26;
    rect(x, 20, 20, 3, "#997e77");
    for (let j = 0; j < 2 - (i % 2); j++) {
      rect(x + j * 4, 27 + 11 * j, 13, 9, "#d9b18e");
      rect(x + j * 4, 26 + 11 * j, 12, 9, ["#ef8f79", "#ebc556", "#60ba9c"][i]);
      rect(x + j * 4 + 2, 29 + 11 * j, 7, 1, shade);
    }
  }
  // Side bookcase, coffee machine and a wall clock.
  box(7, 15, 43, 68, "#ac695b");
  rect(11, 19, 35, 59, "#664258");
  for (const y of [37, 56, 76]) {
    books(13, y, 6);
    rect(10, y, 37, 3, gold);
  }
  plant(20, 2, 1);
  box(431, 52, 44, 31, "#d5895c");
  rect(452, 54, 2, 27, shade);
  rect(446, 64, 2, 5, cream);
  rect(458, 64, 2, 5, cream);
  box(429, 48, 48, 6, cream);
  box(435, 27, 23, 22, "#706883");
  rect(440, 36, 13, 10, ink);
  rect(443, 40, 7, 5, cream);
  rect(439, 31, 8, 2, mint);
  plant(461, 35, 1);
  box(440, 5, 22, 21, cream);
  rect(450, 9, 2, 8, ink);
  rect(451, 15, 6, 2, ink);
}
function carpet(x, y, c, edge) {
  rect(x - 79, y - 2, 158, 52, "#c8886a");
  rect(x - 80, y - 4, 160, 51, edge);
  rect(x - 77, y - 1, 154, 45, c);
  for (const side of [-1, 1])
    for (let j = 0; j < 7; j++) {
      rect(x + (side === 1 ? 80 : -84), y + j * 7, 4, 3, cream);
      rect(x + (side === 1 ? 72 : -74), y + j * 7, 2, 3, edge);
    }
}
function floor() {
  rect(0, 70, 480, 202, "#d18b67");
  for (let j = 0; j < 17; j++) {
    const y = 75 + j * 12;
    rect(0, y, 480, 11, ["#edb67d", "#efbe85", "#eeb27b", "#f5c38a"][j % 4]);
    rect(0, y, 480, 1, "#ffd498");
    for (let a = -90 + ((j * 37) % 90); a < 480; a += 90) {
      rect(a, y, 1, 11, "#cd8a68");
      rect(a + 7, y + 4, 17, 1, "#df9f71");
      rect(a + 49, y + 7, 29, 1, "#ffcf94");
      rect(a + 58, y + 9, 9, 1, "#e9a575");
    }
  }
  carpet(125, 111, "#74bbb2", "#468f91");
  carpet(355, 111, "#dc9890", "#bc6d70");
  carpet(125, 207, "#9b9bc3", "#776fa1");
  carpet(355, 207, "#dfb457", "#b98152");
  for (const x of [5, 445]) {
    shadow(x, 181, 32);
    plant(x - 1, 142, 3);
  }
  plant(227, 233);
  // Narrow island in the aisle.
  shadow(221, 164, 39);
  box(221, 146, 38, 19, "#c07754");
  box(219, 137, 42, 20, gold);
  rect(221, 139, 38, 3, cream);
  rect(227, 159, 26, 2, "#734659");
  books(225, 150, 3);
  plant(244, 135, 1);
  for (const x of [14, 429]) {
    box(x, 244, 37, 12, wood);
    box(x - 2, 234, 41, 15, gold);
    books(x + 4, 243, 5);
  }
}
const palettes = [
  ["#46405a", "#27283e", "#f5b48f", "#57c6b0"],
  ["#b9564b", "#78354a", "#ffd0a4", "#f18289"],
  ["#625065", "#433850", "#c7896d", "#aaa1f9"],
  ["#e99a52", "#9d5148", "#ffd39e", "#edac4c"],
];
function person(x, y, n, t, active) {
  const [hair, low, skin, shirt] = palettes[n];
  const bob = (t + n * 3) % (active ? 4 : 12) < 2 ? 1 : 0;
  box(x - 1, y + 13, 34, 25, "#565272");
  const cut = [
    [
      "    kkkk kk     ",
      "  kkhhhhkhkkk   ",
      " khhhhhhhhhhhkk ",
      " khhlhhhhhhhlhk ",
    ],
    [
      "      kkkk      ",
      "    kkhhhhkk    ",
      "  kkhhhhhhhhkk  ",
      " khhhhhhhlhhhhk ",
    ],
    [
      "    kkkkkkkk    ",
      "  kkhhhhhhhhkk  ",
      " khhhwwhhhhhhhk ",
      " khhwhhhhhlhhhk ",
    ],
    [
      "    kkkkkkk     ",
      "   khhhhhhhkkk  ",
      "  khhwwhhhhhhhk ",
      " khhwhhhhhhlhhk ",
    ],
  ][n];
  sprite(
    x,
    y + bob,
    [
      ...cut,
      " khhhlhhhhlllhk ",
      " khhlsslllsslhk ",
      " klsssssssssslk ",
      " klskksssskkssk ",
      "kslsksksskskslsk",
      " ksskksssskkssk ",
      "  kssssp_ssssk  ",
      "  klssskkssslk  ",
      "   kksssssskk   ",
      "  kttkssssktkk  ",
      " kttttkwwkttttk ",
      " ktttttwwtttttk ",
      " kttttttttttttk ",
    ],
    {
      k: ink,
      h: hair,
      l: low,
      s: skin,
      p: "#d27c6a",
      _: skin,
      w: cream,
      t: shirt,
    },
  );
  if (n === 1 || n === 3) {
    rect(x + 1, y + 12 + bob, 5, 13, low);
    rect(x + 27, y + 12 + bob, 4, 13, low);
  }
  if (n === 0 || n === 2) {
    rect(x + 12, y + 16 + bob, 6, 2, ink);
    rect(x + 3, y + 14 + bob, 5, 2, ink);
    rect(x + 24, y + 14 + bob, 5, 2, ink);
  }
  if ((t + 3 * n) % 23 === 0)
    for (const a of [8, 20]) rect(x + a, y + 14 + bob, 4, 4, skin);
  if (n === 0) {
    rect(x, y + 10, 3, 10, ink);
    rect(x + 29, y + 10, 3, 10, ink);
    rect(x + 30, y + 12, 3, 7, mint);
  }
  if (n === 1) {
    rect(x + 24, y + 6, 6, 3, cream);
    rect(x + 25, y + 4, 3, 7, cream);
  }
}
function desk(x, y, n, t, working) {
  shadow(x - 65, y + 44, 130);
  box(x - 60, y + 34, 15, 12, wood);
  box(x + 45, y + 34, 15, 12, wood);
  person(x + 1, y - 10, n, t, working);
  box(x - 65, y + 24, 130, 16, wood);
  box(x - 66, y + 19, 132, 16, "#e39a65");
  rect(x - 64, y + 21, 128, 3, "#ffd79a");
  rect(x - 64, y + 32, 128, 2, "#bf7359");
  box(x - 36, y + 24, 24, 5, "#797893");
  rect(x - 28, y + 15, 8, 11, ink);
  box(x - 49, y - 6, 50, 31, "#686d8d");
  rect(x - 46, y - 3, 44, 23, "#253451");
  rect(x - 44, y - 1, 40, 2, "#496489");
  for (let i = 0; i < 5; i++) {
    const a = x - 43 + (i % 3) * 3,
      w = 6 + ((i * 13 + n * 5) % 16);
    rect(a, y + 3 + i * 3, w, 1, [mint, "#ffc587", "#e5a6ff"][i % 3]);
    rect(a + w + 2, y + 3 + i * 3, 6, 1, "#7eb8ef");
  }
  if (working && t % 2) rect(x - 9, y + 15, 2, 2, cream);
  rect(x - 26, y + 21, 5, 1, working ? mint : cream);
  box(x + 1, y + 24, 31, 8, "#777891", ink, 1);
  for (let i = 0; i < 9; i++) rect(x + 3 + 3 * i, y + 26, 2, 3, cream);
  for (let i = 0; i < 2; i++)
    box(
      x + 3 + i * 19,
      y + 22 + (working ? ((t + i) % 2) * 2 : 1),
      9,
      6,
      palettes[n][2],
      ink,
      1,
    );
  box(x + 44, y + 18, 11, 12, cream);
  rect(x + 46, y + 20, 7, 3, wood);
  rect(x + 55, y + 21, 3, 6, ink);
  rect(x + 48 + (t % 3), y + 13, 2, 3, "#fffbdf");
  rect(x + 50 - (t % 3), y + 9, 2, 3, "#fffbdf");
  if (n % 2) plant(x - 63, y + 12, 1);
  else {
    box(x - 61, y + 20, 10, 9, "#ef8d73", ink, 1);
    rect(x - 59, y + 14, 2, 8, ink);
    rect(x - 55, y + 15, 2, 7, "#68739e");
  }
  if (working) {
    box(x + 34, y - 14, 25, 14, cream);
    rect(x + 36, y - 2, 5, 5, ink);
    rect(x + 38, y - 3, 3, 4, cream);
    for (let i = 0; i < 3; i++)
      rect(x + 39 + i * 6, y - 7 - (t % 3 === i ? 2 : 0), 3, 3, ink);
  }
}
function cat(t) {
  sprite(
    231,
    188,
    [
      " kk   kk    ",
      " kokkkok    ",
      " koooook   k",
      "kokookokk ko",
      "kooowooookok",
      " kwwwwwkkok ",
      "  kkkkkkkk  ",
    ],
    { k: ink, o: "#e88b48", w: cream },
  );
  if (t % 8 < 4) rect(253, 191, 2, 5, ink);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function bot(x, source, t) {
  const color = source === "claude" ? "#ff985e" : "#72b8ff";
  shadow(x + 2, 184, 17);
  const y = 165 + (t % 2);
  box(x + 2, y + 1, 17, 14, color);
  rect(x + 4, y + 4, 13, 7, ink);
  rect(x + 6, y + 5, 2, 4, cream);
  rect(x + 13, y + 5, 2, 4, cream);
  rect(x + 9, y - 2, 3, 4, ink);
  rect(x + 9, y - 3, 3, 3, color);
  for (let i = 0; i < 2; i++) {
    box(x + i * 18, y + 7, 3, 6, color, ink, 1);
    rect(x + 4 + i * 9, y + 14, 4, (t + i) % 2 ? 4 : 2, ink);
  }
}
let current,
  tick = 0,
  workers = [];
export function setWorkers(sources) {
  workers = sources;
}
export function draw(stage) {
  current = stage;
  floor();
  wall();
  plant(229, 65);
  ["dev", "qa", "review", "po"].forEach((role, i) =>
    desk(i % 2 ? 355 : 125, i < 2 ? 96 : 192, i, tick, stage?.includes(role)),
  );
  cat(tick);
  const travel = Math.abs((tick % 96) - 48) * 3;
  for (const source of workers)
    bot(source === "claude" ? 50 + travel : 409 - travel, source, tick);
}
setInterval(() => {
  if (!document.hidden && !reduced.matches) {
    tick++;
    draw(current);
  }
}, 330);
