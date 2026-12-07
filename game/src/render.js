// All in-match drawing except the pitch itself: players, the ball, goal
// confetti, the controlled-player ring, stamina bar, and the title / goal /
// full-time overlays. Colours are flat and original; kits are drawn, not
// loaded from any image.

import { PITCH } from './pitch.js';
import { BALL_RADIUS } from './ball.js';
import { PLAYER_RADIUS } from './teams.js';

const FOX_BODY = '#e8491d';
const FOX_TRIM = '#ffd166';
const SHARK_BODY = '#1d7fd6';
const SHARK_TRIM = '#aee6ff';

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count = 90) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 120 + Math.random() * 320;
      this.list.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 120,
        life: 0.9 + Math.random() * 0.8,
        age: 0,
        color,
        size: 3 + Math.random() * 5,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlayer(ctx, p, controlled) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 9, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = p.team === 'foxes' ? FOX_BODY : SHARK_BODY;
  const trim = p.team === 'foxes' ? FOX_TRIM : SHARK_TRIM;

  // Controlled-player ring and direction tick.
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER_RADIUS - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER_RADIUS - 26);
    ctx.closePath();
    ctx.fill();
  }

  // Kit: circle with trim ring and shirt number.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);

  // Facing tick.
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER_RADIUS + 4), p.y + Math.sin(p.facing) * (PLAYER_RADIUS + 4));
  ctx.stroke();
}

export function drawBall(ctx, ball) {
  // Shadow grows smaller as the ball "rises" after a hard kick.
  const rise = Math.min(10, ball.speed * 0.012);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6 - rise * 0.4, BALL_RADIUS, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Classic panelled ball: white with black pentagons (drawn, not an image).
  ctx.save();
  ctx.translate(ball.x, ball.y - rise);
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Stamina bar under the controlled player. */
export function drawStamina(ctx, p) {
  const w = 40;
  const x = p.x - w / 2;
  const y = p.y + PLAYER_RADIUS + 10;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, 7);
  ctx.fillStyle = p.stamina > 30 ? '#7CFC98' : '#ffb347';
  ctx.fillRect(x, y, w * (p.stamina / 100), 5);
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(6, 24, 12, 0.72)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12, 34, 20, 0.92)';
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function drawTitle(ctx) {
  dim(ctx);
  panel(ctx, 180, 110, 600, 380);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('POCKET SOCCER', 480, 160);
  ctx.fillStyle = '#ff6b4a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('EMBER FOXES', 380, 215);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('vs', 480, 215);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText('TIDE SHARKS', 580, 215);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('A 3-minute match, 5-a-side. First to the most goals wins.', 480, 260);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Move: WASD or Arrow keys    Sprint: Shift (uses stamina)', 480, 305);
  ctx.fillText('Pass / Shoot: Space, or click where you want the ball to go', 480, 332);
  ctx.fillText('Click empty grass to run there — the ball carrier dribbles with you', 480, 359);
  ctx.fillText('Tackle by running into the carrier. Your keeper guards the goal.', 480, 386);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press ENTER or CLICK to kick off', 480, 440);
}

export function drawGoalBanner(ctx, scorerName, score) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(6, 24, 12, 0.45)';
  ctx.fillRect(0, 220, PITCH.width, 130);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('GOAL!', 480, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`${scorerName} scores — ${score.foxes} : ${score.sharks}`, 480, 312);
  ctx.restore();
}

export function drawFullTime(ctx, score) {
  dim(ctx);
  panel(ctx, 230, 150, 500, 300);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 480, 205);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes ${score.foxes} — ${score.sharks} Tide Sharks`, 480, 265);
  const result =
    score.foxes > score.sharks ? 'Ember Foxes win the match!'
    : score.sharks > score.foxes ? 'Tide Sharks win the match!'
    : 'A hard-fought draw!';
  ctx.fillStyle = '#7CFC98';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(result, 480, 315);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to play again', 480, 380);
}

export { drawPlayer };
