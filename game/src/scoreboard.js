// Scoreboard and clock: the bar across the top of the screen with both
// team names, the score, the match clock and a small state line.

export const MATCH_SECONDS = 180; // a 3-minute match

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/** Draw the scoreboard bar. state is 'title' | 'playing' | 'goal' | 'fulltime'. */
export function drawScoreboard(ctx, score, clockSeconds, state, message) {
  const W = 960;
  ctx.save();
  // Bar.
  ctx.fillStyle = 'rgba(10, 26, 16, 0.88)';
  ctx.fillRect(0, 0, W, 50);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 49, W, 1);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';

  // Ember Foxes (left, red) — score — clock — score — Tide Sharks (right, blue).
  ctx.fillStyle = '#ff6b4a';
  ctx.textAlign = 'right';
  ctx.fillText('EMBER FOXES', 330, 25);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${score.foxes}  -  ${score.sharks}`, 480, 25);
  ctx.fillStyle = '#7fd4ff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('TIDE SHARKS', 630, 25);

  // Clock chip on the right.
  const clock = formatClock(clockSeconds);
  ctx.font = 'bold 20px system-ui, sans-serif';
  const chipW = 92;
  ctx.fillStyle = clockSeconds <= 30 && state === 'playing' ? '#c0392b' : 'rgba(255,255,255,0.16)';
  roundRect(ctx, W - chipW - 16, 10, chipW, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(clock, W - chipW / 2 - 16, 26);

  // State line on the left.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px system-ui, sans-serif';
  const label =
    state === 'title' ? 'KICK-OFF SOON' : state === 'goal' ? 'GOAL!' : state === 'fulltime' ? 'FULL TIME' : message || '3:00 MATCH';
  ctx.fillText(label, 16, 26);
  ctx.restore();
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
