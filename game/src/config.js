// Kampung Cup Soccer: pitch geometry, team colours and formations.
// The whole game is drawn on one 1280x720 canvas; the pitch inside it
// leaves room at the top for the scoreboard and at the bottom for help.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Pitch rectangle in canvas pixels. Goals sit on the left and right lines.
export const PITCH = { x: 70, y: 92, w: 1140, h: 540 };
export const GOAL_HALF = 58; // half the goal mouth height
export const GOAL_DEPTH = 26;

// A match lasts two real minutes and the clock shows 90 match minutes.
export const MATCH_SECONDS = 120;
export const PLAYER_R = 13;
export const BALL_R = 8;

export const TEAMS = [
  {
    id: "home",
    name: "Kampung Biru",
    short: "BIR",
    shirt: "#1d6fe0",
    shirtDark: "#124a96",
    shorts: "#f4f6f8",
    skin: ["#8d5524", "#c68642", "#e0ac69", "#f1c27d"],
    attacksRight: true,
  },
  {
    id: "away",
    name: "Kampung Merah",
    short: "MER",
    shirt: "#d92b2b",
    shirtDark: "#8f1616",
    shorts: "#20242c",
    skin: ["#f1c27d", "#e0ac69", "#c68642", "#8d5524"],
    attacksRight: false,
  },
];

// Seven-a-side formations as fractions of the pitch, written for a team
// attacking right; the away team mirrors x. Role order: goalkeeper,
// two defenders, three midfielders, one striker.
export const FORMATION = [
  { role: "GK", x: 0.035, y: 0.5 },
  { role: "DF", x: 0.18, y: 0.28 },
  { role: "DF", x: 0.18, y: 0.72 },
  { role: "MF", x: 0.36, y: 0.18 },
  { role: "MF", x: 0.34, y: 0.5 },
  { role: "MF", x: 0.36, y: 0.82 },
  { role: "FW", x: 0.47, y: 0.5 },
];

export function pitchPoint(fx, fy) {
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + fy * PITCH.h };
}

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}
