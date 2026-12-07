// Pocket Soccer — main loop and match state machine.
// States: 'title' -> 'playing' -> 'goal' (celebration) -> 'playing' ... ->
// 'fulltime'. The human controls one Ember Fox; everyone else is AI.
// Possession, dribbling, tackling, passing and shooting live here.

import { PITCH } from './pitch.js';
import { drawPitch } from './pitch.js';
import { Ball } from './ball.js';
import {
  createTeams, allPlayers, updateAiPlayer, nearestFoxToBall,
  WALK_SPEED, SPRINT_SPEED, PLAYER_RADIUS,
} from './teams.js';
import { Input } from './input.js';
import { drawScoreboard, MATCH_SECONDS } from './scoreboard.js';
import { SoundEngine } from './audio.js';
import { Particles, drawPlayer, drawBall, drawStamina, drawTitle, drawGoalBanner, drawFullTime } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = new Input(canvas);
const sound = new SoundEngine();
const particles = new Particles();
const teams = createTeams();
const ball = new Ball();

const game = {
  state: 'title', // 'title' | 'playing' | 'goal' | 'fulltime'
  score: { foxes: 0, sharks: 0 },
  clock: MATCH_SECONDS,
  goalTimer: 0,
  goalScorer: '',
  controlled: nearestFoxToBall(teams, ball),
  switchCooldown: 0,
  shake: 0,
  message: '',
};

function announce(text) {
  statusEl.textContent = text;
}

function resetPositions(kickoffTeam) {
  for (const p of allPlayers(teams)) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
  }
  ball.reset();
  // The kickoff team starts with the ball at the centre spot.
  const taker = kickoffTeam === 'foxes' ? teams.foxes[3] : teams.sharks[3];
  taker.x = (PITCH.left + PITCH.right) / 2 + (kickoffTeam === 'foxes' ? -30 : 30);
  taker.y = 300;
  ball.x = (PITCH.left + PITCH.right) / 2;
  ball.y = 300;
  ball.owner = taker;
  if (kickoffTeam === 'foxes') game.controlled = taker;
  else game.controlled = nearestFoxToBall(teams, ball);
}

function startMatch() {
  game.score = { foxes: 0, sharks: 0 };
  game.clock = MATCH_SECONDS;
  game.message = '';
  resetPositions('foxes');
  game.state = 'playing';
  sound.ensure();
  sound.whistle();
  announce('Kick-off! Ember Foxes versus Tide Sharks.');
}

function onGoal(scoringTeam) {
  game.score[scoringTeam] += 1;
  game.goalScorer = scoringTeam === 'foxes' ? 'Ember Foxes' : 'Tide Sharks';
  game.lastConceded = scoringTeam === 'foxes' ? 'sharks' : 'foxes';
  game.state = 'goal';
  game.goalTimer = 2.4;
  game.shake = 10;
  const gx = scoringTeam === 'foxes' ? PITCH.right - 40 : PITCH.left + 40;
  particles.burst(gx, 300, '#ffd166', 110);
  particles.burst(gx, 300, scoringTeam === 'foxes' ? '#ff6b4a' : '#7fd4ff', 70);
  sound.cheer();
  announce(`${game.goalScorer} score! ${game.score.foxes} - ${game.score.sharks}.`);
}

function endMatch() {
  game.state = 'fulltime';
  sound.whistle(true);
  const r =
    game.score.foxes > game.score.sharks ? 'Ember Foxes win'
    : game.score.sharks > game.score.foxes ? 'Tide Sharks win'
    : 'It is a draw';
  announce(`Full time. ${r}, ${game.score.foxes} - ${game.score.sharks}.`);
}

/** Give the ball to a player dribbling: it rides just ahead of their feet. */
function dribble(ballOwner, dt) {
  const ahead = 20;
  const tx = ballOwner.x + Math.cos(ballOwner.facing) * ahead;
  const ty = ballOwner.y + Math.sin(ballOwner.facing) * ahead;
  ball.x += (tx - ball.x) * Math.min(1, 18 * dt);
  ball.y += (ty - ball.y) * Math.min(1, 18 * dt);
  ball.vx = ballOwner.vx;
  ball.vy = ballOwner.vy;
}

/** Kick the ball: toward the mouse click if there is one, else toward the
 *  goal the kicker attacks when close, else a pass to the best team-mate. */
function kickBall(kicker) {
  const mates = kicker.team === 'foxes' ? teams.foxes : teams.sharks;
  let angle;
  let power = 520;
  if (input.clickX !== null) {
    angle = Math.atan2(input.clickY - kicker.y, input.clickX - kicker.x);
    power = 560;
    input.clickX = null;
    input.clickY = null;
  } else {
    const goalX = kicker.team === 'foxes' ? PITCH.right : PITCH.left;
    const distToGoal = Math.hypot(goalX - kicker.x, 300 - kicker.y);
    if (distToGoal < 260) {
      // Shoot at the far post.
      const postY = kicker.y < 300 ? 335 : 265;
      angle = Math.atan2(postY - kicker.y, goalX - kicker.x);
      power = 640;
    } else {
      // Pass to the team-mate most ahead of the ball.
      let best = null;
      let bestScore = -Infinity;
      for (const m of mates) {
        if (m === kicker) continue;
        const forward = kicker.team === 'foxes' ? m.x - kicker.x : kicker.x - m.x;
        const d = Math.hypot(m.x - kicker.x, m.y - kicker.y);
        const s = forward * 1.6 - d * 0.4;
        if (s > bestScore) {
          bestScore = s;
          best = m;
        }
      }
      if (!best) return;
      angle = Math.atan2(best.y - kicker.y, best.x - kicker.x);
      power = Math.min(620, 300 + Math.hypot(best.x - kicker.x, best.y - kicker.y) * 1.1);
    }
  }
  ball.kick(angle, power, kicker.team);
  kicker.kickCooldown = 0.35;
  sound.kick(power / 640);
}

/** Steal: a defender close to the carrier with a live tackle wins the ball. */
function tryTackle(defender) {
  const carrier = ball.owner;
  if (!carrier || carrier.team === defender.team) return;
  if (defender.tackleCooldown > 0) return;
  const d = Math.hypot(carrier.x - defender.x, carrier.y - defender.y);
  if (d < PLAYER_RADIUS * 2 + 4) {
    ball.owner = defender;
    ball.lastTouch = defender.team;
    defender.tackleCooldown = 0.9;
    sound.kick(0.5);
  }
}

function nearestPlayerToBall(list) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

/** A loose ball is picked up by the first player who reaches it. */
function pickupLooseBall() {
  if (ball.owner || ball.speed > 260) return;
  const { player, dist } = nearestPlayerToBall(allPlayers(teams));
  if (player && dist < PLAYER_RADIUS + 12) {
    ball.owner = player;
    ball.lastTouch = player.team;
  }
}

function updateControlled(dt) {
  const p = game.controlled;
  const mv = input.moveVector();
  if (mv.x !== 0 || mv.y !== 0) {
    p.facing = Math.atan2(mv.y, mv.x);
    input.moveTarget = null;
  } else if (input.moveTarget) {
    const d = Math.hypot(input.moveTarget.x - p.x, input.moveTarget.y - p.y);
    if (d > 12) {
      const a = Math.atan2(input.moveTarget.y - p.y, input.moveTarget.x - p.x);
      p.vx += (Math.cos(a) * WALK_SPEED - p.vx) * Math.min(1, 10 * dt);
      p.vy += (Math.sin(a) * WALK_SPEED - p.vy) * Math.min(1, 10 * dt);
      p.facing = a;
      p.integrate(dt);
      p.recoverStamina(dt);
      return;
    }
    input.moveTarget = null;
  }
  const sprinting = input.sprinting && p.stamina > 2 && (mv.x !== 0 || mv.y !== 0);
  const speed = sprinting ? SPRINT_SPEED : WALK_SPEED;
  if (sprinting) p.drainStamina(dt);
  else p.recoverStamina(dt);
  p.vx += (mv.x * speed - p.vx) * Math.min(1, 12 * dt);
  p.vy += (mv.y * speed - p.vy) * Math.min(1, 12 * dt);
  p.integrate(dt);
}

function updatePlaying(dt) {
  game.clock -= dt;
  if (game.clock <= 0) {
    game.clock = 0;
    endMatch();
    return;
  }
  game.switchCooldown = Math.max(0, game.switchCooldown - dt);

  // Mouse: a click kicks if the controlled player has the ball, else sets a run target.
  if (input.consumeClick()) {
    if (ball.owner === game.controlled && game.controlled.kickCooldown <= 0) kickBall(game.controlled);
    else input.moveTarget = { x: input.clickX, y: input.clickY };
  }
  if (input.consumeSpace()) {
    if (ball.owner === game.controlled && game.controlled.kickCooldown <= 0) kickBall(game.controlled);
  }

  updateControlled(dt);

  // AI for everyone else.
  for (const p of allPlayers(teams)) {
    if (p === game.controlled) continue;
    updateAiPlayer(p, teams, ball, dt);
    tryTackle(p);
  }
  tryTackle(game.controlled);

  // Keep the controlled player on the Fox nearest the ball when we win it back.
  if (ball.owner && ball.owner.team === 'foxes' && ball.owner !== game.controlled && game.switchCooldown <= 0) {
    game.controlled = ball.owner;
    game.switchCooldown = 0.8;
  } else if (!ball.owner && game.switchCooldown <= 0) {
    const nearest = nearestFoxToBall(teams, ball);
    if (nearest !== game.controlled && Math.hypot(nearest.x - ball.x, nearest.y - ball.y) < 140) {
      game.controlled = nearest;
      game.switchCooldown = 0.8;
    }
  }

  if (ball.owner) dribble(ball.owner, dt);
  else pickupLooseBall();

  const goal = ball.owner ? null : ball.update(dt);
  if (goal) {
    onGoal(goal);
    return;
  }
  particles.update(dt);
  game.shake = Math.max(0, game.shake - 30 * dt);
}

function update(dt) {
  if (game.state === 'title') {
    if (input.consumeEnter() || input.consumeClick()) startMatch();
    particles.update(dt);
    return;
  }
  if (game.state === 'playing') {
    updatePlaying(dt);
    return;
  }
  if (game.state === 'goal') {
    game.goalTimer -= dt;
    particles.update(dt);
    game.shake = Math.max(0, game.shake - 30 * dt);
    if (game.goalTimer <= 0) {
      // Kick off to the team that conceded.
      resetPositions(game.lastConceded || 'sharks');
      game.state = 'playing';
      sound.whistle();
    }
    return;
  }
  if (game.state === 'fulltime') {
    if (input.consumeRestart() || input.consumeEnter() || input.consumeClick()) startMatch();
    particles.update(dt);
  }
}

function draw() {
  ctx.save();
  if (game.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawPitch(ctx);
  for (const p of allPlayers(teams)) drawPlayer(ctx, p, p === game.controlled && game.state !== 'title');
  if (game.state !== 'title') drawBall(ctx, ball);
  if (game.controlled && game.state === 'playing') drawStamina(ctx, game.controlled);
  particles.draw(ctx);
  ctx.restore();

  drawScoreboard(ctx, game.score, game.clock, game.state, game.message);
  if (game.state === 'title') drawTitle(ctx);
  else if (game.state === 'goal') drawGoalBanner(ctx, game.goalScorer, game.score);
  else if (game.state === 'fulltime') drawFullTime(ctx, game.score);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for screenshot runs (used only by the maker's own tests):
// lets a test move the ball, set the clock and read the state.
window.__soccer = {
  game, ball, teams,
  start: startMatch,
  setClock(seconds) { game.clock = seconds; },
  placeBall(x, y) { ball.owner = null; ball.vx = 0; ball.vy = 0; ball.x = x; ball.y = y; },
  scoreGoal(team) { onGoal(team); },
};
