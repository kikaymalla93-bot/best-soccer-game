// Kampung Cup Soccer - hand-in program for the make.fun soccer bounty.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json beside them with the kit library.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps this competition's gate holds the dossier to.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

// Build the dossier from the output tree itself, exactly as the gate
// rebuilds it, so the two match byte for byte.
const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(
  `Kampung Cup Soccer handed in to ${outputDir}: game/, screenshots/ ` +
    `and a ${dossier.length}-byte dossier.json.`,
);
