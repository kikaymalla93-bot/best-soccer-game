// Player brains for Kampung Cup Soccer. The human steers one blue
// outfielder; everybody else, blue team-mates included, follows simple
// football sense: hold a shape that slides with the ball, press the
// carrier, make runs, pass, shoot and guard the goal.
import { PITCH, TEAMS, clamp, dist } from "./config.js";
import { formationSpot, goalMouth } from "./state.js";
import { kickBall, keepOnPitch } from "./physics.js";

const WALK = 196;
const CHASE = 222;

function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    player.vx *= 0.6;
    player.vy *= 0.6;
  } else {
    const want = Math.min(speed, d * 4);
    player.vx = (dx / d) * want;
    player.vy = (dy / d) * want;
    player.face = Math.atan2(dy, dx);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.runPhase += Math.hypot(player.vx, player.vy) * dt * 0.055;
  keepOnPitch(player);
}

function attackGoal(team) {
  return goalMouth(1 - team);
}

function nearestOpponent(match, player) {
  let best = null;
  let bestDist = Infinity;
  for (const other of match.players) {
    if (other.team === player.team) continue;
    const d = dist(player, other);
    if (d < bestDist) {
      bestDist = d;
      best = other;
    }
  }
  return { player: best, distance: bestDist };
}

// Where a player without the ball wants to stand: his formation spot
// slid toward the ball, pushed up when his team attacks.
function shapeSpot(match, player) {
  const home = formationSpot(player.team, player.slot);
  const ball = match.ball;
  const ownerTeam = ball.owner ? ball.owner.team : -1;
  const push = ownerTeam === player.team ? 0.16 : ownerTeam === -1 ? 0.05 : -0.1;
  const dir = TEAMS[player.team].attacksRight ? 1 : -1;
  return {
    x: clamp(home.x + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.32 + dir * push * PITCH.w,
      PITCH.x + 26, PITCH.x + PITCH.w - 26),
    y: clamp(home.y + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.3,
      PITCH.y + 26, PITCH.y + PITCH.h - 26),
  };
}

function goalkeeper(match, player, dt) {
  const mouth = goalMouth(player.team);
  const ball = match.ball;
  const inward = player.team === 0 ? 34 : -34;
  // Track the ball across the mouth, step out when it comes close.
  const danger = Math.abs(ball.x - mouth.x) < 300;
  const tx = mouth.x + inward * (danger ? 1.7 : 1);
  const ty = clamp(ball.y, mouth.y - 62, mouth.y + 62);
  steer(player, tx, ty, danger ? 300 : 210, dt);
  if (ball.owner === player && player.kickCooldown <= 0) {
    // Punt it upfield toward the striker.
    const striker = match.players.find((p) => p.team === player.team && p.role === "FW");
    const angle = Math.atan2(striker.y - player.y, striker.x - player.x);
    kickBall(match, player, angle, 640);
    return "punt";
  }
  return null;
}

function carrierDecision(match, player, dt, events) {
  const goal = attackGoal(player.team);
  const toGoal = dist(player, goal);
  const press = nearestOpponent(match, player);
  player.decide = (player.decide ?? 0) - dt;

  // Shoot when the goal is in range and the angle is kind.
  if (toGoal < 330 && player.kickCooldown <= 0) {
    const aimY = goal.y + (Math.random() * 70 - 35);
    const angle = Math.atan2(aimY - player.y, goal.x - player.x);
    kickBall(match, player, angle, 700);
    match.shots[player.team] += 1;
    events.push({ type: "shot", player });
    return;
  }
  // Pass when pressed, choosing the most open team-mate ahead.
  if (press.distance < 64 && player.decide <= 0 && player.kickCooldown <= 0) {
    const mates = match.players.filter(
      (p) => p.team === player.team && p !== player && p.role !== "GK",
    );
    mates.sort((a, b) => {
      const aheadA = TEAMS[player.team].attacksRight ? a.x - player.x : player.x - a.x;
      const aheadB = TEAMS[player.team].attacksRight ? b.x - player.x : player.x - b.x;
      return (aheadB + nearestOpponent(match, b).distance)
        - (aheadA + nearestOpponent(match, a).distance);
    });
    const target = mates[0];
    const lead = 0.35;
    const angle = Math.atan2(
      target.y + target.vy * lead - player.y,
      target.x + target.vx * lead - player.x,
    );
    kickBall(match, player, angle, clamp(dist(player, target) * 2.6, 260, 560));
    events.push({ type: "pass", player });
    return;
  }
  // Otherwise dribble at goal, veering away from the nearest presser.
  let tx = goal.x;
  let ty = goal.y + Math.sin(player.runPhase * 0.35) * 90;
  if (press.distance < 110) {
    ty += player.y < press.player.y ? -120 : 120;
    tx = player.x + (TEAMS[player.team].attacksRight ? 190 : -190);
  }
  steer(player, tx, ty, WALK + 14, dt);
}

export function updatePlayers(match, dt, human, events) {
  const ball = match.ball;
  // The closest two opponents of the carrier press him; the rest hold shape.
  const pressers = new Set();
  if (ball.owner) {
    const foes = match.players
      .filter((p) => p.team !== ball.owner.team && p.role !== "GK")
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    pressers.add(foes[0]);
    if (foes[1] && dist(foes[1], ball) < 260) pressers.add(foes[1]);
  } else {
    // Loose ball: one chaser per team, the human excluded.
    for (const team of [0, 1]) {
      const chasers = match.players
        .filter((p) => p.team === team && p.role !== "GK" && p !== human.player)
        .sort((a, b) => dist(a, ball) - dist(b, ball));
      if (chasers[0]) pressers.add(chasers[0]);
    }
  }

  for (const player of match.players) {
    player.kickCooldown = Math.max(0, player.kickCooldown - dt);
    if (player === human.player) {
      moveHuman(match, player, dt, human);
      continue;
    }
    if (player.role === "GK") {
      goalkeeper(match, player, dt);
      continue;
    }
    if (ball.owner === player) {
      carrierDecision(match, player, dt, events);
      continue;
    }
    if (pressers.has(player)) {
      // Run at where the ball is heading, not where it is.
      steer(player, ball.x + ball.vx * 0.18, ball.y + ball.vy * 0.18, CHASE, dt);
      tryTackle(match, player, events);
      continue;
    }
    const spot = shapeSpot(match, player);
    steer(player, spot.x, spot.y, WALK, dt);
  }
  separatePlayers(match);
}

// A presser who gets a boot in wins the ball, but not every time, and
// never twice in a blink: the carrier keeps a fair chance to escape.
function tryTackle(match, player, events) {
  const owner = match.ball.owner;
  if (!owner || owner.team === player.team) return;
  if (dist(player, owner) > 26 || player.kickCooldown > 0) return;
  player.kickCooldown = 0.8;
  if (Math.random() < 0.55) {
    match.ball.owner = player;
    match.ball.lastTouch = player;
    player.face = Math.atan2(owner.y - player.y, owner.x - player.x);
    events.push({ type: "tackle", player });
  } else {
    events.push({ type: "tackle-miss", player });
  }
}

function moveHuman(match, player, dt, human) {
  const speed = human.sprint ? 292 : 228;
  const carrying = match.ball.owner === player;
  const top = carrying ? speed * 0.92 : speed;
  if (human.moveX !== 0 || human.moveY !== 0) {
    const len = Math.hypot(human.moveX, human.moveY);
    player.vx = (human.moveX / len) * top;
    player.vy = (human.moveY / len) * top;
    player.face = Math.atan2(human.moveY, human.moveX);
  } else {
    player.vx *= 0.55;
    player.vy *= 0.55;
    if (human.aim) {
      player.face = Math.atan2(human.aim.y - player.y, human.aim.x - player.x);
    }
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.runPhase += Math.hypot(player.vx, player.vy) * dt * 0.055;
  keepOnPitch(player);
}

// Soft body checks so players never stack into one blob.
function separatePlayers(match) {
  const players = match.players;
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 24) {
        const push = ((24 - d) / d) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
  }
}
