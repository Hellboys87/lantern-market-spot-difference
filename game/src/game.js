// Lantern Market — a spot-the-difference game.
//
// Two nearly identical market scenes sit side by side. Click a difference in
// either picture to ring it on both. Wrong clicks cost five seconds. Three
// levels (Dusk Fair, Festival Night, Dawn Market) each hide a different set
// of tricks. H spends a hint, P pauses, R restarts the level.
//
// Screenshot poses: ?shot=1 shows level 1 mid-game, ?shot=2 level 2,
// ?shot=3 the victory screen, ?shot=4 the title screen. These exist so the
// game's documentation screenshots show real gameplay states.

import { LEVELS, buildDifferences } from "./levels.js";
import { PANELS, drawBoard } from "./render.js";
import {
  playFoundChime, playWrongThud, playLevelFanfare, playHintSparkle,
} from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const els = {
  levelName: document.getElementById("level-name"),
  found: document.getElementById("found-count"),
  remaining: document.getElementById("remaining-count"),
  timer: document.getElementById("timer"),
  score: document.getElementById("score"),
  message: document.getElementById("message"),
  hintButton: document.getElementById("hint-button"),
  hintCount: document.getElementById("hint-count"),
  pauseButton: document.getElementById("pause-button"),
  restartButton: document.getElementById("restart-button"),
  overlay: document.getElementById("overlay"),
  overlayEmoji: document.getElementById("overlay-emoji"),
  overlayTitle: document.getElementById("overlay-title"),
  overlayText: document.getElementById("overlay-text"),
  overlayButton: document.getElementById("overlay-button"),
};

const WRONG_CLICK_PENALTY_SECONDS = 5;
const POINTS_PER_FIND = 150;
const POINTS_PER_SECOND_LEFT = 4;

const state = {
  mode: "title", // title | playing | paused | levelComplete | victory | timeUp
  levelIndex: 0,
  level: LEVELS[0],
  differences: buildDifferences(LEVELS[0]),
  score: 0,
  hintsLeft: LEVELS[0].hints,
  secondsLeft: LEVELS[0].seconds,
  hintId: null,
  hintUntil: 0,
  misses: [],
  mistakes: 0,
  lastTickMs: performance.now(),
};

function foundCount() {
  return state.differences.filter((d) => d.found).length;
}

function remainingCount() {
  return state.differences.length - foundCount();
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function refreshHud() {
  els.levelName.textContent = `Level ${state.levelIndex + 1} · ${state.level.name}`;
  els.found.textContent = `${foundCount()} / ${state.differences.length}`;
  els.remaining.textContent = String(remainingCount());
  els.timer.textContent = formatTime(state.secondsLeft);
  els.timer.style.color = state.secondsLeft <= 20 && state.mode === "playing" ? "#ff7a6b" : "";
  els.score.textContent = state.score.toLocaleString("en-US");
  els.hintCount.textContent = `(${state.hintsLeft})`;
  els.hintButton.disabled = state.mode !== "playing" || state.hintsLeft <= 0;
  els.pauseButton.textContent = state.mode === "paused" ? "▶ Resume" : "⏸ Pause";
}

function setMessage(text) {
  els.message.textContent = text;
}

function showOverlay(emoji, title, text, buttonLabel) {
  els.overlayEmoji.textContent = emoji;
  els.overlayTitle.textContent = title;
  els.overlayText.innerHTML = text;
  els.overlayButton.textContent = buttonLabel;
  els.overlay.hidden = false;
}

function hideOverlay() {
  els.overlay.hidden = true;
}

function startLevel(index, keepScore) {
  state.levelIndex = index;
  state.level = LEVELS[index];
  state.differences = buildDifferences(state.level);
  state.secondsLeft = state.level.seconds;
  state.hintsLeft = state.level.hints;
  state.hintId = null;
  state.misses = [];
  state.mistakes = 0;
  if (!keepScore) state.score = 0;
  state.mode = "playing";
  hideOverlay();
  setMessage(
    `Level ${index + 1}: ${state.level.name}. Find all ${state.differences.length} differences — click either picture.`,
  );
  refreshHud();
}

function showTitle() {
  state.mode = "title";
  state.levelIndex = 0;
  state.level = LEVELS[0];
  state.differences = buildDifferences(state.level);
  state.secondsLeft = state.level.seconds;
  state.hintsLeft = state.level.hints;
  state.score = 0;
  showOverlay(
    "🏮",
    "Lantern Market",
    "Two pictures of the night market — but the right one is hiding " +
      "<strong>7 differences</strong>. Click each one in either picture before " +
      "the lanterns burn down. Wrong clicks cost 5 seconds!",
    "▶ Start Level 1",
  );
  setMessage("Compare the two pictures and click every difference — in either panel.");
  refreshHud();
}

function completeLevel() {
  const timeBonus = Math.ceil(state.secondsLeft) * POINTS_PER_SECOND_LEFT;
  state.score += timeBonus;
  playLevelFanfare();
  const isLast = state.levelIndex >= LEVELS.length - 1;
  if (isLast) {
    state.mode = "victory";
    showOverlay(
      "🏆",
      "Market Master!",
      `You found every difference in all ${LEVELS.length} levels.<br>` +
        `Final score: <strong>${state.score.toLocaleString("en-US")}</strong> ` +
        `(time bonus +${timeBonus}). The lanterns are lit — well spotted!`,
      "↻ Play Again",
    );
    setMessage("Victory! Every difference found across all three levels.");
  } else {
    state.mode = "levelComplete";
    showOverlay(
      "🎉",
      `${state.level.name} Complete!`,
      `All ${state.differences.length} differences found with ${formatTime(state.secondsLeft)} to spare.<br>` +
        `Time bonus <strong>+${timeBonus}</strong> · Score <strong>${state.score.toLocaleString("en-US")}</strong>`,
      `▶ Level ${state.levelIndex + 2}: ${LEVELS[state.levelIndex + 1].name}`,
    );
    setMessage("Level complete — ready for the next scene?");
  }
  refreshHud();
}

function timeUp() {
  state.mode = "timeUp";
  showOverlay(
    "🌙",
    "The Lanterns Went Out",
    `Time's up — ${remainingCount()} difference${remainingCount() === 1 ? "" : "s"} still hiding ` +
      `in ${state.level.name}. Score so far: <strong>${state.score.toLocaleString("en-US")}</strong>.`,
    "↻ Try This Level Again",
  );
  setMessage("Time up. Restart the level and hunt again.");
  refreshHud();
}

function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused";
    showOverlay("⏸", "Paused", "The market holds its breath…", "▶ Resume");
  } else if (state.mode === "paused") {
    state.mode = "playing";
    hideOverlay();
  }
  refreshHud();
}

function spendHint() {
  if (state.mode !== "playing" || state.hintsLeft <= 0) return;
  const unfound = state.differences.filter((d) => !d.found);
  if (unfound.length === 0) return;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 40);
  state.hintId = pick.id;
  state.hintUntil = performance.now() + 1800;
  playHintSparkle();
  setMessage("Hint: look inside the dashed ring — something there is different.");
  refreshHud();
}

/** Convert a click event into board coordinates, then into panel space. */
function clickToPanelPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const boardX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const boardY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  for (const panel of PANELS) {
    const x = boardX - panel.x;
    const y = boardY - panel.y;
    if (x >= 0 && x <= 570 && y >= 0 && y <= 470) return { x, y, boardX, boardY };
  }
  return null;
}

function handleBoardClick(event) {
  if (state.mode !== "playing") return;
  const point = clickToPanelPoint(event);
  if (!point) return;

  const hit = state.differences.find(
    (d) => !d.found && Math.hypot(d.x - point.x, d.y - point.y) <= d.r + 12,
  );
  if (hit) {
    hit.found = true;
    hit.foundAt = performance.now();
    if (state.hintId === hit.id) state.hintId = null;
    state.score += POINTS_PER_FIND;
    playFoundChime();
    if (remainingCount() === 0) {
      refreshHud();
      completeLevel();
    } else {
      setMessage(
        `Found it — ${hit.label}! ${remainingCount()} remaining.`,
      );
      refreshHud();
    }
    return;
  }

  // A click on an already-found difference is forgiven; anything else costs time.
  const alreadyFound = state.differences.some(
    (d) => d.found && Math.hypot(d.x - point.x, d.y - point.y) <= d.r + 12,
  );
  if (alreadyFound) {
    setMessage("Already ringed — that one is in the bag.");
    return;
  }
  state.mistakes += 1;
  state.secondsLeft -= WRONG_CLICK_PENALTY_SECONDS;
  state.score = Math.max(0, state.score - 25);
  state.misses.push({ x: point.boardX, y: point.boardY, at: performance.now() });
  playWrongThud();
  canvas.classList.remove("shaking");
  void canvas.offsetWidth; // restart the shake animation
  canvas.classList.add("shaking");
  setMessage(`Not there — minus ${WRONG_CLICK_PENALTY_SECONDS} seconds. ${remainingCount()} remaining.`);
  refreshHud();
  if (state.secondsLeft <= 0) timeUp();
}

function handleOverlayButton() {
  if (state.mode === "title") startLevel(0, false);
  else if (state.mode === "paused") togglePause();
  else if (state.mode === "levelComplete") startLevel(state.levelIndex + 1, true);
  else if (state.mode === "victory") startLevel(0, false);
  else if (state.mode === "timeUp") startLevel(state.levelIndex, true);
}

function handleKey(event) {
  const key = event.key.toLowerCase();
  if (key === "h") spendHint();
  else if (key === "p" || key === "escape") togglePause();
  else if (key === "r" && state.mode !== "title") startLevel(state.levelIndex, true);
  else if ((key === "enter" || key === " ") && !els.overlay.hidden) {
    event.preventDefault();
    handleOverlayButton();
  }
}

canvas.addEventListener("click", handleBoardClick);
els.overlayButton.addEventListener("click", handleOverlayButton);
els.hintButton.addEventListener("click", spendHint);
els.pauseButton.addEventListener("click", togglePause);
els.restartButton.addEventListener("click", () => {
  if (state.mode !== "title") startLevel(state.levelIndex, true);
});
window.addEventListener("keydown", handleKey);

/** Pose the game for a documentation screenshot (?shot=1..4). */
function applyScreenshotPose(shot) {
  const markFound = (ids) => {
    for (const diff of state.differences) {
      if (ids.includes(diff.id)) {
        diff.found = true;
        diff.foundAt = -10000; // no ripple in a still frame
      }
    }
  };
  if (shot === "1") {
    startLevel(0, false);
    markFound(["moon", "cat", "awning"]);
    state.score = 1250;
    state.secondsLeft = 84;
    state.hintsLeft = 2;
    setMessage("Found it — the cat slipped away! 4 remaining.");
  } else if (shot === "2") {
    startLevel(1, true);
    markFound(["balloon", "sign"]);
    state.score = 2380;
    state.secondsLeft = 112;
    state.hintId = "apples";
    state.hintUntil = Number.POSITIVE_INFINITY;
    setMessage("Hint: look inside the dashed ring — something there is different.");
  } else if (shot === "3") {
    startLevel(2, true);
    markFound(state.differences.map((d) => d.id));
    state.score = 4120;
    state.secondsLeft = 47;
    completeLevel();
  } else if (shot === "4") {
    showTitle();
  }
  refreshHud();
}

function frame(nowMs) {
  const elapsed = (nowMs - state.lastTickMs) / 1000;
  state.lastTickMs = nowMs;
  if (state.mode === "playing") {
    state.secondsLeft -= elapsed;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      refreshHud();
      timeUp();
    } else {
      els.timer.textContent = formatTime(state.secondsLeft);
      els.timer.style.color = state.secondsLeft <= 20 ? "#ff7a6b" : "";
    }
  }
  state.misses = state.misses.filter((m) => nowMs - m.at < 750);
  drawBoard(ctx, state, nowMs);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyScreenshotPose(shot);
else showTitle();
refreshHud();
requestAnimationFrame(frame);
