// Level definitions for Lantern Market.
//
// Every difference is a named "trick" the scene painter knows how to apply to
// the right-hand panel (see scene.js). A level picks a subset of tricks, a
// palette, and a time budget, so the three levels look and play differently
// while sharing one carefully drawn market scene.
//
// Coordinates are in panel space: each picture is PANEL_W x PANEL_H pixels.

export const PANEL_W = 570;
export const PANEL_H = 470;

/** The full catalogue of differences, keyed by trick id. */
export const DIFFERENCES = {
  moon:    { x: 492, y: 64,  r: 38, label: "the moon changed colour" },
  star:    { x: 178, y: 56,  r: 28, label: "a bright star vanished" },
  lantern: { x: 262, y: 122, r: 32, label: "a lantern turned teal" },
  balloon: { x: 534, y: 158, r: 30, label: "a balloon appeared" },
  apples:  { x: 58,  y: 206, r: 38, label: "the apples are gone" },
  window:  { x: 302, y: 222, r: 28, label: "a window went dark" },
  awning:  { x: 212, y: 302, r: 36, label: "the awning stripes changed" },
  sign:    { x: 470, y: 264, r: 32, label: "the shop sign changed" },
  cat:     { x: 318, y: 380, r: 34, label: "the cat slipped away" },
  jars:    { x: 392, y: 356, r: 30, label: "a jar changed colour" },
  sail:    { x: 452, y: 394, r: 36, label: "the sail turned pink" },
  duck:    { x: 128, y: 438, r: 32, label: "the duck swam off" },
};

export const LEVELS = [
  {
    name: "Dusk Fair",
    seconds: 150,
    hints: 3,
    tricks: ["moon", "lantern", "window", "awning", "cat", "sail", "duck"],
    palette: {
      skyTop: "#2b1b63", skyMid: "#6b2d7a", skyLow: "#e86a4e",
      hillFar: "#3d2a6e", hillNear: "#2a1c52",
      roof: "#8e2f4f", wallA: "#f2c184", wallB: "#e8a06a", wallC: "#d97f5f",
      river: "#274b8f", riverLight: "#4f83c4",
    },
  },
  {
    name: "Festival Night",
    seconds: 165,
    hints: 3,
    tricks: ["star", "lantern", "balloon", "apples", "sign", "cat", "jars", "duck"],
    palette: {
      skyTop: "#0a1030", skyMid: "#1d2a6b", skyLow: "#5a3d8f",
      hillFar: "#1c2450", hillNear: "#131a3d",
      roof: "#5f2a6e", wallA: "#c9a0e0", wallB: "#a87fc9", wallC: "#8f6bb8",
      river: "#16305e", riverLight: "#35619e",
    },
  },
  {
    name: "Dawn Market",
    seconds: 180,
    hints: 2,
    tricks: ["moon", "star", "balloon", "apples", "window", "awning", "sign", "jars", "sail"],
    palette: {
      skyTop: "#3a5a9e", skyMid: "#c96a8a", skyLow: "#ffb35c",
      hillFar: "#5a4a7a", hillNear: "#40335e",
      roof: "#a83a3a", wallA: "#ffe3ae", wallB: "#f7c98b", wallC: "#eda86e",
      river: "#2f6b8f", riverLight: "#63a8c4",
    },
  },
];

/** Expand a level's trick ids into full difference records for one run. */
export function buildDifferences(level) {
  return level.tricks.map((id) => ({
    id,
    ...DIFFERENCES[id],
    found: false,
    foundAt: 0,
  }));
}
