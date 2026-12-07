// Ball physics and the laws that matter in Kampung Cup Soccer: goals,
// posts, the fence along each touchline, corners and goal kicks. The
// kampung pitch is fenced, so the ball bounces back off the sides.
import { BALL_R, GOAL_DEPTH, GOAL_HALF, PITCH, TEAMS, clamp } from "./config.js";
import { goalMouth, resetKickoff } from "./state.js";

export function kickBall(match, player, angle, power) {
  match.ball.owner = null;
  match.ball.lastTouch = player;
  match.ball.vx = Math.cos(angle) * power;
  match.ball.vy = Math.sin(angle) * power;
  player.kickCooldown = 0.45;
  player.face = angle;
}

export function updateBall(match, dt, events) {
  const ball = match.ball;
  if (ball.owner) {
    // Dribble: the ball sits just ahead of its owner's boots.
    const owner = ball.owner;
    ball.x = owner.x + Math.cos(owner.face) * 20;
    ball.y = owner.y + Math.sin(owner.face) * 20;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.pow(0.35, dt); // grass slows a rolling ball
  ball.vx *= friction;
  ball.vy *= friction;
  if (Math.hypot(ball.vx, ball.vy) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // The fence along each touchline keeps street football flowing.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.72;
    events.push({ type: "fence" });
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.72;
    events.push({ type: "fence" });
  }

  checkGoalLine(match, events);
  if (match.phase !== "play") return;
  collectLooseBall(match, events);
}

function checkGoalLine(match, events) {
  const ball = match.ball;
  const midY = PITCH.y + PITCH.h / 2;
  for (const defending of [0, 1]) {
    const lineX = defending === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const pastLine = defending === 0 ? ball.x < lineX - BALL_R : ball.x > lineX + BALL_R;
    if (!pastLine) continue;
    const inMouth = Math.abs(ball.y - midY) < GOAL_HALF;
    if (inMouth) {
      const scoring = 1 - defending;
      match.score[scoring] += 1;
      match.phase = "goal";
      match.bannerTimer = 2.6;
      match.scorer = TEAMS[scoring].name;
      match.banner = scoring === 0 ? "GOOOL! Kampung Biru!" : "Gol untuk Kampung Merah";
      events.push({ type: "goal", team: scoring });
      return;
    }
    // Wide of the post: corner if a defender touched it last, else a
    // goal kick for the defending goalkeeper.
    const lastTeam = ball.lastTouch ? ball.lastTouch.team : defending;
    if (lastTeam === defending) {
      awardCorner(match, 1 - defending, defending, ball.y < midY);
      events.push({ type: "corner", team: 1 - defending });
    } else {
      awardGoalKick(match, defending);
      events.push({ type: "goalkick", team: defending });
    }
    return;
  }
  // Posts: a ball clipping a post frame bounces back into play.
  for (const defending of [0, 1]) {
    const mouth = goalMouth(defending);
    for (const side of [-1, 1]) {
      const post = { x: mouth.x, y: mouth.y + side * GOAL_HALF };
      const d = Math.hypot(ball.x - post.x, ball.y - post.y);
      if (d < BALL_R + 4 && d > 0) {
        const nx = (ball.x - post.x) / d;
        const ny = (ball.y - post.y) / d;
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.8;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.8;
        ball.x = post.x + nx * (BALL_R + 5);
        ball.y = post.y + ny * (BALL_R + 5);
        events.push({ type: "post" });
      }
    }
  }
}

function awardCorner(match, attacking, defending, topSide) {
  const cornerX = defending === 0 ? PITCH.x + 18 : PITCH.x + PITCH.w - 18;
  const cornerY = topSide ? PITCH.y + 18 : PITCH.y + PITCH.h - 18;
  placeBallWith(match, attacking, "MF", cornerX, cornerY);
  match.banner = `Sepak pojok ${TEAMS[attacking].short}`;
  match.bannerTimer = 1.4;
}

function awardGoalKick(match, defending) {
  const mouth = goalMouth(defending);
  const inward = defending === 0 ? 54 : -54;
  placeBallWith(match, defending, "GK", mouth.x + inward, mouth.y);
  match.banner = `Tendangan gawang ${TEAMS[defending].short}`;
  match.bannerTimer = 1.4;
}

function placeBallWith(match, team, role, x, y) {
  const player = match.players.find((p) => p.team === team && p.role === role);
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.face = Math.atan2(PITCH.y + PITCH.h / 2 - y, PITCH.x + PITCH.w / 2 - x);
  match.ball.x = x + Math.cos(player.face) * 20;
  match.ball.y = y + Math.sin(player.face) * 20;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = player;
  match.ball.lastTouch = player;
  player.kickCooldown = 0.6;
}

// A loose ball is collected by the first player who reaches it, unless
// it is flying too fast, when it deflects off him instead.
function collectLooseBall(match, events) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const player of match.players) {
    if (player.kickCooldown > 0 && ball.lastTouch === player) continue;
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d > 21) continue;
    if (speed > 430 && player.role !== "GK") {
      ball.vx = -ball.vx * 0.35 + player.vx * 0.4;
      ball.vy = -ball.vy * 0.35 + player.vy * 0.4;
      ball.lastTouch = player;
      events.push({ type: "block", player });
      return;
    }
    ball.owner = player;
    ball.lastTouch = player;
    if (speed > 60) {
      player.face = Math.atan2(ball.vy, ball.vx);
      events.push({ type: "control", player });
    }
    return;
  }
}

export function afterGoal(match) {
  const conceded = match.banner.includes("Biru") ? 1 : 0;
  resetKickoff(match, conceded);
  match.phase = "play";
  match.banner = "";
}

export function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.x - GOAL_DEPTH + 8, PITCH.x + PITCH.w + GOAL_DEPTH - 8);
  player.y = clamp(player.y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
}
