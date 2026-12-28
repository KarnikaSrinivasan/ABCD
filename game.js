const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const instructionsModal = document.getElementById("instructionsModal");
const gameHud = document.getElementById("gameHud");
const hudLevelLabel = document.getElementById("hudLevelLabel");
const hudRemainingSeeds = document.getElementById("hudRemainingSeeds");
const hudBorrowPoints = document.getElementById("hudBorrowPoints");
const hudSelectedObject = document.getElementById("hudSelectedObject");
const hudBorrowedProp = document.getElementById("hudBorrowedProp");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const tutorialBanner = document.getElementById("tutorialBanner");

const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const soundBtn = document.getElementById("soundBtn");
const menuBtn = document.getElementById("menuBtn");
const levelCompleteModal = document.getElementById("levelCompleteModal");
const completeTitle = document.getElementById("completeTitle");
const completeMessage = document.getElementById("completeMessage");
const completeScore = document.getElementById("completeScore");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const replayBtn = document.getElementById("replayBtn");
const completeMenuBtn = document.getElementById("completeMenuBtn");
const gameOverModal = document.getElementById("gameOverModal");
const retryBtn = document.getElementById("retryBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const levelButtons = document.querySelectorAll(".level-btn");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const MAX_SEED_SPEED = 210;
const MAX_BORROW_POINTS = 5;
const PLAY_AREA = {
  x: 72,
  y: 86,
  width: GAME_WIDTH - 144,
  height: GAME_HEIGHT - 134,
};

const GARDEN_SECTIONS = {
  nursery: {
    x: PLAY_AREA.x + 16,
    y: PLAY_AREA.y + 16,
    width: 150,
    height: PLAY_AREA.height - 32,
    label: "Seed Nursery",
  },
  courtyard: {
    x: PLAY_AREA.x + 182,
    y: PLAY_AREA.y + 16,
    width: PLAY_AREA.width - 364,
    height: PLAY_AREA.height - 32,
    label: "Magnet Courtyard",
  },
  plots: {
    x: PLAY_AREA.x + PLAY_AREA.width - 166,
    y: PLAY_AREA.y + 16,
    width: 150,
    height: PLAY_AREA.height - 32,
    label: "Destination Plots",
  },
};

const SEED_SLOTS = [
  { id: "sun", label: "Sun", color: "#ffd166", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 88 },
  { id: "berry", label: "Berry", color: "#ff758f", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 203 },
  { id: "mint", label: "Mint", color: "#74c69d", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 318 },
];

const DESTINATION_PLOTS = [
  { id: "sun", label: "Sun Plot", color: "#ffd166", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 88 },
  { id: "berry", label: "Berry Plot", color: "#ff758f", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 203 },
  { id: "mint", label: "Mint Plot", color: "#74c69d", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 318 },
];

const DECOR_FLOWERS = [
  { x: 34, y: 140, color: "#ffd166" },
  { x: 46, y: 260, color: "#ff8fab" },
  { x: 30, y: 390, color: "#a8dadc" },
  { x: GAME_WIDTH - 36, y: 155, color: "#ff8fab" },
  { x: GAME_WIDTH - 46, y: 295, color: "#ffd166" },
  { x: GAME_WIDTH - 32, y: 415, color: "#cdb4db" },
  { x: 180, y: GAME_HEIGHT - 22, color: "#ffd166" },
  { x: 480, y: GAME_HEIGHT - 20, color: "#ff8fab" },
  { x: 760, y: GAME_HEIGHT - 22, color: "#a8dadc" },
];

const DECOR_BUSHES = [
  { x: 34, y: 92, r: 22 },
  { x: GAME_WIDTH - 34, y: 92, r: 22 },
  { x: 36, y: GAME_HEIGHT - 34, r: 24 },
  { x: GAME_WIDTH - 36, y: GAME_HEIGHT - 34, r: 24 },
];

const gameState = {
  screen: "start", // "start" | "playing"
  selectedLevel: 1,
  unlockedLevels: { 1: true, 2: false },
  soundEnabled: true,
  borrowPoints: MAX_BORROW_POINTS,
  levelComplete: false,
  paused: false,
};

let seeds = [];
let plots = [];
let magnets = [];
let blockers = [];
let particles = [];
let borrowedProperty = null; // { mode, sourceId, sourceName }
let selectedObject = null; // { type: "magnet" | "seed", id }
let hoveredObject = null; // { type: "magnet" | "seed", id }
let draggingMagnet = null;
let hasDraggedMagnet = false;
let dragOffset = { x: 0, y: 0 };
let transferFeedback = "";
let transferFeedbackTimer = 0;

let audioCtx = null;
let musicInterval = null;
let lastSeedSoundTime = 0;
let lastTime = 0;

function ensureAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function startGardenMusic() {
  if (!gameState.soundEnabled || musicInterval) return;
  const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
  let step = 0;

  musicInterval = setInterval(() => {
    if (!gameState.soundEnabled || gameState.screen !== "playing" || gameState.paused) {
      return;
    }
    const ctxAudio = ensureAudioContext();
    if (!ctxAudio) return;

    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(notes[step % notes.length], ctxAudio.currentTime);
    gain.gain.setValueAtTime(0.025, ctxAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctxAudio.currentTime + 0.55);

    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start();
    osc.stop(ctxAudio.currentTime + 0.55);
    step += 1;
  }, 650);
}

function stopGardenMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

function playSeedMoveSound() {
  if (!gameState.soundEnabled) return;
  const now = performance.now();
  if (now - lastSeedSoundTime < 280) return;
  lastSeedSoundTime = now;
  playUiTone(340, 0.04);
}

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

function getMaxBorrowPoints() {
  return gameState.selectedLevel === 2 ? 3 : MAX_BORROW_POINTS;
}

function initSeeds() {
  const slots =
    gameState.selectedLevel === 2
      ? [
          { id: "sun", label: "Sun", color: "#ffd166", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 68 },
          { id: "berry", label: "Berry", color: "#ff758f", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 158 },
          { id: "mint", label: "Mint", color: "#74c69d", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 248 },
          { id: "coral", label: "Coral", color: "#f4a261", x: GARDEN_SECTIONS.nursery.x + 75, y: PLAY_AREA.y + 338 },
        ]
      : SEED_SLOTS;

  seeds = slots.map((slot) => ({
    id: slot.id,
    name: `${slot.label} Seed`,
    color: slot.color,
    x: slot.x,
    y: slot.y,
    vx: 0,
    vy: 0,
    radius: 15,
    friction: 0.92,
    placed: false,
  }));
}

function initPlots() {
  const basePlots =
    gameState.selectedLevel === 2
      ? [
          { id: "sun", label: "Sun Plot", color: "#ffd166", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 68 },
          { id: "berry", label: "Berry Plot", color: "#ff758f", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 158 },
          { id: "mint", label: "Mint Plot", color: "#74c69d", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 248 },
          { id: "coral", label: "Coral Plot", color: "#f4a261", x: GARDEN_SECTIONS.plots.x + 75, y: PLAY_AREA.y + 338 },
        ]
      : DESTINATION_PLOTS;

  plots = basePlots.map((plot) => ({
    ...plot,
    isMatched: false,
    mismatchTimer: 0,
  }));
}

function initMagnets() {
  const cx = GARDEN_SECTIONS.courtyard.x + GARDEN_SECTIONS.courtyard.width / 2;
  const cy = GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height / 2;

  borrowedProperty = null;

  // Level 1: Calm, beginner-friendly setup with 2 magnets and no moving obstacles
  if (gameState.selectedLevel === 1) {
    magnets = [
      {
        id: "m1",
        name: "North Magnet",
        x: cx - 70,
        y: cy - 75,
        radius: 18,
        range: 175,
        strength: 240,
        mode: "attract",
        originalMode: "attract",
        borrowed: false,
        transferredFrom: null,
      },
      {
        id: "m2",
        name: "South Magnet",
        x: cx + 70,
        y: cy + 75,
        radius: 18,
        range: 175,
        strength: 240,
        mode: "repel",
        originalMode: "repel",
        borrowed: false,
        transferredFrom: null,
      },
    ];
  } else {
    // Level 2: 3 magnets in a triangle formation with tighter borrow points
    magnets = [
      {
        id: "m1",
        name: "North Magnet",
        x: cx - 95,
        y: cy - 90,
        radius: 18,
        range: 180,
        strength: 250,
        mode: "attract",
        originalMode: "attract",
        borrowed: false,
        transferredFrom: null,
      },
      {
        id: "m2",
        name: "Center Magnet",
        x: cx + 10,
        y: cy,
        radius: 18,
        range: 175,
        strength: 250,
        mode: "repel",
        originalMode: "repel",
        borrowed: false,
        transferredFrom: null,
      },
      {
        id: "m3",
        name: "South Magnet",
        x: cx + 75,
        y: cy + 95,
        radius: 18,
        range: 180,
        strength: 250,
        mode: "attract",
        originalMode: "attract",
        borrowed: false,
        transferredFrom: null,
      },
      {
        id: "m4",
        name: "East Relay",
        x: cx + 150,
        y: cy - 60,
        radius: 18,
        range: 185,
        strength: 250,
        mode: null,
        originalMode: null,
        borrowed: false,
        transferredFrom: null,
      },
    ];
  }
}

function allSeedsPlaced() {
  return plots.length > 0 && plots.every((plot) => plot.isMatched);
}

function updateBorrowPointsUI() {
  if (hudBorrowPoints) {
    hudBorrowPoints.textContent = `Borrow Points: ${gameState.borrowPoints} / ${getMaxBorrowPoints()}`;
  }
}

function initBlockers() {
  if (gameState.selectedLevel !== 2) {
    blockers = [];
    return;
  }

  const cy = GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height / 2;
  const minY = GARDEN_SECTIONS.courtyard.y + 24;
  const maxY = GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height - 88;

  blockers = [
    {
      x: GARDEN_SECTIONS.courtyard.x + 125,
      y: cy - 32,
      width: 18,
      height: 64,
      vy: 75,
      minY,
      maxY,
    },
    {
      x: GARDEN_SECTIONS.courtyard.x + GARDEN_SECTIONS.courtyard.width - 143,
      y: cy - 32,
      width: 18,
      height: 64,
      vy: -75,
      minY,
      maxY,
    },
  ];
}

function updateHudInfo() {
  if (hudRemainingSeeds) {
    const remaining = seeds.filter((s) => !s.placed).length;
    hudRemainingSeeds.textContent = `Seeds Left: ${remaining}`;
  }
  if (hudBorrowPoints) {
    hudBorrowPoints.textContent = `Borrow: ${gameState.borrowPoints} / ${getMaxBorrowPoints()}`;
  }
  if (hudSelectedObject) {
    let selText = "None";
    if (selectedObject) {
      const list = selectedObject.type === "magnet" ? magnets : seeds;
      const obj = list.find((item) => item.id === selectedObject.id);
      if (obj) selText = obj.name;
    }
    hudSelectedObject.textContent = `Selected: ${selText}`;
  }
  if (hudBorrowedProp) {
    hudBorrowedProp.textContent = borrowedProperty
      ? `Borrowed: ${borrowedProperty.mode.toUpperCase()}`
      : "Borrowed: None";
  }
}

function startGame() {
  if (!gameState.unlockedLevels[gameState.selectedLevel]) return;
  playUiTone(640, 0.1);
  gameState.levelComplete = false;
  gameState.paused = false;
  if (pauseBtn) pauseBtn.textContent = "Pause";
  gameState.borrowPoints = getMaxBorrowPoints();
  initSeeds();
  initPlots();
  initMagnets();
  initBlockers();
  selectedObject = null;
  updateHudInfo();
  gameState.screen = "playing";
  startScreen.classList.add("hidden");
  instructionsModal.classList.add("hidden");
  if (levelCompleteModal) levelCompleteModal.classList.add("hidden");
  if (gameOverModal) gameOverModal.classList.add("hidden");
  particles = [];
  startGardenMusic();
  gameHud.classList.remove("hidden");
  if (tutorialBanner) {
    tutorialBanner.classList.toggle("hidden", gameState.selectedLevel !== 1);
  }
  hudLevelLabel.textContent =
    gameState.selectedLevel === 1
      ? "Level 1: Sunlit Courtyard"
      : "Level 2: Iron Greenhouse";
}

function returnToStartScreen() {
  playUiTone(420, 0.08);
  stopGardenMusic();
  gameState.screen = "start";
  gameHud.classList.add("hidden");
  if (tutorialBanner) tutorialBanner.classList.add("hidden");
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
    if (gameState.screen === "playing") startGardenMusic();
  } else {
    stopGardenMusic();
  }
});

menuBtn.addEventListener("click", returnToStartScreen);

if (pauseBtn) {
  pauseBtn.addEventListener("click", () => {
    if (gameState.screen !== "playing" || gameState.levelComplete) return;
    gameState.paused = !gameState.paused;
    pauseBtn.textContent = gameState.paused ? "Resume" : "Pause";
    playUiTone(gameState.paused ? 380 : 580, 0.07);
  });
}

if (restartBtn) {
  restartBtn.addEventListener("click", () => {
    if (gameState.screen !== "playing") return;
    startGame();
  });
}

if (retryBtn) {
  retryBtn.addEventListener("click", startGame);
}

if (gameOverMenuBtn) {
  gameOverMenuBtn.addEventListener("click", () => {
    if (gameOverModal) gameOverModal.classList.add("hidden");
    returnToStartScreen();
  });
}

if (nextLevelBtn) {
  nextLevelBtn.addEventListener("click", () => {
    if (gameState.unlockedLevels[2]) {
      gameState.selectedLevel = 2;
      updateLevelSelectionUI();
      startGame();
    }
  });
}

if (replayBtn) {
  replayBtn.addEventListener("click", startGame);
}

if (completeMenuBtn) {
  completeMenuBtn.addEventListener("click", () => {
    if (levelCompleteModal) levelCompleteModal.classList.add("hidden");
  if (gameOverModal) gameOverModal.classList.add("hidden");
    returnToStartScreen();
  });
}

function updateSeeds(dt) {
  const minX = PLAY_AREA.x + 18;
  const maxX = PLAY_AREA.x + PLAY_AREA.width - 18;
  const minY = PLAY_AREA.y + 18;
  const maxY = PLAY_AREA.y + PLAY_AREA.height - 18;

  seeds.forEach((seed) => {
    // Clamp velocity to prevent uncontrollable movement
    const speed = Math.hypot(seed.vx, seed.vy);
    if (speed > 55) {
      playSeedMoveSound();
    }
    if (speed > MAX_SEED_SPEED) {
      seed.vx = (seed.vx / speed) * MAX_SEED_SPEED;
      seed.vy = (seed.vy / speed) * MAX_SEED_SPEED;
    }

    seed.x += seed.vx * dt;
    seed.y += seed.vy * dt;

    // Simple damping/friction
    const damping = Math.pow(seed.friction, dt * 60);
    seed.vx *= damping;
    seed.vy *= damping;

    if (Math.abs(seed.vx) < 1) seed.vx = 0;
    if (Math.abs(seed.vy) < 1) seed.vy = 0;

    // Keep seeds inside the playing area with gentle bounce
    if (seed.x < minX) {
      seed.x = minX;
      seed.vx = Math.abs(seed.vx) * 0.5;
    } else if (seed.x > maxX) {
      seed.x = maxX;
      seed.vx = -Math.abs(seed.vx) * 0.5;
    }

    if (seed.y < minY) {
      seed.y = minY;
      seed.vy = Math.abs(seed.vy) * 0.5;
    } else if (seed.y > maxY) {
      seed.y = maxY;
      seed.vy = -Math.abs(seed.vy) * 0.5;
    }
  });
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 45 + Math.random() * 95;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 3 + Math.random() * 3,
      color,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
    });
  }
}

function updateParticles(dt) {
  particles = particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    return p.life > 0;
  });
}

function drawParticles() {
  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function checkPlotPlacements(dt) {
  plots.forEach((plot) => {
    if (plot.mismatchTimer > 0) {
      plot.mismatchTimer = Math.max(0, plot.mismatchTimer - dt);
    }

    if (plot.isMatched) return;

    seeds.forEach((seed) => {
      if (seed.placed) return;

      const dx = seed.x - plot.x;
      const dy = seed.y - plot.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 30) {
        if (seed.id === plot.id) {
          seed.x = plot.x;
          seed.y = plot.y;
          seed.vx = 0;
          seed.vy = 0;
          seed.placed = true;
          plot.isMatched = true;
          spawnParticles(plot.x, plot.y, plot.color, 18);
          playUiTone(780, 0.12);
        } else {
          // Reject non-matching seed with gentle pushback
          const angle = Math.atan2(dy, dx) || Math.PI;
          seed.vx = Math.cos(angle) * 110;
          seed.vy = Math.sin(angle) * 110;
          plot.mismatchTimer = 0.45;
          playUiTone(220, 0.08);
        }
      }
    });
  });
}

function returnBorrowedProperty() {
  if (!borrowedProperty) return;
  const source = magnets.find((m) => m.id === borrowedProperty.sourceId);
  if (source) {
    source.mode = borrowedProperty.mode;
    source.borrowed = false;
  }
  borrowedProperty = null;
  playUiTone(480, 0.08);
}

function reverseAllTransfers() {
  magnets.forEach((m) => {
    m.mode = m.originalMode;
    m.borrowed = false;
    m.transferredFrom = null;
  });
  borrowedProperty = null;
  playUiTone(440, 0.09);
}

function handleMagnetAction(magnet) {
  if (!magnet) return;
  if (!borrowedProperty) {
    if (magnet.mode && !magnet.borrowed) {
      if (gameState.borrowPoints <= 0) {
        transferFeedback = "No Borrow Points left! Restart level to reset.";
        transferFeedbackTimer = 2.0;
        playUiTone(200, 0.09);
        return;
      }
      gameState.borrowPoints -= 1;
      updateBorrowPointsUI();
      borrowedProperty = {
        mode: magnet.mode,
        sourceId: magnet.id,
        sourceName: magnet.name,
      };
      magnet.mode = null;
      magnet.borrowed = true;
      playUiTone(620, 0.08);
    }
  } else {
    if (magnet.id === borrowedProperty.sourceId) {
      returnBorrowedProperty();
      return;
    }

    // Prevent invalid transfer if target magnet already owns an active property
    if (magnet.mode && !magnet.borrowed) {
      transferFeedback = `Invalid transfer: ${magnet.name} already has ${magnet.mode.toUpperCase()}`;
      transferFeedbackTimer = 2.0;
      playUiTone(200, 0.09);
      return;
    }

    magnet.mode = borrowedProperty.mode;
    magnet.borrowed = false;
    magnet.transferredFrom = borrowedProperty.sourceName;
    transferFeedback = `Transferred ${borrowedProperty.mode.toUpperCase()} to ${magnet.name}`;
    transferFeedbackTimer = 1.8;
    borrowedProperty = null;
    playUiTone(740, 0.1);
  }
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!instructionsModal.classList.contains("hidden")) {
      instructionsModal.classList.add("hidden");
      playUiTone(440, 0.06);
      return;
    }
    if (gameState.screen === "playing" && borrowedProperty) {
      returnBorrowedProperty();
      return;
    }
  }

  if (gameState.screen !== "playing") return;

  if (event.key === "r" || event.key === "R") {
    if (borrowedProperty) {
      returnBorrowedProperty();
    } else {
      reverseAllTransfers();
    }
    return;
  }

  // Number shortcuts 1-4 for magnets
  if (["1", "2", "3", "4"].includes(event.key)) {
    const idx = Number(event.key) - 1;
    if (magnets[idx]) {
      selectedObject = { type: "magnet", id: magnets[idx].id };
      playUiTone(520, 0.05);
    }
    return;
  }

  // Arrow keys to navigate between magnets
  if (
    event.key === "ArrowLeft" ||
    event.key === "ArrowRight" ||
    event.key === "ArrowUp" ||
    event.key === "ArrowDown"
  ) {
    event.preventDefault();
    if (magnets.length === 0) return;
    const currentIdx =
      selectedObject && selectedObject.type === "magnet"
        ? magnets.findIndex((m) => m.id === selectedObject.id)
        : -1;
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + step + magnets.length) % magnets.length;
    selectedObject = { type: "magnet", id: magnets[nextIdx].id };
    playUiTone(500, 0.04);
    return;
  }

  // Enter to confirm borrow / transfer on selected magnet
  if (event.key === "Enter" && selectedObject && selectedObject.type === "magnet") {
    const magnet = magnets.find((m) => m.id === selectedObject.id);
    handleMagnetAction(magnet);
  }
});

function getCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * GAME_WIDTH) / rect.width,
    y: ((event.clientY - rect.top) * GAME_HEIGHT) / rect.height,
  };
}

function findObjectAt(x, y) {
  for (const magnet of magnets) {
    if (Math.hypot(x - magnet.x, y - magnet.y) <= magnet.radius + 8) {
      return { type: "magnet", item: magnet };
    }
  }
  for (const seed of seeds) {
    if (Math.hypot(x - seed.x, y - seed.y) <= seed.radius + 6) {
      return { type: "seed", item: seed };
    }
  }
  return null;
}

canvas.addEventListener("mousedown", (event) => {
  if (gameState.screen !== "playing" || gameState.paused || gameState.levelComplete) return;
  const { x, y } = getCanvasCoords(event);
  const hit = findObjectAt(x, y);
  if (hit && hit.type === "magnet") {
    draggingMagnet = hit.item;
    hasDraggedMagnet = false;
    dragOffset.x = x - draggingMagnet.x;
    dragOffset.y = y - draggingMagnet.y;
  }
});

canvas.addEventListener("mouseup", () => {
  draggingMagnet = null;
});

canvas.addEventListener("mousemove", (event) => {
  if (gameState.screen !== "playing") {
    canvas.style.cursor = "default";
    hoveredObject = null;
    draggingMagnet = null;
    return;
  }
  const { x, y } = getCanvasCoords(event);

  if (draggingMagnet) {
    const newX = x - dragOffset.x;
    const newY = y - dragOffset.y;
    if (Math.hypot(newX - draggingMagnet.x, newY - draggingMagnet.y) > 3) {
      hasDraggedMagnet = true;
    }
    const minX = GARDEN_SECTIONS.courtyard.x + draggingMagnet.radius;
    const maxX = GARDEN_SECTIONS.courtyard.x + GARDEN_SECTIONS.courtyard.width - draggingMagnet.radius;
    const minY = GARDEN_SECTIONS.courtyard.y + draggingMagnet.radius;
    const maxY = GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height - draggingMagnet.radius;

    draggingMagnet.x = Math.max(minX, Math.min(maxX, newX));
    draggingMagnet.y = Math.max(minY, Math.min(maxY, newY));
    canvas.style.cursor = "grabbing";
    return;
  }

  const hit = findObjectAt(x, y);
  hoveredObject = hit ? { type: hit.type, id: hit.item.id } : null;
  canvas.style.cursor = hit ? "pointer" : "default";
});

canvas.addEventListener("click", (event) => {
  if (gameState.screen !== "playing" || gameState.paused || gameState.levelComplete) return;
  if (hasDraggedMagnet) {
    hasDraggedMagnet = false;
    return;
  }

  const { x: clickX, y: clickY } = getCanvasCoords(event);
  const hit = findObjectAt(clickX, clickY);

  if (!hit) {
    selectedObject = null;
    return;
  }

  selectedObject = { type: hit.type, id: hit.item.id };

  if (hit.type === "seed") {
    playUiTone(520, 0.05);
    return;
  }

  const magnet = hit.item;
  handleMagnetAction(magnet);
});

function applyMagnetForces(dt) {
  seeds.forEach((seed) => {
    if (seed.placed) return;

    let fx = 0;
    let fy = 0;

    magnets.forEach((magnet) => {
      if (!magnet.mode || magnet.borrowed) return;

      const dx = magnet.x - seed.x;
      const dy = magnet.y - seed.y;
      const dist = Math.hypot(dx, dy);
      const minAttractDist = magnet.radius + seed.radius + 4;

      if (dist > magnet.range) return;

      if (magnet.mode === "attract" && dist <= minAttractDist) {
        seed.vx *= 0.85;
        seed.vy *= 0.85;
        return;
      }

      // Fallback direction if seed is exactly at magnet center
      const nx = dist > 0.001 ? dx / dist : 1;
      const ny = dist > 0.001 ? dy / dist : 0;
      const falloff = 1 - dist / magnet.range;
      const dir = magnet.mode === "attract" ? 1 : -1;
      const accel = magnet.strength * (0.45 + 0.55 * falloff) * dir;

      fx += nx * accel;
      fy += ny * accel;
    });

    seed.vx += fx * dt;
    seed.vy += fy * dt;
  });
}

function resolveSeedCollisions() {
  // Seed-to-seed collisions
  for (let i = 0; i < seeds.length; i++) {
    const a = seeds[i];
    if (a.placed) continue;

    for (let j = i + 1; j < seeds.length; j++) {
      const b = seeds[j];
      if (b.placed) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;

      if (dist > 0.001 && dist < minDist) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        // Gentle velocity exchange along collision normal
        const relVx = a.vx - b.vx;
        const relVy = a.vy - b.vy;
        const impact = relVx * nx + relVy * ny;
        if (impact > 0) {
          a.vx -= nx * impact * 0.6;
          a.vy -= ny * impact * 0.6;
          b.vx += nx * impact * 0.6;
          b.vy += ny * impact * 0.6;
        }
      }
    }

    // Seed-to-magnet core collision
    for (const magnet of magnets) {
      const dx = a.x - magnet.x;
      const dy = a.y - magnet.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + magnet.radius;

      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        a.x = magnet.x + nx * minDist;
        a.y = magnet.y + ny * minDist;
      }
    }
  }
}

function updateBlockers(dt) {
  blockers.forEach((b) => {
    b.y += b.vy * dt;
    if (b.y <= b.minY) {
      b.y = b.minY;
      b.vy = Math.abs(b.vy);
    } else if (b.y >= b.maxY) {
      b.y = b.maxY;
      b.vy = -Math.abs(b.vy);
    }
  });
}

function resolveBlockerCollisions() {
  if (blockers.length === 0) return;

  seeds.forEach((seed) => {
    if (seed.placed) return;

    blockers.forEach((b) => {
      const closestX = Math.max(b.x, Math.min(seed.x, b.x + b.width));
      const closestY = Math.max(b.y, Math.min(seed.y, b.y + b.height));
      const dx = seed.x - closestX;
      const dy = seed.y - closestY;
      const dist = Math.hypot(dx, dy);

      if (dist < seed.radius) {
        if (dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          seed.x = closestX + nx * seed.radius;
          seed.y = closestY + ny * seed.radius;

          const dot = seed.vx * nx + seed.vy * ny;
          if (dot < 0) {
            seed.vx -= 1.6 * dot * nx;
            seed.vy -= 1.6 * dot * ny;
          }
        } else {
          seed.x = b.x - seed.radius;
          seed.vx = -Math.abs(seed.vx || 60);
        }
      }
    });
  });
}

function update(dt) {
  if (transferFeedbackTimer > 0) {
    transferFeedbackTimer = Math.max(0, transferFeedbackTimer - dt);
    if (transferFeedbackTimer === 0) transferFeedback = "";
  }

  if (gameState.screen === "playing" && !gameState.levelComplete && !gameState.paused) {
    updateParticles(dt);
    updateBlockers(dt);
    applyMagnetForces(dt);
    updateSeeds(dt);
    resolveSeedCollisions();
    resolveBlockerCollisions();
    checkPlotPlacements(dt);
    updateHudInfo();

    if (allSeedsPlaced()) {
      gameState.levelComplete = true;
      const cx = GARDEN_SECTIONS.courtyard.x + GARDEN_SECTIONS.courtyard.width / 2;
      const cy = GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height / 2;
      spawnParticles(cx, cy, "#ffd166", 28);
      spawnParticles(cx - 80, cy - 40, "#74c69d", 20);
      spawnParticles(cx + 80, cy + 40, "#ff758f", 20);
      if (gameState.selectedLevel === 1) {
        gameState.unlockedLevels[2] = true;
        updateLevelSelectionUI();
      }
      playUiTone(880, 0.18);
      if (levelCompleteModal) {
        const score = 300 + gameState.borrowPoints * 50;
        completeTitle.textContent = `Level ${gameState.selectedLevel} Complete!`;
        completeMessage.textContent =
          gameState.selectedLevel === 1
            ? "All seeds reached their matching garden plots. Level 2 is now unlocked!"
            : "You mastered the Iron Greenhouse!";
        if (completeScore) {
          completeScore.textContent = `Score: ${score}`;
        }
        nextLevelBtn.classList.toggle("hidden", gameState.selectedLevel !== 1);
        levelCompleteModal.classList.remove("hidden");
      }
    } else if (
      gameState.borrowPoints === 0 &&
      !borrowedProperty &&
      seeds.every((s) => s.placed || (Math.abs(s.vx) < 2 && Math.abs(s.vy) < 2))
    ) {
      gameState.levelComplete = true;
      playUiTone(220, 0.2);
      if (gameOverModal) {
        gameOverModal.classList.remove("hidden");
      }
    }
  }
}

function drawBackground() {
  // Outer lush grass base
  const grassGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  grassGrad.addColorStop(0, "#2b593f");
  grassGrad.addColorStop(1, "#1e422e");
  ctx.fillStyle = grassGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Subtle sunlit top strip (sky/canopy glow)
  const canopy = ctx.createLinearGradient(0, 0, 0, 74);
  canopy.addColorStop(0, "#3b7553");
  canopy.addColorStop(1, "rgba(43, 89, 63, 0)");
  ctx.fillStyle = canopy;
  ctx.fillRect(0, 0, GAME_WIDTH, 74);

  // Top garden fence posts (background decoration)
  ctx.fillStyle = "#5c432d";
  for (let x = 24; x < GAME_WIDTH; x += 44) {
    ctx.fillRect(x, 54, 10, 26);
    ctx.fillStyle = "#73553b";
    ctx.fillRect(x + 1, 52, 8, 6);
    ctx.fillStyle = "#5c432d";
  }
  ctx.fillStyle = "#6b4f35";
  ctx.fillRect(16, 63, GAME_WIDTH - 32, 6);

  // Wooden garden border around the playing area
  const borderPad = 10;
  ctx.fillStyle = "#5c4028";
  ctx.beginPath();
  ctx.roundRect(
    PLAY_AREA.x - borderPad,
    PLAY_AREA.y - borderPad,
    PLAY_AREA.width + borderPad * 2,
    PLAY_AREA.height + borderPad * 2,
    14
  );
  ctx.fill();

  ctx.strokeStyle = "#845e3c";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Rich soil playing area
  const soilGrad = ctx.createLinearGradient(
    0,
    PLAY_AREA.y,
    0,
    PLAY_AREA.y + PLAY_AREA.height
  );
  soilGrad.addColorStop(0, "#3e2c20");
  soilGrad.addColorStop(1, "#2f2118");
  ctx.fillStyle = soilGrad;
  ctx.beginPath();
  ctx.roundRect(PLAY_AREA.x, PLAY_AREA.y, PLAY_AREA.width, PLAY_AREA.height, 8);
  ctx.fill();

  // Subtle garden soil furrows / grid inside playing area
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(PLAY_AREA.x, PLAY_AREA.y, PLAY_AREA.width, PLAY_AREA.height, 8);
  ctx.clip();

  ctx.strokeStyle = "rgba(255, 235, 205, 0.05)";
  ctx.lineWidth = 1;
  const tileSize = 48;
  for (let x = PLAY_AREA.x + tileSize; x < PLAY_AREA.x + PLAY_AREA.width; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, PLAY_AREA.y);
    ctx.lineTo(x, PLAY_AREA.y + PLAY_AREA.height);
    ctx.stroke();
  }
  for (let y = PLAY_AREA.y + tileSize; y < PLAY_AREA.y + PLAY_AREA.height; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(PLAY_AREA.x, y);
    ctx.lineTo(PLAY_AREA.x + PLAY_AREA.width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Corner bushes
  DECOR_BUSHES.forEach(({ x, y, r }) => {
    ctx.fillStyle = "#1b3b28";
    ctx.beginPath();
    ctx.arc(x, y + 3, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#3c7a52";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#52996a";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  });

  // Perimeter flowers
  DECOR_FLOWERS.forEach(({ x, y, color }) => {
    ctx.fillStyle = "#2d6a4f";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawGardenLayout() {
  // Section dividers & subtle zone panels
  Object.values(GARDEN_SECTIONS).forEach((sec) => {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    ctx.strokeStyle = "rgba(216, 243, 220, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sec.x, sec.y, sec.width, sec.height, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(216, 243, 220, 0.55)";
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(sec.label.toUpperCase(), sec.x + sec.width / 2, sec.y + 18);
    ctx.restore();
  });

  // Seed starting positions (left section)
  SEED_SLOTS.forEach((slot) => {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = slot.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(233, 242, 230, 0.78)";
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(slot.label, slot.x, slot.y + 38);
    ctx.restore();
  });

  // Matching destination plots (right section)
  const activePlots = plots.length > 0 ? plots : DESTINATION_PLOTS;
  activePlots.forEach((plot) => {
    ctx.save();
    const isMismatch = Boolean(plot.mismatchTimer && plot.mismatchTimer > 0);
    const isMatched = Boolean(plot.isMatched);

    ctx.fillStyle = isMismatch
      ? "rgba(230, 57, 70, 0.35)"
      : isMatched
      ? "rgba(82, 183, 136, 0.28)"
      : "rgba(24, 42, 30, 0.65)";
    ctx.strokeStyle = isMismatch ? "#e63946" : plot.color;
    ctx.lineWidth = isMatched ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.roundRect(plot.x - 28, plot.y - 22, 56, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = plot.color;
    ctx.globalAlpha = isMatched ? 0.38 : 0.22;
    ctx.beginPath();
    ctx.roundRect(plot.x - 22, plot.y - 16, 44, 32, 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isMatched) {
      ctx.fillStyle = "#d8f3dc";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✓", plot.x + 20, plot.y - 10);
    }

    ctx.fillStyle = "rgba(233, 242, 230, 0.82)";
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(plot.label, plot.x, plot.y + 36);
    ctx.restore();
  });
}

function drawPlayingPlaceholder() {
  if (gameState.screen !== "playing") return;

  const placedCount = plots.filter((p) => p.isMatched).length;
  const cx = GARDEN_SECTIONS.courtyard.x + GARDEN_SECTIONS.courtyard.width / 2;

  ctx.save();
  ctx.fillStyle = "rgba(216, 243, 220, 0.85)";
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";

  const borrowStatus = transferFeedback
    ? transferFeedback
    : borrowedProperty
    ? `Holding: ${borrowedProperty.mode.toUpperCase()} (from ${borrowedProperty.sourceName}) — Click a magnet to transfer or press R to return`
    : "Click a magnet to borrow its property | Press R to reset transfers";

  ctx.fillText(
    borrowStatus,
    cx,
    GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height - 30
  );

  ctx.fillStyle = "rgba(216, 243, 220, 0.72)";
  ctx.fillText(
    `Placed Seeds: ${placedCount} / ${plots.length}`,
    cx,
    GARDEN_SECTIONS.courtyard.y + GARDEN_SECTIONS.courtyard.height - 12
  );
  ctx.restore();
}

function drawSeeds() {
  if (gameState.screen !== "playing") return;

  seeds.forEach((seed) => {
    ctx.save();

    // Soft drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(seed.x, seed.y + seed.radius - 2, seed.radius * 0.9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer highlight ring
    ctx.fillStyle = seed.color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(seed.x, seed.y, seed.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Unique inner emblem per seed identity
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    if (seed.id === "sun") {
      ctx.beginPath();
      ctx.arc(seed.x, seed.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (seed.id === "berry") {
      ctx.beginPath();
      ctx.arc(seed.x - 4, seed.y - 2, 3, 0, Math.PI * 2);
      ctx.arc(seed.x + 4, seed.y + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Mint twin-leaf mark
      ctx.beginPath();
      ctx.ellipse(seed.x - 3, seed.y, 4, 2.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(seed.x + 3, seed.y, 4, 2.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clear seed label
    ctx.fillStyle = "#f0faf2";
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(seed.name, seed.x, seed.y - seed.radius - 6);

    ctx.restore();
  });
}

function drawMagnets() {
  if (gameState.screen !== "playing") return;

  magnets.forEach((magnet) => {
    const isBorrowed = magnet.borrowed || !magnet.mode;
    const isAttract = magnet.mode === "attract";
    const mainColor = isBorrowed
      ? "#6c757d"
      : isAttract
      ? "#4cc9f0"
      : "#f77f00";
    const ringColor = isBorrowed
      ? "rgba(108, 117, 125, 0.14)"
      : isAttract
      ? "rgba(76, 201, 240, 0.2)"
      : "rgba(247, 127, 0, 0.2)";

    ctx.save();

    // Magnetic field range ring
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(magnet.x, magnet.y, magnet.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Magnet body
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(magnet.x, magnet.y, magnet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Polarity symbol
    ctx.fillStyle = "#0b1912";
    ctx.font = "800 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isBorrowed ? "∅" : isAttract ? "+" : "−", magnet.x, magnet.y + 1);

    // Current magnet properties label
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f0faf2";
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    const statusText = isBorrowed ? "BORROWED" : magnet.mode.toUpperCase();
    ctx.fillText(
      `${magnet.name}: ${statusText}`,
      magnet.x,
      magnet.y - magnet.radius - 8
    );

    ctx.fillStyle = "rgba(216, 243, 220, 0.72)";
    ctx.font = "500 10px 'Segoe UI', sans-serif";
    const ownerInfo = isBorrowed
      ? "Owner: None (Borrowed)"
      : magnet.transferredFrom
      ? `Owner: ${magnet.name} (from ${magnet.transferredFrom})`
      : `Owner: ${magnet.name}`;
    ctx.fillText(ownerInfo, magnet.x, magnet.y + magnet.radius + 14);

    ctx.restore();
  });
}

function drawSelectionIndicators() {
  if (gameState.screen !== "playing") return;

  const drawRing = (x, y, radius, color, dashed) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 2 : 3;
    if (dashed) ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  if (hoveredObject) {
    const list = hoveredObject.type === "magnet" ? magnets : seeds;
    const obj = list.find((item) => item.id === hoveredObject.id);
    if (obj) {
      drawRing(obj.x, obj.y, obj.radius + 6, "rgba(255, 255, 255, 0.55)", true);
    }
  }

  if (selectedObject) {
    const list = selectedObject.type === "magnet" ? magnets : seeds;
    const obj = list.find((item) => item.id === selectedObject.id);
    if (obj) {
      drawRing(obj.x, obj.y, obj.radius + 9, "#ffd166", false);
    }
  }
}

function drawBlockers() {
  if (gameState.screen !== "playing" || blockers.length === 0) return;

  blockers.forEach((b) => {
    ctx.save();
    ctx.fillStyle = "#5c4028";
    ctx.strokeStyle = "#a47148";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.width, b.height, 6);
    ctx.fill();
    ctx.stroke();

    // Subtle stone/wood grain stripe
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(b.x + 4, b.y + 8, 3, b.height - 16);
    ctx.restore();
  });
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawGardenLayout();
  drawBlockers();
  drawMagnets();
  drawSeeds();
  drawParticles();
  drawSelectionIndicators();
  drawPlayingPlaceholder();

  if (gameState.screen === "playing" && gameState.paused) {
    ctx.save();
    ctx.fillStyle = "rgba(12, 24, 18, 0.55)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.fillStyle = "#f0faf2";
    ctx.font = "700 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", GAME_WIDTH / 2, GAME_HEIGHT / 2);
    ctx.restore();
  }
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
