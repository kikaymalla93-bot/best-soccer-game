// Kampung Cup Soccer main loop: wires input, player brains, ball
// physics, sound and rendering into one playable 7-a-side match.
// Shot modes (?shot=start|play|end) stage the three screenshots.
import { MATCH_SECONDS, PITCH, clamp, dist } from "./config.js";
import { createMatch, nearestHomeOutfielder, resetKickoff } from "./state.js";
import { updatePlayers } from "./ai.js";
import { afterGoal, kickBall, updateBall } from "./physics.js";
import { createInput, drainActions, readHuman } from "./input.js";
import { isMuted, setMuted, soundGoal, soundKick, soundPost, soundWhistle } from "./audio.js";
import { drawGame } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const input = createInput(canvas);
const match = createMatch();

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) stageShot(shot);

let lastTime = performance.now();
let switchTimer = 0;

function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  step(dt);
  drawGame(ctx, match, isMuted());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function step(dt) {
  const actions = drainActions(input);
  handleMetaKeys(actions);

  if (match.phase === "menu") {
    if (actions.keys.has("enter") || actions.clicks.length > 0) startMatch();
    idleWarmUp(dt);
    return;
  }
  if (match.phase === "fulltime") {
    if (actions.keys.has("r") || actions.keys.has("enter") || actions.clicks.length > 0) {
      startMatch();
    }
    return;
  }
  if (match.paused) return;

  if (match.phase === "goal") {
    match.bannerTimer -= dt;
    celebrate(dt);
    if (match.bannerTimer <= 0 && !shot) afterGoal(match);
    return;
  }

  // Live play.
  match.clock += dt;
  if (match.bannerTimer > 0) {
    match.bannerTimer -= dt;
    if (match.bannerTimer <= 0) match.banner = "";
  }
  if (match.clock >= MATCH_SECONDS && !shot) {
    finishMatch();
    return;
  }

  updateControlled(dt, actions);
  humanActions(actions);
  const events = [];
  updatePlayers(match, dt, readHuman(input, match.controlled), events);
  updateBall(match, dt, events);
  playEventSounds(events);
  announce();
}

function startMatch() {
  match.score = [0, 0];
  match.shots = [0, 0];
  match.clock = 0;
  match.banner = "Kick-off! Kampung Biru menyerang ke kanan";
  match.bannerTimer = 2;
  resetKickoff(match, 0);
  match.phase = "play";
  match.paused = false;
  soundWhistle(false);
}

function finishMatch() {
  match.phase = "fulltime";
  match.banner = "";
  soundWhistle(true);
  status.textContent = `Full time. Kampung Biru ${match.score[0]}, Kampung Merah ${match.score[1]}.`;
}

function handleMetaKeys(actions) {
  if (actions.keys.has("m")) setMuted(!isMuted());
  if (actions.keys.has("p") && match.phase === "play") match.paused = !match.paused;
  if (actions.keys.has("r") && (match.phase === "play" || match.phase === "goal")) {
    startMatch();
  }
}

// The yellow ring follows the blue outfielder nearest the ball, unless
// the human is carrying it or just switched with Q / Tab.
function updateControlled(dt, actions) {
  switchTimer -= dt;
  if (actions.keys.has("q") || actions.keys.has("tab")) {
    const others = match.players
      .filter((p) => p.team === 0 && p.role !== "GK" && p !== match.controlled)
      .sort((a, b) => dist(a, match.ball) - dist(b, match.ball));
    if (others[0]) match.controlled = others[0];
    switchTimer = 1.2;
    return;
  }
  if (match.ball.owner && match.ball.owner.team === 0) {
    match.controlled = match.ball.owner.role === "GK"
      ? nearestHomeOutfielder(match)
      : match.ball.owner;
    return;
  }
  if (switchTimer <= 0) {
    const nearest = nearestHomeOutfielder(match);
    if (nearest && dist(nearest, match.ball) < dist(match.controlled, match.ball) - 46) {
      match.controlled = nearest;
    }
  }
}

function humanActions(actions) {
  const me = match.controlled;
  const carrying = match.ball.owner === me;
  for (const click of actions.clicks) {
    if (!carrying) continue;
    const angle = Math.atan2(click.y - me.y, click.x - me.x);
    if (click.button === 2) {
      shoot(me, angle);
    } else {
      passTo(me, click.x, click.y);
    }
    return;
  }
  if (!carrying) {
    // Space lunges into a tackle when defending.
    if ((actions.keys.has(" ") || actions.keys.has("x")) && me.kickCooldown <= 0) {
      me.kickCooldown = 0.7;
      const owner = match.ball.owner;
      if (owner && owner.team === 1 && dist(me, owner) < 34) {
        match.ball.owner = me;
        match.ball.lastTouch = me;
        soundKick(200);
      }
    }
    return;
  }
  if (actions.keys.has(" ") || actions.keys.has("x")) {
    const goal = { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 };
    const aim = input.aim ?? goal;
    const angle = Math.atan2(
      clamp(aim.y, goal.y - 52, goal.y + 52) - me.y,
      goal.x - me.x,
    );
    shoot(me, angle);
  } else if (actions.keys.has("z") || actions.keys.has("c")) {
    const mate = bestPassTarget(me);
    if (mate) passTo(me, mate.x + mate.vx * 0.3, mate.y + mate.vy * 0.3);
  }
}

function shoot(player, angle) {
  kickBall(match, player, angle, 760);
  match.shots[0] += 1;
  soundKick(760);
}

function passTo(player, tx, ty) {
  const angle = Math.atan2(ty - player.y, tx - player.x);
  const power = clamp(Math.hypot(tx - player.x, ty - player.y) * 2.7, 280, 600);
  kickBall(match, player, angle, power);
  soundKick(power);
  // Control follows the pass so the receiver is ready under the ring.
  const receiver = match.players
    .filter((p) => p.team === 0 && p !== player && p.role !== "GK")
    .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
  if (receiver) match.controlled = receiver;
}

function bestPassTarget(me) {
  const mates = match.players.filter(
    (p) => p.team === 0 && p !== me && p.role !== "GK",
  );
  mates.sort((a, b) => {
    const score = (p) => (p.x - me.x) - dist(me, p) * 0.35;
    return score(b) - score(a);
  });
  return mates[0];
}

function playEventSounds(events) {
  for (const event of events) {
    if (event.type === "goal") {
      soundGoal();
      setTimeout(() => soundWhistle(false), 650);
    } else if (event.type === "post") {
      soundPost();
    } else if (event.type === "shot" || event.type === "pass" || event.type === "punt") {
      soundKick(520);
    } else if (event.type === "tackle") {
      soundKick(240);
    }
  }
}

let lastAnnounced = "";
function announce() {
  const text = `Kampung Biru ${match.score[0]}, Kampung Merah ${match.score[1]}.`;
  if (text !== lastAnnounced) {
    lastAnnounced = text;
    status.textContent = text;
  }
}

// Menu backdrop: both teams jog gently around their shape spots.
function idleWarmUp(dt) {
  const events = [];
  const ghost = { player: null, moveX: 0, moveY: 0, sprint: false, aim: null };
  updatePlayers(match, dt * 0.35, ghost, events);
  if (match.ball.owner) {
    match.ball.x = match.ball.owner.x + Math.cos(match.ball.owner.face) * 20;
    match.ball.y = match.ball.owner.y + Math.sin(match.ball.owner.face) * 20;
  }
}

// After a goal the scoring team hops about while the banner shows.
function celebrate(dt) {
  for (const player of match.players) {
    player.runPhase += dt * 9;
    player.vx *= 0.8;
    player.vy *= 0.8;
  }
}

// Deterministic staging for the three screenshots, using the real
// match state and renderer: kickoff menu, a live attack, full time.
function stageShot(kind) {
  if (kind === "start") {
    match.phase = "menu";
    return;
  }
  match.phase = "play";
  match.score = [2, 1];
  match.shots = [7, 5];
  match.clock = MATCH_SECONDS * (63.4 / 90);
  // Blue winger carries the ball into the red box, support arriving.
  const place = (team, slot, fx, fy, face) => {
    const player = match.players.find((p) => p.team === team && p.slot === slot);
    player.x = PITCH.x + fx * PITCH.w;
    player.y = PITCH.y + fy * PITCH.h;
    player.face = face;
    player.runPhase = slot * 1.3;
    return player;
  };
  place(0, 0, 0.06, 0.5, 0);
  place(0, 1, 0.3, 0.3, 0.2);
  place(0, 2, 0.32, 0.72, -0.2);
  place(0, 3, 0.58, 0.24, 0.3);
  place(0, 4, 0.66, 0.55, 0.1);
  place(0, 5, 0.74, 0.8, -0.4);
  const carrier = place(0, 6, 0.83, 0.42, 0.15);
  place(1, 0, 0.955, 0.47, Math.PI);
  place(1, 1, 0.86, 0.34, 2.8);
  place(1, 2, 0.88, 0.66, -2.9);
  place(1, 3, 0.7, 0.3, 2.6);
  place(1, 4, 0.62, 0.62, -2.7);
  place(1, 5, 0.55, 0.85, 3.0);
  place(1, 6, 0.45, 0.45, 3.1);
  match.ball.owner = carrier;
  match.ball.lastTouch = carrier;
  match.ball.x = carrier.x + 20;
  match.ball.y = carrier.y + 3;
  match.controlled = carrier;
  if (kind === "end") {
    match.score = [3, 2];
    match.shots = [11, 9];
    match.clock = MATCH_SECONDS;
    match.phase = "fulltime";
  }
}
