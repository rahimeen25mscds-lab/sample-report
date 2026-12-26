// ============================================================
// Memory Landmark - HTML5 Canvas & JavaScript Foundation
// ============================================================

// 1. Canvas Setup & Dimensions
const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 640;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = CANVAS_WIDTH * dpr;
  canvas.height = CANVAS_HEIGHT * dpr;
  canvas.style.aspectRatio = `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

setupCanvas();
window.addEventListener("resize", setupCanvas);

// 2. Game State Constants & Variables
const GAME_STATES = {
  TITLE: "title",
  MEMORIZE: "memorize",
  PLAYING: "playing",
  PAUSED: "paused",
  GAME_OVER: "gameOver",
};

const gameState = {
  phase: GAME_STATES.TITLE,
  score: 0,
  level: 1,
  lives: 3,
  streak: 0,
  timer: 0,
  elapsedTime: 0,
  landmarks: [],
  targetSequence: [],
  playerSequence: [],
  marker: {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    speed: 260,
    radius: 10,
  },
  message: "",
};

// 3. Input State (Keyboard & Mouse)
const input = {
  keys: new Set(),
  justPressed: new Set(),
  mouse: {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    isDown: false,
    justClicked: false,
  },
};

function getCanvasMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

// Keyboard listeners
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  if (!input.keys.has(key)) {
    input.justPressed.add(key);
  }
  input.keys.add(key);
});

window.addEventListener("keyup", (event) => {
  input.keys.delete(event.key.toLowerCase());
});

// Mouse listeners
canvas.addEventListener("mousemove", (event) => {
  const pos = getCanvasMousePosition(event);
  input.mouse.x = pos.x;
  input.mouse.y = pos.y;
});

canvas.addEventListener("mousedown", (event) => {
  const pos = getCanvasMousePosition(event);
  input.mouse.x = pos.x;
  input.mouse.y = pos.y;
  input.mouse.isDown = true;
  input.mouse.justClicked = true;
});

window.addEventListener("mouseup", () => {
  input.mouse.isDown = false;
});

function clearFrameInputs() {
  input.justPressed.clear();
  input.mouse.justClicked = false;
}

// 4. Helper Functions
function resetGame() {
  gameState.phase = GAME_STATES.MEMORIZE;
  gameState.score = 0;
  gameState.level = 1;
  gameState.lives = 3;
  gameState.streak = 0;
  gameState.timer = 0;
  gameState.playerSequence = [];
  gameState.marker.x = CANVAS_WIDTH / 2;
  gameState.marker.y = CANVAS_HEIGHT / 2;
  gameState.message = "Memorize the landmarks!";
}

function togglePause() {
  if (gameState.phase === GAME_STATES.PLAYING || gameState.phase === GAME_STATES.MEMORIZE) {
    gameState.phase = GAME_STATES.PAUSED;
  } else if (gameState.phase === GAME_STATES.PAUSED) {
    gameState.phase = GAME_STATES.PLAYING;
  }
}

// 5. Update Logic
function update(dt) {
  gameState.elapsedTime += dt;

  // Global state controls
  if (input.justPressed.has("p") || input.justPressed.has("escape")) {
    togglePause();
  }

  switch (gameState.phase) {
    case GAME_STATES.TITLE:
      if (input.justPressed.has("enter") || input.justPressed.has(" ") || input.mouse.justClicked) {
        resetGame();
      }
      break;

    case GAME_STATES.MEMORIZE:
    case GAME_STATES.PLAYING:
      updateMarker(dt);
      gameState.timer += dt;

      if (gameState.phase === GAME_STATES.MEMORIZE && gameState.timer >= 2.5) {
        gameState.phase = GAME_STATES.PLAYING;
        gameState.timer = 0;
        gameState.message = "Select the landmarks from memory.";
      }

      if (input.mouse.justClicked) {
        // Placeholder: click advances score to verify mouse input wiring
        gameState.score += 10;
      }
      break;

    case GAME_STATES.PAUSED:
      break;

    case GAME_STATES.GAME_OVER:
      if (input.justPressed.has("enter") || input.justPressed.has(" ") || input.mouse.justClicked) {
        resetGame();
      }
      break;
  }
}

function updateMarker(dt) {
  let dx = 0;
  let dy = 0;

  if (input.keys.has("arrowleft") || input.keys.has("a")) dx -= 1;
  if (input.keys.has("arrowright") || input.keys.has("d")) dx += 1;
  if (input.keys.has("arrowup") || input.keys.has("w")) dy -= 1;
  if (input.keys.has("arrowdown") || input.keys.has("s")) dy += 1;

  if (dx !== 0 && dy !== 0) {
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }

  const m = gameState.marker;
  m.x = Math.max(m.radius, Math.min(CANVAS_WIDTH - m.radius, m.x + dx * m.speed * dt));
  m.y = Math.max(m.radius, Math.min(CANVAS_HEIGHT - m.radius, m.y + dy * m.speed * dt));
}

// 6. Render Logic
function render() {
  // Clear background
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawGrid();

  if (gameState.phase === GAME_STATES.TITLE) {
    drawTitleScreen();
  } else {
    drawHUD();
    drawMarker();
    drawMouseIndicator();

    if (gameState.phase === GAME_STATES.PAUSED) {
      drawOverlay("PAUSED", "Press P or Esc to resume");
    } else if (gameState.phase === GAME_STATES.GAME_OVER) {
      drawOverlay("GAME OVER", "Press Enter, Space, or Click to restart");
    }
  }
}

function drawGrid() {
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  const step = 48;

  for (let x = step; x < CANVAS_WIDTH; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = step; y < CANVAS_HEIGHT; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTitleScreen() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 44px system-ui, sans-serif";
  ctx.fillText("Memory Landmark", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 24);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 18px system-ui, sans-serif";
  ctx.fillText("Press Enter, Space, or Click to Start", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 24);
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${gameState.score}`, 24, 34);
  ctx.fillText(`Level: ${gameState.level}`, 150, 34);
  ctx.fillText(`Lives: ${gameState.lives}`, 260, 34);

  ctx.textAlign = "right";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`State: ${gameState.phase.toUpperCase()}`, CANVAS_WIDTH - 24, 34);

  if (gameState.message) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 16px system-ui, sans-serif";
    ctx.fillText(gameState.message, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 24);
  }
  ctx.restore();
}

function drawMarker() {
  const m = gameState.marker;
  ctx.save();
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e0f2fe";
  ctx.stroke();
  ctx.restore();
}

function drawMouseIndicator() {
  ctx.save();
  ctx.beginPath();
  ctx.arc(input.mouse.x, input.mouse.y, input.mouse.isDown ? 14 : 9, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(248, 250, 252, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(title, subtitle) {
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 40px system-ui, sans-serif";
  ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 12);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "400 18px system-ui, sans-serif";
  ctx.fillText(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 28);
  ctx.restore();
}

// 7. Main Game Loop
let lastTimestamp = 0;

function gameLoop(timestamp) {
  const rawDelta = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  const dt = Math.min(rawDelta || 0, 0.05); // Clamp dt to prevent large jumps

  update(dt);
  render();
  clearFrameInputs();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
