/* Simple Pong game: left paddle (player) controlled by mouse and arrow keys,
   right paddle is computer. Ball bounces, scoreboard updates. */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const leftScoreEl = document.getElementById('leftScore');
const rightScoreEl = document.getElementById('rightScore');
const restartBtn = document.getElementById('restartBtn');

const W = canvas.width;
const H = canvas.height;

// Game objects dimensions
const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 100;
const BALL_RADIUS = 8;

// Player (left) paddle
const player = {
  x: 20,
  y: H/2 - PADDLE_HEIGHT/2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  speed: 6,
  dy: 0
};

// Computer (right) paddle
const comp = {
  x: W - 20 - PADDLE_WIDTH,
  y: H/2 - PADDLE_HEIGHT/2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  speed: 4
};

// Ball
let ball = {
  x: W/2,
  y: H/2,
  vx: 6 * (Math.random() < 0.5 ? 1 : -1),
  vy: (Math.random() * 4 - 2),
  radius: BALL_RADIUS,
  speedIncrement: 0.5,
  maxSpeed: 18
};

// Scores
let leftScore = 0;
let rightScore = 0;

// Input state
const keys = { ArrowUp: false, ArrowDown: false };

// Mouse control - map canvas coordinates
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const mouseY = (e.clientY - rect.top) * scaleY;
  // center paddle on mouse Y
  player.y = clamp(mouseY - player.height/2, 0, H - player.height);
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    keys[e.code] = true;
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    keys[e.code] = false;
    e.preventDefault();
  }
});

restartBtn.addEventListener('click', () => restartGame());

// Helpers
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function resetBall(toRight = Math.random() < 0.5) {
  ball.x = W/2;
  ball.y = H/2;
  const angle = (Math.random() * 0.6 - 0.3); // small vertical angle
  const baseSpeed = 6;
  ball.vx = (toRight ? 1 : -1) * baseSpeed;
  ball.vy = angle * baseSpeed;
}

function restartGame() {
  leftScore = 0;
  rightScore = 0;
  updateScoreboard();
  resetBall(Math.random() < 0.5);
}

// Collision detection between circle and rectangle
function circleRectCollision(cx, cy, r, rx, ry, rw, rh) {
  // Find closest point to circle within rect
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx*dx + dy*dy) <= (r*r);
}

function update(dt) {
  // Player paddle by keys
  if (keys.ArrowUp) player.y -= player.speed;
  if (keys.ArrowDown) player.y += player.speed;
  player.y = clamp(player.y, 0, H - player.height);

  // Computer AI: move toward ball with limited speed
  const compCenter = comp.y + comp.height/2;
  const target = ball.y;
  if (Math.abs(compCenter - target) > 8) {
    comp.y += (compCenter < target) ? comp.speed : -comp.speed;
  }
  comp.y = clamp(comp.y, 0, H - comp.height);

  // Move ball
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top / bottom collision
  if (ball.y - ball.radius <= 0) {
    ball.y = ball.radius;
    ball.vy = -ball.vy;
  } else if (ball.y + ball.radius >= H) {
    ball.y = H - ball.radius;
    ball.vy = -ball.vy;
  }

  // Left paddle collision
  if (ball.vx < 0 && circleRectCollision(ball.x, ball.y, ball.radius,
      player.x, player.y, player.width, player.height)) {
    // reflect and add some vertical velocity based on hit offset
    const relativeIntersectY = (player.y + player.height/2) - ball.y;
    const normalized = (relativeIntersectY / (player.height/2)); // -1 .. 1
    const bounceAngle = normalized * (Math.PI / 4); // max 45deg
    const speed = Math.min(Math.hypot(ball.vx, ball.vy) + ball.speedIncrement, ball.maxSpeed);
    ball.vx = Math.abs(Math.cos(bounceAngle)) * speed; // to right
    ball.vy = -Math.sin(bounceAngle) * speed;
    // nudge ball outside paddle to avoid sticking
    ball.x = player.x + player.width + ball.radius + 0.5;
  }

  // Right paddle collision
  if (ball.vx > 0 && circleRectCollision(ball.x, ball.y, ball.radius,
      comp.x, comp.y, comp.width, comp.height)) {
    const relativeIntersectY = (comp.y + comp.height/2) - ball.y;
    const normalized = (relativeIntersectY / (comp.height/2));
    const bounceAngle = normalized * (Math.PI / 4);
    const speed = Math.min(Math.hypot(ball.vx, ball.vy) + ball.speedIncrement, ball.maxSpeed);
    ball.vx = -Math.abs(Math.cos(bounceAngle)) * speed; // to left
    ball.vy = -Math.sin(bounceAngle) * speed;
    ball.x = comp.x - ball.radius - 0.5;
  }

  // Score: ball past left or right edge
  if (ball.x - ball.radius <= 0) {
    // right player scores
    rightScore++;
    updateScoreboard();
    resetBall(true);
  } else if (ball.x + ball.radius >= W) {
    // left player scores
    leftScore++;
    updateScoreboard();
    resetBall(false);
  }
}

function updateScoreboard() {
  leftScoreEl.textContent = leftScore;
  rightScoreEl.textContent = rightScore;
}

function drawNet() {
  ctx.save();
  ctx.fillStyle = '#2f3b52';
  const dash = 14;
  const gap = 10;
  const x = W/2 - 1;
  for (let y = 10; y < H - 10; y += dash + gap) {
    ctx.fillRect(x, y, 2, dash);
  }
  ctx.restore();
}

function render() {
  // clear
  ctx.clearRect(0, 0, W, H);

  // background subtle grid
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.fillRect(0, 0, W, H);

  // draw net
  drawNet();

  // paddles
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, player.x, player.y, player.width, player.height, 6, true, false);
  roundRect(ctx, comp.x, comp.y, comp.width, comp.height, 6, true, false);

  // ball
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdd57';
  ctx.fill();

  // small glow
  ctx.beginPath();
  const grad = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 2, ball.x, ball.y, 30);
  grad.addColorStop(0, 'rgba(255,221,87,0.18)');
  grad.addColorStop(1, 'rgba(255,221,87,0)');
  ctx.fillStyle = grad;
  ctx.arc(ball.x, ball.y, 30, 0, Math.PI * 2);
  ctx.fill();
}

// utility to draw rounded rectangles
function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  if (typeof r === 'undefined') r = 5;
  if (typeof r === 'number') r = {tl: r, tr: r, br: r, bl: r};
  ctx.beginPath();
  ctx.moveTo(x + r.tl, y);
  ctx.lineTo(x + w - r.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
  ctx.lineTo(x + w, y + h - r.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
  ctx.lineTo(x + r.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
  ctx.lineTo(x, y + r.tl);
  ctx.quadraticCurveTo(x, y, x + r.tl, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

// Game loop
let last = performance.now();
function loop(now) {
  const dt = (now - last) / 1000;
  last = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// initialize
updateScoreboard();
resetBall(Math.random() < 0.5);
requestAnimationFrame(loop);