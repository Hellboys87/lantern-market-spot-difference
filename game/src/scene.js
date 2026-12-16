// Procedural painter for the Lantern Market scene.
//
// drawScene() paints one panel. The left panel is painted with an empty trick
// set; the right panel gets the level's trick ids, and each trick quietly
// changes exactly one thing (a colour, a missing cat, an extra balloon...).
// Everything is deterministic — the star field uses a seeded generator that
// is reset for every panel — so the two pictures are pixel-identical except
// for the intended differences. No image assets, no network.

import { PANEL_W, PANEL_H } from "./levels.js";

/** Tiny seeded random generator so both panels share the same star field. */
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundedRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A four-point sparkle star. */
function sparkle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function paintSky(ctx, palette, tricks) {
  const sky = ctx.createLinearGradient(0, 0, 0, 410);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.55, palette.skyMid);
  sky.addColorStop(1, palette.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  const rand = seededRandom(20261216);
  for (let i = 0; i < 90; i++) {
    const x = rand() * PANEL_W;
    const y = rand() * 230;
    const r = 0.8 + rand() * 1.7;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    circle(ctx, x, y, r, "#fff6d8");
  }
  ctx.globalAlpha = 1;

  // The one big sparkle star that can vanish.
  if (!tricks.has("star")) {
    sparkle(ctx, 178, 56, 17, "#ffe98a");
    circle(ctx, 178, 56, 4, "#fffbe8");
  }
  sparkle(ctx, 66, 92, 9, "#ffe9b8");
  sparkle(ctx, 356, 44, 8, "#ffe9b8");

  // Moon, with a warm halo. The trick recolours and shrinks it.
  const moonChanged = tricks.has("moon");
  const halo = ctx.createRadialGradient(492, 64, 8, 492, 64, 74);
  halo.addColorStop(0, moonChanged ? "rgba(255,140,60,.55)" : "rgba(255,240,190,.5)");
  halo.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(404, 0, 166, 152);
  circle(ctx, 492, 64, moonChanged ? 24 : 31, moonChanged ? "#ff9a4d" : "#ffedb5");
  if (!moonChanged) {
    circle(ctx, 481, 54, 6, "#eed9a0");
    circle(ctx, 503, 76, 4.5, "#eed9a0");
    circle(ctx, 498, 48, 3.5, "#f4e2ac");
  }

  // Layered hills behind the rooftops.
  ctx.fillStyle = palette.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 252);
  ctx.quadraticCurveTo(120, 168, 262, 228);
  ctx.quadraticCurveTo(400, 282, 570, 196);
  ctx.lineTo(570, 420);
  ctx.lineTo(0, 420);
  ctx.fill();
  ctx.fillStyle = palette.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 306);
  ctx.quadraticCurveTo(170, 238, 340, 292);
  ctx.quadraticCurveTo(470, 330, 570, 282);
  ctx.lineTo(570, 420);
  ctx.lineTo(0, 420);
  ctx.fill();
}

function paintWindow(ctx, x, y, lit) {
  roundedRect(ctx, x - 13, y - 16, 26, 32, 4, "#4a2c20");
  roundedRect(ctx, x - 10, y - 13, 20, 26, 3, lit ? "#ffd95e" : "#2c3550");
  if (lit) {
    ctx.fillStyle = "rgba(255,217,94,.35)";
    ctx.fillRect(x - 10, y - 13, 20, 8);
  }
  ctx.strokeStyle = "#4a2c20";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 13);
  ctx.lineTo(x, y + 13);
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.stroke();
}

function paintHouse(ctx, x, y, w, h, wall, roof) {
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(0,0,0,.12)";
  ctx.fillRect(x, y + h - 14, w, 14);
  // Tiled roof with upturned eaves.
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 6);
  ctx.quadraticCurveTo(x + w / 2, y - 44, x + w + 14, y + 6);
  ctx.quadraticCurveTo(x + w / 2, y - 12, x - 14, y + 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const tx = x - 8 + (w + 16) * (i / 6);
    ctx.beginPath();
    ctx.moveTo(tx, y - 16 + Math.abs(i - 3) * 5);
    ctx.lineTo(tx, y + 2);
    ctx.stroke();
  }
}

function paintBuildings(ctx, palette, tricks) {
  paintHouse(ctx, 92, 196, 112, 196, palette.wallA, palette.roof);
  paintHouse(ctx, 218, 176, 118, 216, palette.wallB, palette.roof);
  paintHouse(ctx, 350, 206, 196, 186, palette.wallC, palette.roof);

  // Left house windows.
  paintWindow(ctx, 118, 240, true);
  paintWindow(ctx, 168, 240, true);
  paintWindow(ctx, 118, 300, true);
  paintWindow(ctx, 168, 300, false);
  // Middle house windows; the top-right one is the "window" trick.
  paintWindow(ctx, 248, 222, true);
  paintWindow(ctx, 302, 222, !tricks.has("window"));
  paintWindow(ctx, 248, 282, false);
  paintWindow(ctx, 302, 282, true);
  // Right house windows (the sign hangs over part of this wall).
  paintWindow(ctx, 382, 248, true);
  paintWindow(ctx, 382, 308, true);
  paintWindow(ctx, 522, 248, false);
  paintWindow(ctx, 522, 308, true);

  // Doors with round knobs.
  for (const dx of [140, 272]) {
    roundedRect(ctx, dx - 15, 336, 30, 56, 12, "#5e3620");
    circle(ctx, dx + 8, 366, 3, "#ffd95e");
  }
}

function paintTree(ctx, tricks) {
  // Trunk and branches.
  ctx.strokeStyle = "#4a2c20";
  ctx.lineCap = "round";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(52, 404);
  ctx.quadraticCurveTo(48, 320, 56, 258);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(54, 292);
  ctx.quadraticCurveTo(30, 258, 18, 232);
  ctx.moveTo(55, 278);
  ctx.quadraticCurveTo(84, 248, 96, 224);
  ctx.stroke();
  // Canopy blobs.
  const blobs = [
    [58, 196, 52], [22, 224, 34], [96, 222, 36], [40, 168, 34], [82, 172, 32],
  ];
  for (const [x, y, r] of blobs) circle(ctx, x, y, r, "#2e6b46");
  for (const [x, y, r] of blobs) circle(ctx, x - 6, y - 8, r * 0.72, "#3a8a58");
  // Apples — the trick picks them all.
  if (!tricks.has("apples")) {
    const apples = [[34, 196], [62, 178], [86, 206], [48, 226], [74, 234], [24, 220], [98, 188]];
    for (const [x, y] of apples) {
      circle(ctx, x, y, 6.5, "#e83a3a");
      circle(ctx, x - 2, y - 2, 2, "#ffb3a0");
    }
  }
}

function paintLantern(ctx, x, y, body, glow) {
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 46);
  halo.addColorStop(0, glow);
  halo.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - 46, y - 46, 92, 92);
  ctx.strokeStyle = "#2c1c14";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 30);
  ctx.lineTo(x, y - 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, 17, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(90,30,10,.55)";
  ctx.lineWidth = 1.6;
  for (const off of [-10, -5, 0, 5, 10]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, 17 - Math.abs(off) * 1.15), 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  roundedRect(ctx, x - 8, y - 23, 16, 6, 2, "#8e2f2f");
  roundedRect(ctx, x - 8, y + 17, 16, 6, 2, "#8e2f2f");
  ctx.strokeStyle = "#d94f3d";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 23);
  ctx.lineTo(x, y + 36);
  ctx.stroke();
  circle(ctx, x, y + 39, 3.4, "#ffd95e");
}

function paintLanternString(ctx, tricks) {
  const anchors = [
    [82, 104], [172, 126], [262, 122], [352, 126], [442, 104],
  ];
  ctx.strokeStyle = "rgba(20,12,40,.85)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, 74);
  for (const [x, y] of anchors) ctx.quadraticCurveTo(x - 45, y - 42, x, y - 30);
  ctx.quadraticCurveTo(520, 70, 576, 66);
  ctx.stroke();
  const colours = ["#ff5a4d", "#ffb84d", "#ff5a4d", "#ff8a5c", "#ffd95e"];
  anchors.forEach(([x, y], i) => {
    const isTrick = i === 2 && tricks.has("lantern");
    paintLantern(ctx, x, y, isTrick ? "#1fb6a6" : colours[i],
      isTrick ? "rgba(60,230,210,.5)" : "rgba(255,170,80,.5)");
  });
}

function paintStall(ctx, x, y, w, stripeA, stripeB) {
  // Posts and counter.
  ctx.fillStyle = "#5e3620";
  ctx.fillRect(x + 6, y + 18, 8, 96);
  ctx.fillRect(x + w - 14, y + 18, 8, 96);
  roundedRect(ctx, x, y + 84, w, 16, 4, "#7a4a28");
  ctx.fillStyle = "#65401f";
  ctx.fillRect(x + 4, y + 100, w - 8, 26);
  // Striped awning with a scalloped edge.
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 8 + ((w + 16) / stripes) * i;
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.beginPath();
    ctx.moveTo(sx, y + 26);
    ctx.lineTo(sx + (w + 16) / stripes, y + 26);
    ctx.lineTo(sx + (w + 16) / stripes - 6, y - 14);
    ctx.lineTo(sx + 6, y - 14);
    ctx.closePath();
    ctx.fill();
    circle(ctx, sx + (w + 16) / stripes / 2, y + 27, (w + 16) / stripes / 2, i % 2 === 0 ? stripeA : stripeB);
  }
  ctx.fillStyle = "rgba(0,0,0,.16)";
  ctx.fillRect(x - 8, y + 24, w + 16, 5);
}

function paintMarketGoods(ctx, tricks) {
  // Left stall: fruit piles and hanging garlands.
  const fruitPiles = [
    [158, "#ff8a3d"], [196, "#e83a3a"], [234, "#ffd95e"], [272, "#7ed957"],
  ];
  for (const [x, colour] of fruitPiles) {
    for (const [dx, dy] of [[-13, 0], [0, 0], [13, 0], [-7, -11], [7, -11], [0, -21]]) {
      circle(ctx, x + dx, 372 + dy, 8.5, colour);
      circle(ctx, x + dx - 2.5, 369 + dy, 2.6, "rgba(255,255,255,.55)");
    }
  }
  // Right stall: jars on the counter; the middle jar is the trick.
  const jarColours = ["#3d8fd9", tricks.has("jars") ? "#b04dd9" : "#e86a4e", "#ffd95e"];
  jarColours.forEach((colour, i) => {
    const x = 362 + i * 30;
    roundedRect(ctx, x - 11, 338, 22, 34, 7, colour);
    roundedRect(ctx, x - 7, 330, 14, 9, 3, "#5e3620");
    ctx.fillStyle = "rgba(255,255,255,.4)";
    ctx.fillRect(x - 7, 344, 5, 22);
  });
  // Bread loaves beside the jars.
  for (const x of [466, 498, 530]) {
    ctx.beginPath();
    ctx.ellipse(x, 362, 15, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#e8a85c";
    ctx.fill();
    ctx.strokeStyle = "#b97a34";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 7, 357);
    ctx.lineTo(x - 2, 363);
    ctx.moveTo(x + 2, 357);
    ctx.lineTo(x + 7, 363);
    ctx.stroke();
  }
  // Crates on the ground between the stalls (the cat sits on these).
  for (const [x, y] of [[292, 398], [292, 372], [330, 398]]) {
    roundedRect(ctx, x, y, 36, 26, 3, "#9a6a38");
    ctx.strokeStyle = "#6e4a22";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, 32, 22);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 36, y + 26);
    ctx.moveTo(x + 36, y);
    ctx.lineTo(x, y + 26);
    ctx.stroke();
  }
}

function paintSign(ctx, tricks) {
  // Hanging shop sign; the painted emblem is the trick.
  ctx.strokeStyle = "#2c1c14";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(446, 232);
  ctx.lineTo(446, 242);
  ctx.moveTo(494, 232);
  ctx.lineTo(494, 242);
  ctx.stroke();
  roundedRect(ctx, 432, 240, 76, 48, 9, "#fff3d6");
  ctx.strokeStyle = "#8e2f4f";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(432, 240, 76, 48, 9);
  ctx.stroke();
  if (tricks.has("sign")) {
    // A crescent moon instead of a star.
    circle(ctx, 470, 264, 14, "#3a5a9e");
    circle(ctx, 478, 258, 12, "#fff3d6");
  } else {
    sparkle(ctx, 470, 264, 16, "#e8862e");
    circle(ctx, 470, 264, 4.5, "#b95c14");
  }
}

function paintCat(ctx) {
  // A small cat sitting on the crates, tail curled round.
  ctx.fillStyle = "#33334d";
  ctx.beginPath();
  ctx.ellipse(318, 392, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 318, 372, 12, "#33334d");
  triangle(ctx, 308, 366, 310, 354, 317, 362, "#33334d");
  triangle(ctx, 329, 366, 327, 354, 320, 362, "#33334d");
  triangle(ctx, 310.5, 363, 311.5, 357, 315, 361, "#ff9ab0");
  triangle(ctx, 326.5, 363, 325.5, 357, 322, 361, "#ff9ab0");
  circle(ctx, 313.5, 371, 2.2, "#ffd95e");
  circle(ctx, 322.5, 371, 2.2, "#ffd95e");
  ctx.strokeStyle = "#33334d";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(333, 398);
  ctx.quadraticCurveTo(348, 394, 346, 380);
  ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath();
  ctx.ellipse(318, 396, 8, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintBalloon(ctx) {
  // Only ever painted on the right panel, as an added object.
  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(534, 182);
  ctx.quadraticCurveTo(524, 206, 534, 228);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(534, 156, 21, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ff4d7e";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(526, 144, 7, 11, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.fill();
  triangle(ctx, 529, 181, 539, 181, 534, 188, "#d9365f");
}

function paintRiver(ctx, palette, tricks, nowMs) {
  const river = ctx.createLinearGradient(0, 406, 0, PANEL_H);
  river.addColorStop(0, palette.riverLight);
  river.addColorStop(0.25, palette.river);
  river.addColorStop(1, "#12264d");
  ctx.fillStyle = river;
  ctx.fillRect(0, 406, PANEL_W, PANEL_H - 406);
  // Stone embankment.
  ctx.fillStyle = "#6e5a6e";
  ctx.fillRect(0, 398, PANEL_W, 10);
  ctx.fillStyle = "rgba(255,255,255,.18)";
  for (let x = 6; x < PANEL_W; x += 38) ctx.fillRect(x, 401, 26, 3);
  // Lantern reflections shimmering on the water.
  const rand = seededRandom(777);
  for (let i = 0; i < 46; i++) {
    const x = rand() * PANEL_W;
    const y = 414 + rand() * 48;
    const w = 12 + rand() * 30;
    ctx.globalAlpha = 0.14 + rand() * 0.3;
    ctx.fillStyle = rand() > 0.5 ? "#ffb84d" : "#cfe6ff";
    const shimmer = Math.sin(nowMs / 700 + i) * 2;
    roundedRect(ctx, x + shimmer, y, w, 3, 1.5, ctx.fillStyle);
  }
  ctx.globalAlpha = 1;

  // The duck, paddling left of the boat.
  if (!tricks.has("duck")) {
    ctx.beginPath();
    ctx.ellipse(128, 442, 19, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f3e8";
    ctx.fill();
    circle(ctx, 144, 432, 9, "#f7f3e8");
    triangle(ctx, 151, 430, 163, 434, 151, 437, "#ff9a3d");
    circle(ctx, 146, 430, 1.9, "#22223a");
    ctx.beginPath();
    ctx.ellipse(122, 440, 10, 6, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = "#ddd6c4";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(124, 452, 26, 5, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Little sailing boat; the sail colour is the trick.
  ctx.strokeStyle = "#4a2c20";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(452, 352);
  ctx.lineTo(452, 424);
  ctx.stroke();
  triangle(ctx, 456, 356, 456, 416, 500, 416, tricks.has("sail") ? "#ff7eb0" : "#fff3d6");
  triangle(ctx, 448, 366, 448, 416, 416, 416, tricks.has("sail") ? "#ffd95e" : "#ffb84d");
  triangle(ctx, 452, 352, 452, 338, 472, 345, "#e83a3a");
  ctx.fillStyle = "#8e4a2f";
  ctx.beginPath();
  ctx.moveTo(404, 422);
  ctx.lineTo(508, 422);
  ctx.lineTo(488, 446);
  ctx.lineTo(424, 446);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b96a42";
  ctx.fillRect(404, 422, 104, 7);
  circle(ctx, 440, 436, 5, "#ffd95e");
  circle(ctx, 462, 436, 5, "#ffd95e");
  circle(ctx, 484, 436, 5, "#ffd95e");
}

/**
 * Paint one panel of the market at (originX, originY) on the board canvas.
 * `tricks` is the set of difference ids to apply (empty for the original).
 */
export function drawScene(ctx, originX, originY, palette, tricks, nowMs) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(originX, originY, PANEL_W, PANEL_H, 14);
  ctx.clip();
  ctx.translate(originX, originY);

  paintSky(ctx, palette, tricks);
  paintBuildings(ctx, palette, tricks);
  paintTree(ctx, tricks);
  if (tricks.has("balloon")) paintBalloon(ctx);
  paintLanternString(ctx, tricks);
  paintSign(ctx, tricks);
  paintStall(ctx, 128, 288, 196, tricks.has("awning") ? "#1fb6a6" : "#e83a5c", "#fff3d6");
  paintStall(ctx, 352, 288, 196, "#3d8fd9", "#fff3d6");
  paintMarketGoods(ctx, tricks);
  if (!tricks.has("cat")) paintCat(ctx);
  paintRiver(ctx, palette, tricks, nowMs);

  // Soft vignette so the panel edges feel finished.
  const vignette = ctx.createRadialGradient(285, 225, 240, 285, 235, 430);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(8,4,28,.34)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  ctx.restore();
  ctx.strokeStyle = "rgba(255,233,184,.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(originX, originY, PANEL_W, PANEL_H, 14);
  ctx.stroke();
}
