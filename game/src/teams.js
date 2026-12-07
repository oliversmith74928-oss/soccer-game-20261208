// Two original teams and their on-pitch brains.
// Ember Foxes (red, attack right) vs Tide Sharks (blue, attack left), five
// a side: one keeper and four outfield players each. The human controls one
// Fox; every other player runs a small role-based AI: press the ball, hold a
// formation spot, support the carrier, or guard the goal.

import { PITCH } from './pitch.js';

export const PLAYER_RADIUS = 13;
export const WALK_SPEED = 205;
export const SPRINT_SPEED = 285;

export class Player {
  constructor(team, number, name, homeX, homeY, isKeeper) {
    this.team = team; // 'foxes' | 'sharks'
    this.number = number;
    this.name = name;
    this.homeX = homeX;
    this.homeY = homeY;
    this.x = homeX;
    this.y = homeY;
    this.vx = 0;
    this.vy = 0;
    this.isKeeper = isKeeper;
    this.stamina = 100;
    this.facing = team === 'foxes' ? 0 : Math.PI;
    this.moveX = 0;
    this.moveY = 0;
    this.tackleCooldown = 0;
    this.kickCooldown = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  /** Steer toward (tx, ty) at the given speed, easing velocity. */
  steer(tx, ty, speed, dt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
      return;
    }
    const want = speed / Math.max(d, 1);
    this.vx += (dx * want - this.vx) * Math.min(1, 10 * dt);
    this.vy += (dy * want - this.vy) * Math.min(1, 10 * dt);
    this.facing = Math.atan2(this.vy, this.vx);
  }

  /** Integrate position, clamped inside the pitch (keepers stay near goal). */
  integrate(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const margin = PLAYER_RADIUS + 2;
    const minX = this.isKeeper ? PITCH.left - 6 : PITCH.left + margin;
    const maxX = this.isKeeper ? PITCH.right + 6 : PITCH.right - margin;
    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, this.y));
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
  }

  drainStamina(dt) {
    this.stamina = Math.max(0, this.stamina - 32 * dt);
  }

  recoverStamina(dt) {
    this.stamina = Math.min(100, this.stamina + 16 * dt);
  }
}

const FOX_NAMES = ['Ash', 'Rowan', 'Juniper', 'Ember', 'Fern'];
const SHARK_NAMES = ['Coral', 'Marina', 'Ripple', 'Tide', 'Brine'];

// Formation spots as fractions of the pitch (x from own goal to attack).
// Foxes attack right, so their spots mirror the Sharks'.
const FOX_SPOTS = [
  [0.06, 0.5], // keeper
  [0.28, 0.22],
  [0.28, 0.78],
  [0.48, 0.38],
  [0.48, 0.62],
];

function makeTeam(team, names, spots) {
  return spots.map(([fx, fy], i) => {
    const x = PITCH.left + fx * (PITCH.right - PITCH.left);
    const y = PITCH.top + fy * (PITCH.bottom - PITCH.top);
    return new Player(team, i + 1, names[i], x, y, i === 0);
  });
}

export function createTeams() {
  const foxes = makeTeam('foxes', FOX_NAMES, FOX_SPOTS);
  const sharks = makeTeam('sharks', SHARK_NAMES, FOX_SPOTS.map(([fx, fy]) => [1 - fx, fy]));
  return { foxes, sharks };
}

export function allPlayers(teams) {
  return [...teams.foxes, ...teams.sharks];
}

/** Formation spot of a player, shifted toward the ball when its team attacks. */
export function formationSpot(player, ball, attacking) {
  const shift = attacking ? 90 : -40;
  const dir = player.team === 'foxes' ? 1 : -1;
  return {
    x: player.homeX + dir * shift,
    y: player.homeY + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.25,
  };
}

function nearestTo(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * One AI step for a non-controlled player.
 * Roles: keeper guards the mouth; the closest outfield player presses the
 * ball carrier; the rest hold goal-side formation spots and support attacks.
 */
export function updateAiPlayer(player, teams, ball, dt) {
  const mates = player.team === 'foxes' ? teams.foxes : teams.sharks;
  const foes = player.team === 'foxes' ? teams.sharks : teams.foxes;
  const attackGoalX = player.team === 'foxes' ? PITCH.right : PITCH.left;
  const ownGoalX = player.team === 'foxes' ? PITCH.left : PITCH.right;
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;

  if (player.isKeeper) {
    // Shuffle along the goal line tracking the ball, and rush out for a loose ball nearby.
    const guardX = ownGoalX + (player.team === 'foxes' ? 26 : -26);
    const loose = !ball.owner && Math.hypot(ball.x - ownGoalX, ball.y - 300) < 150;
    if (loose) player.steer(ball.x, ball.y, WALK_SPEED, dt);
    else player.steer(guardX, PITCH.top + 250 + (ball.y - 300) * 0.45, WALK_SPEED * 0.8, dt);
    player.integrate(dt);
    return;
  }

  const outfield = mates.filter((p) => !p.isKeeper);
  const presser = nearestTo(outfield, ball.x, ball.y);

  if (ball.owner === player) {
    // I have the ball: dribble toward the goal I attack, veering away from the nearest foe.
    const foe = nearestTo(foes, player.x, player.y);
    let ty = 300 + (player.y - 300) * 0.4;
    if (foe && Math.hypot(foe.x - player.x, foe.y - player.y) < 90) {
      ty = player.y + (player.y > foe.y ? 70 : -70);
    }
    player.steer(attackGoalX, ty, WALK_SPEED * 0.92, dt);
  } else if (!myTeamHasBall && player === presser) {
    // Press the carrier (or chase a loose ball).
    player.steer(ball.x, ball.y, SPRINT_SPEED * 0.94, dt);
  } else if (myTeamHasBall) {
    // Support: push up into space ahead of the ball.
    const spot = formationSpot(player, ball, true);
    player.steer(spot.x + (player.team === 'foxes' ? 40 : -40), spot.y, WALK_SPEED * 0.85, dt);
  } else {
    // Defend: drop goal-side of the ball.
    const spot = formationSpot(player, ball, false);
    const gx = spot.x + (player.team === 'foxes' ? -50 : 50) * 0.4;
    player.steer(gx, spot.y, WALK_SPEED * 0.85, dt);
  }
  player.integrate(dt);
  player.recoverStamina(dt);
}

/** The outfield Fox closest to the ball — the human's next controlled player. */
export function nearestFoxToBall(teams, ball) {
  const outfield = teams.foxes.filter((p) => !p.isKeeper);
  return nearestTo(outfield, ball.x, ball.y);
}
