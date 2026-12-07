// Match state for Kampung Cup Soccer: who is where, the score, the
// clock and which phase the match is in (menu, play, goal, full time).
import { FORMATION, MATCH_SECONDS, PITCH, TEAMS, pitchPoint } from "./config.js";

export function makePlayer(teamIndex, slot) {
  const team = TEAMS[teamIndex];
  const home = formationSpot(teamIndex, slot);
  return {
    team: teamIndex,
    slot,
    role: FORMATION[slot].role,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    face: team.attacksRight ? 0 : Math.PI,
    runPhase: slot * 1.7 + teamIndex * 0.9,
    kickCooldown: 0,
    skin: team.skin[slot % team.skin.length],
    number: [1, 4, 5, 7, 8, 10, 9][slot],
  };
}

export function formationSpot(teamIndex, slot) {
  const spot = FORMATION[slot];
  const fx = TEAMS[teamIndex].attacksRight ? spot.x : 1 - spot.x;
  return pitchPoint(fx, spot.y);
}

export function createMatch() {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let slot = 0; slot < FORMATION.length; slot += 1) {
      players.push(makePlayer(team, slot));
    }
  }
  const match = {
    phase: "menu", // menu | play | goal | fulltime
    paused: false,
    players,
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null, lastTouch: null },
    score: [0, 0],
    clock: 0, // real seconds played
    banner: "",
    bannerTimer: 0,
    controlled: null, // the home player the human steers
    scorer: "",
    shots: [0, 0],
  };
  resetKickoff(match, 0);
  return match;
}

// Everyone back to formation, ball on the centre spot. The team that
// just conceded (or the home team at the start) takes the kickoff.
export function resetKickoff(match, kickoffTeam) {
  for (const player of match.players) {
    const home = formationSpot(player.team, player.slot);
    player.x = home.x;
    player.y = home.y;
    player.vx = 0;
    player.vy = 0;
    player.kickCooldown = 0;
  }
  const centre = pitchPoint(0.5, 0.5);
  match.ball.x = centre.x;
  match.ball.y = centre.y;
  match.ball.vx = 0;
  match.ball.vy = 0;
  const striker = match.players.find(
    (p) => p.team === kickoffTeam && p.role === "FW",
  );
  striker.x = centre.x + (TEAMS[kickoffTeam].attacksRight ? -24 : 24);
  striker.y = centre.y;
  match.ball.owner = striker;
  match.ball.lastTouch = striker;
  match.controlled = nearestHomeOutfielder(match);
}

// The human steers the home outfielder nearest the ball; the goalkeeper
// always minds his own goal.
export function nearestHomeOutfielder(match) {
  let best = null;
  let bestDist = Infinity;
  for (const player of match.players) {
    if (player.team !== 0 || player.role === "GK") continue;
    const d = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

export function matchMinute(match) {
  return Math.min(90, Math.floor((match.clock / MATCH_SECONDS) * 90));
}

export function clockText(match) {
  const total = Math.min(90 * 60, Math.floor((match.clock / MATCH_SECONDS) * 90 * 60));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function goalMouth(teamIndex) {
  // The goal a team defends: home defends the left line.
  const x = teamIndex === 0 ? PITCH.x : PITCH.x + PITCH.w;
  return { x, y: PITCH.y + PITCH.h / 2 };
}
