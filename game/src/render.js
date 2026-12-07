// Drawing Kampung Cup Soccer: a striped kampung pitch with fences and
// goals, two seven-a-side teams, the ball, a broadcast-style
// scoreboard with the match clock, and menu / goal / full-time panels.
import { BALL_R, GOAL_DEPTH, GOAL_HALF, PITCH, TEAMS, VIEW_H, VIEW_W } from "./config.js";
import { clockText, matchMinute } from "./state.js";

export function drawGame(ctx, match, muted) {
  drawSurround(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, match, player);
  drawBall(ctx, match);
  drawScoreboard(ctx, match, muted);
  drawFooter(ctx);
  if (match.banner && match.phase === "play") drawBanner(ctx, match.banner, false);
  if (match.phase === "goal") drawBanner(ctx, match.banner, true);
  if (match.phase === "menu") drawMenu(ctx, match);
  if (match.phase === "fulltime") drawFullTime(ctx, match);
  if (match.paused && match.phase === "play") drawPaused(ctx);
}

function drawSurround(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#173d22");
  grad.addColorStop(1, "#0e2c17");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Floodlight glow in the corners.
  for (const [x, y] of [[40, 30], [VIEW_W - 40, 30], [40, VIEW_H - 30], [VIEW_W - 40, VIEW_H - 30]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 190);
    glow.addColorStop(0, "rgba(255,244,190,0.35)");
    glow.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, y - 190, 380, 380);
  }
}

function drawPitch(ctx) {
  const stripes = 12;
  const stripeW = PITCH.w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "#2f9e44" : "#27853a";
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
  }
  // Worn patches near the centre and both boxes.
  ctx.fillStyle = "rgba(214,196,130,0.16)";
  for (const [fx, fy, r] of [[0.5, 0.5, 90], [0.1, 0.5, 80], [0.9, 0.5, 80]]) {
    ctx.beginPath();
    ctx.ellipse(PITCH.x + fx * PITCH.w, PITCH.y + fy * PITCH.h, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const midX = PITCH.x + PITCH.w / 2;
  const midY = PITCH.y + PITCH.h / 2;
  line(ctx, midX, PITCH.y, midX, PITCH.y + PITCH.h);
  ctx.beginPath();
  ctx.arc(midX, midY, 78, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, midX, midY, 5);

  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(
      Math.min(edge, edge + dir * 150), midY - 150, 150, 300,
    );
    ctx.strokeRect(
      Math.min(edge, edge + dir * 58), midY - 78, 58, 156,
    );
    dot(ctx, edge + dir * 104, midY, 4);
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(edge + dir * 104, midY, 62,
      side === 0 ? -0.93 : Math.PI - 0.93,
      side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs, quarter circles inside the pitch.
    for (const top of [true, false]) {
      const cy = top ? PITCH.y : PITCH.y + PITCH.h;
      const start = side === 0
        ? (top ? 0 : -Math.PI / 2)
        : (top ? Math.PI / 2 : Math.PI);
      ctx.beginPath();
      ctx.arc(edge, cy, 16, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dot(ctx, x, y, r) {
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    const back = edge + dir * GOAL_DEPTH;
    // Net box with a simple mesh.
    ctx.fillStyle = "rgba(240,248,255,0.20)";
    ctx.fillRect(Math.min(edge, back), midY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const x = edge + (dir * GOAL_DEPTH * i) / 4;
      line(ctx, x, midY - GOAL_HALF, x, midY + GOAL_HALF);
    }
    for (let i = 1; i < 6; i += 1) {
      const y = midY - GOAL_HALF + (GOAL_HALF * 2 * i) / 6;
      line(ctx, edge, y, back, y);
    }
    // Posts and crossbar, thick and white.
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    line(ctx, edge, midY - GOAL_HALF, edge, midY + GOAL_HALF);
    line(ctx, edge, midY - GOAL_HALF, back, midY - GOAL_HALF);
    line(ctx, edge, midY + GOAL_HALF, back, midY + GOAL_HALF);
    line(ctx, back, midY - GOAL_HALF, back, midY + GOAL_HALF);
  }
}

function drawPlayer(ctx, match, player) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.runPhase) * Math.min(1, speed / 180) * 7;

  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 15, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Marker under the player the human controls.
  if (match.controlled === player && match.phase === "play") {
    ctx.strokeStyle = "#ffd43b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 14, 19, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.moveTo(player.x - 7, player.y - 34);
    ctx.lineTo(player.x + 7, player.y - 34);
    ctx.lineTo(player.x, player.y - 25);
    ctx.closePath();
    ctx.fill();
  }

  // Legs in shorts colour, swinging with the run.
  ctx.strokeStyle = team.shorts;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  line(ctx, player.x - 4, player.y + 6, player.x - 5 - stride * 0.4, player.y + 16);
  line(ctx, player.x + 4, player.y + 6, player.x + 5 + stride * 0.4, player.y + 16);
  // Boots.
  ctx.strokeStyle = "#1b1e24";
  ctx.lineWidth = 4;
  line(ctx, player.x - 5 - stride * 0.4, player.y + 16, player.x - 2 - stride * 0.4, player.y + 17);
  line(ctx, player.x + 5 + stride * 0.4, player.y + 16, player.x + 8 + stride * 0.4, player.y + 17);

  // Shirt body with a darker sash and the squad number.
  const shirt = player.role === "GK" ? "#f5c518" : team.shirt;
  const shirtDark = player.role === "GK" ? "#c79a06" : team.shirtDark;
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y - 2, 12.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shirtDark;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 6, 12.5, 6, 0, 0, Math.PI);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 5;
  line(ctx, player.x - 11, player.y - 6, player.x - 15, player.y + 3 + stride * 0.3);
  line(ctx, player.x + 11, player.y - 6, player.x + 15, player.y + 3 - stride * 0.3);
  // Head with hair.
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 19, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#201612";
  ctx.beginPath();
  ctx.arc(player.x, player.y - 21.5, 7.5, Math.PI, Math.PI * 2);
  ctx.fill();
  // Number on the back.
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(player.number), player.x, player.y - 3);
}

function drawBall(ctx, match) {
  const ball = match.ball;
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, BALL_R, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9ced6";
  ctx.lineWidth = 1;
  ctx.stroke();
  // Pentagons, turning as the ball rolls.
  const spin = (ball.x + ball.y) * 0.04;
  ctx.fillStyle = "#20242c";
  for (let i = 0; i < 5; i += 1) {
    const a = spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 4.6, ball.y + Math.sin(a) * 4.6, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match, muted) {
  const w = 660;
  const x = (VIEW_W - w) / 2;
  const y = 14;
  const h = 56;
  ctx.fillStyle = "rgba(10,16,26,0.92)";
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  // Team blocks: blue left, red right, score and clock in the middle.
  ctx.fillStyle = TEAMS[0].shirt;
  roundRect(ctx, x + 10, y + 10, 168, h - 20, 8);
  ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt;
  roundRect(ctx, x + w - 178, y + 10, 168, h - 20, 8);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KAMPUNG BIRU", x + 94, y + h / 2);
  ctx.fillText("KAMPUNG MERAH", x + w - 94, y + h / 2);

  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW_W / 2 - 58, y + h / 2 + 1);

  // Clock chip with the minute, amber while the match runs.
  ctx.fillStyle = match.phase === "fulltime" ? "#e03131" : "#fab005";
  roundRect(ctx, VIEW_W / 2 + 6, y + 12, 96, h - 24, 8);
  ctx.fill();
  ctx.fillStyle = "#1b1e24";
  ctx.font = "bold 21px system-ui, sans-serif";
  ctx.fillText(clockText(match), VIEW_W / 2 + 54, y + h / 2 + 1);

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KAMPUNG CUP", 26, 34);
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillText(`Menit ${matchMinute(match)}'  -  tembakan ${match.shots[0]}:${match.shots[1]}`, 26, 56);
  ctx.textAlign = "right";
  ctx.fillText(muted ? "Suara: mati (M)" : "Suara: hidup (M)", VIEW_W - 26, 34);
  ctx.fillText(match.phase === "fulltime" ? "FULL TIME" : "7 lawan 7", VIEW_W - 26, 56);
}

function drawFooter(ctx) {
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "WASD / panah: lari   -   Shift: sprint   -   Space: tembak   -   Z: oper   -   Klik: oper ke titik   -   Klik kanan: tembak ke titik   -   P: jeda",
    VIEW_W / 2, VIEW_H - 34,
  );
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillText(
    "Kamu kapten Kampung Biru (biru, menyerang ke kanan). Cincin kuning menandai pemain yang kamu kendalikan.",
    VIEW_W / 2, VIEW_H - 13,
  );
}

function drawBanner(ctx, text, big) {
  const w = big ? 720 : 460;
  const h = big ? 118 : 54;
  const x = (VIEW_W - w) / 2;
  const y = big ? VIEW_H / 2 - h / 2 : 150;
  ctx.fillStyle = big ? "rgba(10,16,26,0.88)" : "rgba(10,16,26,0.78)";
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = "#ffd43b";
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.fillStyle = "#ffd43b";
  ctx.font = `bold ${big ? 46 : 24}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, VIEW_W / 2, y + h / 2 + 2);
}

function panel(ctx, w, h) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = "rgba(8,20,14,0.90)";
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,212,59,0.85)";
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();
  return { x, y };
}

function drawMenu(ctx, match) {
  const { x, y } = panel(ctx, 640, 330);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd43b";
  ctx.font = "bold 54px system-ui, sans-serif";
  ctx.fillText("KAMPUNG CUP", VIEW_W / 2, y + 62);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText("Sepak bola 7 lawan 7: Kampung Biru vs Kampung Merah", VIEW_W / 2, y + 108);
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  const lines = [
    "Kamu memimpin tim biru menyerang ke kanan.",
    "Lari dengan WASD / panah, sprint dengan Shift.",
    "Space menembak, Z mengoper, klik mengoper ke titik itu.",
    "Pertandingan 90 menit selesai dalam 2 menit nyata.",
  ];
  lines.forEach((text, i) => ctx.fillText(text, VIEW_W / 2, y + 148 + i * 30));
  ctx.fillStyle = "#2f9e44";
  roundRect(ctx, VIEW_W / 2 - 170, y + 262, 340, 48, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("TEKAN ENTER / KLIK UNTUK MULAI", VIEW_W / 2, y + 287);
  void match;
  void x;
}

function drawFullTime(ctx, match) {
  const { y } = panel(ctx, 620, 320);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd43b";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.fillText("FULL TIME", VIEW_W / 2, y + 54);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(
    `Kampung Biru  ${match.score[0]} - ${match.score[1]}  Kampung Merah`,
    VIEW_W / 2, y + 112,
  );
  const verdict = match.score[0] > match.score[1]
    ? "Kampung Biru juara! Trofi kampung pulang ke biru."
    : match.score[0] < match.score[1]
      ? "Kampung Merah menang. Balas di pertandingan berikutnya!"
      : "Seri! Kedua kampung berbagi kehormatan.";
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText(verdict, VIEW_W / 2, y + 162);
  ctx.font = "500 17px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(
    `Tembakan: Biru ${match.shots[0]} - Merah ${match.shots[1]}   -   90 menit tuntas`,
    VIEW_W / 2, y + 200,
  );
  ctx.fillStyle = "#2f9e44";
  roundRect(ctx, VIEW_W / 2 - 190, y + 238, 380, 48, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 21px system-ui, sans-serif";
  ctx.fillText("TEKAN R / KLIK UNTUK MAIN LAGI", VIEW_W / 2, y + 263);
}

function drawPaused(ctx) {
  ctx.fillStyle = "rgba(8,14,10,0.55)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JEDA - tekan P untuk lanjut", VIEW_W / 2, VIEW_H / 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
