// Lantern Market — entry hand-in program.
//
// The playable game is the static site in game/ (open game/index.html in a
// desktop browser; it needs no network and no libraries). This program copies
// game/ and screenshots/ into the output directory and writes dossier.json
// with the vendored make.fun library, which is the summary the judge reads.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });

const shotsSource = join(repoRoot, "screenshots");
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(outputDir, "screenshots"), { recursive: true });
}

// Caps from the competition gate: dossier text budget, at most four
// screenshots of 256 KiB each, and the game tree limits.
const gateCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`Lantern Market: game, screenshots and dossier.json written to ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Lantern Market: dossier refused — ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
