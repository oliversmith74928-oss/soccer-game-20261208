// Keyboard and mouse input: WASD / arrows to move, Shift to sprint, Space
// or click to pass / shoot. The mouse also gives a click target for kicks
// and a move target when the controlled player has no ball.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clickX = null;
    this.clickY = null;
    this.clickQueued = false;
    this.spaceQueued = false;
    this.enterQueued = false;
    this.restartQueued = false;
    this.moveTarget = null;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.key.toLowerCase());
      if (e.key === ' ') this.spaceQueued = true;
      if (e.key === 'Enter') this.enterQueued = true;
      if (e.key === 'r' || e.key === 'R') this.restartQueued = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.clickQueued = true;
      this.enterQueued = true; // a click also starts / restarts the match
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  /** Normalised movement vector from WASD / arrow keys. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: x / len, y: y / len };
  }

  get sprinting() {
    return this.keys.has('shift');
  }

  /** True once when Space was pressed; consumes the press. */
  consumeSpace() {
    const v = this.spaceQueued;
    this.spaceQueued = false;
    return v;
  }

  /** True once when a mouse click happened; consumes it, keeping its point. */
  consumeClick() {
    const v = this.clickQueued;
    this.clickQueued = false;
    return v;
  }

  consumeEnter() {
    const v = this.enterQueued;
    this.enterQueued = false;
    return v;
  }

  consumeRestart() {
    const v = this.restartQueued;
    this.restartQueued = false;
    return v;
  }
}
