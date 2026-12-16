// Board rendering: panel labels, found markers, hint pulse and miss marks.
// The scene itself lives in scene.js; this module draws everything that sits
// on top of the two pictures.

import { PANEL_W, PANEL_H } from "./levels.js";
import { drawScene } from "./scene.js";

/** Where the two panels sit on the 1180x520 board canvas. */
export const PANELS = [
  { x: 12, y: 34, label: "ORIGINAL" },
  { x: 598, y: 34, label: "SPOT THE DIFFERENCES" },
];

function drawPanelLabel(ctx, panel) {
  ctx.font = "800 17px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  // Pill backdrop so the label stays readable over the busy scene edge.
  const textW = ctx.measureText(panel.label).width;
  const pillW = textW + 34;
  const pillX = panel.x + PANEL_W / 2 - pillW / 2;
  ctx.beginPath();
  ctx.roundRect(pillX, 3, pillW, 26, 13);
  ctx.fillStyle = "rgba(24, 14, 58, .82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 214, 140, .65)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText(panel.label, panel.x + PANEL_W / 2, 22);
}

/** A found marker: a bold ring with a tick, gently pulsing on both panels. */
function drawFoundMarker(ctx, diff, panel, nowMs) {
  const pulse = 1 + Math.sin(nowMs / 320 + diff.x) * 0.045;
  const r = (diff.r + 7) * pulse;
  const cx = panel.x + diff.x;
  const cy = panel.y + diff.y;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(20,60,30,.85)";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#3dff7a";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // Tick badge at the top-right of the ring.
  const bx = cx + r * 0.72;
  const by = cy - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#1faa4d";
  ctx.fill();
  ctx.strokeStyle = "#eaffef";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(bx - 6, by);
  ctx.lineTo(bx - 1.5, by + 5);
  ctx.lineTo(bx + 6.5, by - 5.5);
  ctx.stroke();
}

/** An expanding ripple for the first moments after a find. */
function drawFindRipple(ctx, diff, panel, nowMs) {
  const age = nowMs - diff.foundAt;
  if (age < 0 || age > 650) return;
  const t = age / 650;
  ctx.beginPath();
  ctx.arc(panel.x + diff.x, panel.y + diff.y, diff.r + 8 + t * 42, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(120,255,170,${(1 - t) * 0.85})`;
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** The hint: a dashed amber ring that breathes around one unfound difference. */
function drawHintRing(ctx, diff, panel, nowMs) {
  const r = diff.r + 14 + Math.sin(nowMs / 180) * 5;
  ctx.beginPath();
  ctx.arc(panel.x + diff.x, panel.y + diff.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffcf4d";
  ctx.lineWidth = 4.5;
  ctx.setLineDash([11, 8]);
  ctx.lineDashOffset = -nowMs / 28;
  ctx.stroke();
  ctx.setLineDash([]);
}

/** A red cross where the player clicked and found nothing. */
function drawMissMark(ctx, miss, nowMs) {
  const age = nowMs - miss.at;
  if (age > 700) return;
  const alpha = 1 - age / 700;
  ctx.strokeStyle = `rgba(255,77,77,${alpha})`;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  const s = 13;
  ctx.beginPath();
  ctx.moveTo(miss.x - s, miss.y - s);
  ctx.lineTo(miss.x + s, miss.y + s);
  ctx.moveTo(miss.x + s, miss.y - s);
  ctx.lineTo(miss.x - s, miss.y + s);
  ctx.stroke();
}

/**
 * Draw the whole board for the current game state.
 * state: { level, differences, hintId, hintUntil, misses }
 */
export function drawBoard(ctx, state, nowMs) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const trickSet = new Set(state.level.tricks);
  const emptySet = new Set();

  PANELS.forEach((panel, index) => {
    drawPanelLabel(ctx, panel);
    drawScene(ctx, panel.x, panel.y, state.level.palette,
      index === 0 ? emptySet : trickSet, nowMs);
  });

  for (const panel of PANELS) {
    for (const diff of state.differences) {
      if (diff.found) {
        drawFoundMarker(ctx, diff, panel, nowMs);
        drawFindRipple(ctx, diff, panel, nowMs);
      } else if (state.hintId === diff.id && nowMs < state.hintUntil) {
        drawHintRing(ctx, diff, panel, nowMs);
      }
    }
  }
  for (const miss of state.misses) drawMissMark(ctx, miss, nowMs);

  // Centre divider badge between the pictures.
  ctx.beginPath();
  ctx.arc(590, 269, 21, 0, Math.PI * 2);
  ctx.fillStyle = "#ffcf4d";
  ctx.fill();
  ctx.strokeStyle = "#8a5a00";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#3d1e00";
  ctx.font = "900 19px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("vs", 590, 270);
  ctx.textBaseline = "alphabetic";
}

export { PANEL_W, PANEL_H };
