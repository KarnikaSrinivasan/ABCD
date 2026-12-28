const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const instructionsModal = document.getElementById("instructionsModal");
const gameHud = document.getElementById("gameHud");
const hudLevelLabel = document.getElementById("hudLevelLabel");

const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const soundBtn = document.getElementById("soundBtn");
const menuBtn = document.getElementById("menuBtn");
const levelButtons = document.querySelectorAll(".level-btn");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const GROUND_Y = Math.floor(GAME_HEIGHT * 0.72);

const gameState = {
  screen: "start", // "start" | "playing"
  selectedLevel: 1,
  unlockedLevels: { 1: true, 2: false },
  soundEnabled: true,
};

let audioCtx = null;
let lastTime = 0;

function playUiTone(freq = 520, duration = 0.08) {
  if (!gameState.soundEnabled) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function updateLevelSelectionUI() {
  levelButtons.forEach((btn) => {
    const level = Number(btn.dataset.level);
    const isUnlocked = Boolean(gameState.unlockedLevels[level]);
    btn.disabled = !isUnlocked;
    btn.setAttribute("aria-disabled", String(!isUnlocked));
    btn.classList.toggle("locked", !isUnlocked);
    btn.classList.toggle("active", isUnlocked && gameState.selectedLevel === level);
  });
}

function startGame() {
  if (!gameState.unlockedLevels[gameState.selectedLevel]) return;
  playUiTone(640, 0.1);
  gameState.screen = "playing";
  startScreen.classList.add("hidden");
  instructionsModal.classList.add("hidden");
  gameHud.classList.remove("hidden");
  hudLevelLabel.textContent =
    gameState.selectedLevel === 1
      ? "Level 1: Sunlit Courtyard"
      : "Level 2: Iron Greenhouse";
}

function returnToStartScreen() {
  playUiTone(420, 0.08);
  gameState.screen = "start";
  gameHud.classList.add("hidden");
  startScreen.classList.remove("hidden");
}

levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const level = Number(btn.dataset.level);
    if (!gameState.unlockedLevels[level]) return;
    gameState.selectedLevel = level;
    updateLevelSelectionUI();
    playUiTone(540, 0.06);
  });
});

playBtn.addEventListener("click", startGame);

instructionsBtn.addEventListener("click", () => {
  playUiTone(500, 0.06);
  instructionsModal.classList.remove("hidden");
});

closeInstructionsBtn.addEventListener("click", () => {
  playUiTone(440, 0.06);
  instructionsModal.classList.add("hidden");
});

soundBtn.addEventListener("click", () => {
  gameState.soundEnabled = !gameState.soundEnabled;
  soundBtn.textContent = gameState.soundEnabled ? "Sound: ON" : "Sound: OFF";
  soundBtn.setAttribute("aria-pressed", String(gameState.soundEnabled));
  if (gameState.soundEnabled) {
    playUiTone(600, 0.07);
  }
});

menuBtn.addEventListener("click", returnToStartScreen);

function update(dt) {
  void dt;
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#1c3329");
  sky.addColorStop(1, "#2f5741");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y);

  ctx.fillStyle = "#234030";
  ctx.fillRect(0, GROUND_Y - 18, GAME_WIDTH, 18);

  ctx.fillStyle = "#3b6e4c";
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 14);

  ctx.fillStyle = "#2b4232";
  ctx.fillRect(0, GROUND_Y + 14, GAME_WIDTH, GAME_HEIGHT - (GROUND_Y + 14));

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

function drawPlayingPlaceholder() {
  if (gameState.screen !== "playing") return;

  ctx.save();
  ctx.fillStyle = "rgba(216, 243, 220, 0.85)";
  ctx.font = "700 20px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `Level ${gameState.selectedLevel} — Garden Arena`,
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2 - 12
  );

  ctx.fillStyle = "rgba(216, 243, 220, 0.55)";
  ctx.font = "500 13px 'Segoe UI', sans-serif";
  ctx.fillText("Ready for gameplay entities in the next phase", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 14);
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawPlayingPlaceholder();
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

updateLevelSelectionUI();
requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
