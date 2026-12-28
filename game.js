const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const GROUND_Y = Math.floor(GAME_HEIGHT * 0.72);

let lastTime = 0;

function update(dt) {
  // Phase 1: Single-screen 2D environment ready for gameplay entities.
  void dt;
}

function drawBackground() {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#1c3329");
  sky.addColorStop(1, "#2f5741");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y);

  // Subtle garden fence / horizon strip
  ctx.fillStyle = "#234030";
  ctx.fillRect(0, GROUND_Y - 18, GAME_WIDTH, 18);

  // Garden soil & grass
  ctx.fillStyle = "#3b6e4c";
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 14);

  ctx.fillStyle = "#2b4232";
  ctx.fillRect(0, GROUND_Y + 14, GAME_WIDTH, GAME_HEIGHT - (GROUND_Y + 14));

  // Subtle 2D garden grid
  ctx.strokeStyle = "rgba(216, 243, 220, 0.06)";
  ctx.lineWidth = 1;
  const tileSize = 48;

  for (let x = tileSize; x < GAME_WIDTH; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }

  for (let y = tileSize; y < GAME_HEIGHT; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }
}

function drawEnvironmentDetails() {
  // Title watermark inside the 2D canvas
  ctx.save();
  ctx.fillStyle = "rgba(216, 243, 220, 0.85)";
  ctx.font = "700 22px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BORROW MAGNET GARDENS", GAME_WIDTH / 2, 48);

  ctx.fillStyle = "rgba(216, 243, 220, 0.55)";
  ctx.font = "500 13px 'Segoe UI', sans-serif";
  ctx.fillText("Phase 1 — 2D Single-Screen Environment Ready", GAME_WIDTH / 2, 72);
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawEnvironmentDetails();
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
