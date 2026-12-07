// Ball physics: rolling with friction, bouncing off the touchlines and the
// goal-line walls, and detecting a goal when it crosses a goal line inside
// the mouth. The ball never leaves the canvas.

import { PITCH } from './pitch.js';

export const BALL_RADIUS = 8;

export class Ball {
  constructor() {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = (PITCH.top + PITCH.bottom) / 2;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.lastTouch = null; // 'foxes' | 'sharks' | null
    this.owner = null; // player currently dribbling, or null
  }

  reset() {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = (PITCH.top + PITCH.bottom) / 2;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.owner = null;
    this.lastTouch = null;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  kick(angle, power, team) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.owner = null;
    this.lastTouch = team;
  }

  /** One physics step. Returns 'foxes' | 'sharks' when a goal is scored, else null. */
  update(dt) {
    // Rolling friction: the ball loses speed exponentially.
    const drag = Math.exp(-1.1 * dt);
    this.vx *= drag;
    this.vy *= drag;
    if (this.speed < 4) {
      this.vx = 0;
      this.vy = 0;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.spin += this.speed * dt * 0.02;

    // Top and bottom touchlines always bounce.
    if (this.y < PITCH.top + BALL_RADIUS) {
      this.y = PITCH.top + BALL_RADIUS;
      this.vy = Math.abs(this.vy) * 0.72;
    } else if (this.y > PITCH.bottom - BALL_RADIUS) {
      this.y = PITCH.bottom - BALL_RADIUS;
      this.vy = -Math.abs(this.vy) * 0.72;
    }

    const inMouth = this.y > PITCH.goalTop && this.y < PITCH.goalBottom;
    // Left goal line: Foxes defend it, Sharks attack it. The ball's leading
    // edge reaching the line inside the mouth is a goal (checked before any
    // bounce, so a fast shot can never tunnel past the check).
    if (this.x < PITCH.left + BALL_RADIUS) {
      if (inMouth) return 'sharks';
      this.x = PITCH.left + BALL_RADIUS;
      this.vx = Math.abs(this.vx) * 0.72;
    } else if (this.x > PITCH.right - BALL_RADIUS) {
      // Right goal line: Sharks defend it, Foxes attack it.
      if (inMouth) return 'foxes';
      this.x = PITCH.right - BALL_RADIUS;
      this.vx = -Math.abs(this.vx) * 0.72;
    }
    return null;
  }
}
