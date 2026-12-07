// Pitch geometry and pitch painting for Pocket Soccer.
// Everything is drawn with plain canvas shapes: mown grass stripes, white
// markings, penalty boxes, the centre circle and the two goals.

export const PITCH = {
  width: 960,
  height: 600,
  // Playing area inside the touchlines (the canvas has a margin for the goals).
  left: 40,
  top: 50,
  right: 920,
  bottom: 550,
  goalTop: 250,
  goalBottom: 350,
  goalDepth: 28,
};

export const PITCH_W = PITCH.right - PITCH.left;
export const PITCH_H = PITCH.bottom - PITCH.top;

const GRASS_A = '#3da33d';
const GRASS_B = '#359236';
const LINE = 'rgba(255,255,255,0.92)';

function stripeGrass(ctx) {
  const stripes = 10;
  const w = PITCH_W / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? GRASS_A : GRASS_B;
    ctx.fillRect(PITCH.left + i * w, PITCH.top, w + 1, PITCH_H);
  }
}

function outline(ctx) {
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH_W, PITCH_H);
}

function halfwayLineAndCircle(ctx) {
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(cx, PITCH.top);
  ctx.lineTo(cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
}

function penaltyAreas(ctx) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = LINE;
  // Left box (Tide Sharks defend this end) and right box (Ember Foxes defend).
  ctx.strokeRect(PITCH.left, 170, 120, 260);
  ctx.strokeRect(PITCH.right - 120, 170, 120, 260);
  // Six-yard boxes.
  ctx.strokeRect(PITCH.left, 230, 46, 140);
  ctx.strokeRect(PITCH.right - 46, 230, 46, 140);
  // Penalty spots.
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(PITCH.left + 84, 300, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.right - 84, 300, 4, 0, Math.PI * 2);
  ctx.fill();
  // Corner arcs.
  const corners = [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ];
  for (const [x, y, a0] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 16, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function goals(ctx) {
  // Net boxes drawn just outside each goal line.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(PITCH.left - PITCH.goalDepth, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
  ctx.fillRect(PITCH.right, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
  // Net mesh.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  for (let y = PITCH.goalTop; y <= PITCH.goalBottom; y += 12) {
    ctx.beginPath();
    ctx.moveTo(PITCH.left - PITCH.goalDepth, y);
    ctx.lineTo(PITCH.left, y);
    ctx.moveTo(PITCH.right, y);
    ctx.lineTo(PITCH.right + PITCH.goalDepth, y);
    ctx.stroke();
  }
  // Goal posts.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(PITCH.left - 3, PITCH.goalTop - 4, 6, 8);
  ctx.fillRect(PITCH.left - 3, PITCH.goalBottom - 4, 6, 8);
  ctx.fillRect(PITCH.right - 3, PITCH.goalTop - 4, 6, 8);
  ctx.fillRect(PITCH.right - 3, PITCH.goalBottom - 4, 6, 8);
}

/** Paint the whole pitch (grass, lines, boxes, goals) onto ctx. */
export function drawPitch(ctx) {
  // Apron around the pitch.
  ctx.fillStyle = '#2c7a2e';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  stripeGrass(ctx);
  outline(ctx);
  halfwayLineAndCircle(ctx);
  penaltyAreas(ctx);
  goals(ctx);
}
