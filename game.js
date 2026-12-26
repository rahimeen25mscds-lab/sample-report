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
  VICTORY: "victory",
  GAME_OVER: "gameOver",
};

// Playable world boundary (inside the stone wall & forest border)
const WORLD_BOUNDS = {
  left: 64,
  top: 76,
  right: CANVAS_WIDTH - 64,
  bottom: CANVAS_HEIGHT - 56,
};

const gameState = {
  phase: GAME_STATES.TITLE,
  score: 0,
  level: 1,
  lives: 3,
  streak: 0,
  timer: 0,
  elapsedTime: 0,
  memorizeDuration: 6.0, // Short observation period before landmarks fade
  playDuration: 45.0,    // Time limit for the two-step recall objective
  fadeDuration: 2.5,     // Gradual fade-out duration
  playTimer: 45.0,       // Remaining seconds during PLAYING
  landmarkVisibility: 1, // 1 = fully visible, 0 = hidden (memory phase)
  veilOpacity: 0,        // 0 = clear daylight ruins, 1 = dark memory mist overlay
  landmarksVisible: true,
  landmarks: [],
  targetSequence: [],      // Shuffled array of landmark IDs to find
  currentTargetIndex: 0,   // Index into targetSequence
  foundLandmarks: [],      // IDs of landmarks already discovered & revealed
  failureReason: "",       // "Out of Attempts" | "Time Expired"
  feedback: { text: "", color: "#e2e8f0", timer: 0 },
  selectionEffects: [],    // Expanding ring effects for correct/incorrect picks
  playerSequence: [],
  marker: {
    x: CANVAS_WIDTH / 2,
    y: 440,
    vx: 0,
    vy: 0,
    speed: 225,
    accel: 1650,
    drag: 11,
    radius: 13,
    facing: 1,       // 1 = right, -1 = left
    walkCycle: 0,
    isMoving: false,
  },
  message: "",
};

// 3. Environment Definition (2D Adventure Ruins)
const ENVIRONMENT = {
  center: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 + 10 },
  // Solid circular obstacles for boundary collision
  obstacles: [
    // Central Sun Dial Obelisk plinth
    { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 + 10, r: 34, type: "obelisk" },
    // Courtyard statues
    { x: 320, y: 245, r: 22, type: "statue" },
    { x: 640, y: 245, r: 22, type: "statue" },
    { x: 320, y: 425, r: 22, type: "statue" },
    { x: 640, y: 425, r: 22, type: "statue" },
    // Ancient ruin pillars & broken pillars
    { x: 185, y: 175, r: 20, type: "pillar" },
    { x: 240, y: 155, r: 16, type: "pillar_broken" },
    { x: 775, y: 175, r: 20, type: "pillar" },
    { x: 720, y: 155, r: 16, type: "pillar_broken" },
    { x: 175, y: 495, r: 20, type: "pillar_broken" },
    { x: 785, y: 495, r: 20, type: "pillar" },
    // Static mossy rocks / boulders
    { x: 140, y: 290, r: 18, type: "rock" },
    { x: 825, y: 310, r: 21, type: "rock" },
    { x: 395, y: 150, r: 16, type: "rock" },
    { x: 575, y: 515, r: 19, type: "rock" },
  ],
  // Solid rectangular obstacles (ruined walls & fallen trees) for AABB-circle collision
  rectObstacles: [
    // Ruined stone wall segments inside the courtyard
    { x: 260, y: 312, w: 68, h: 18, type: "wall" },
    { x: 632, y: 312, w: 68, h: 18, type: "wall" },
    { x: 420, y: 515, w: 120, h: 18, type: "wall" },
    // Fallen tree logs
    { x: 118, y: 390, w: 72, h: 18, type: "fallen_tree" },
    { x: 745, y: 240, w: 74, h: 18, type: "fallen_tree" },
  ],
  // Recognizable named landmarks with unique visual appearances and positions
  landmarks: [
    { id: "monument", name: "Sun Obelisk", category: "Monument", x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 + 10, r: 34, color: "#38bdf8" },
    { id: "pillar", name: "Rune Pillar", category: "Stone Pillar", x: 210, y: 180, r: 22, color: "#a78bfa" },
    { id: "statue", name: "Guardian Statue", category: "Ancient Statue", x: 750, y: 180, r: 24, color: "#facc15" },
    { id: "fountain", name: "Crystal Fountain", category: "Fountain", x: 210, y: 475, r: 28, color: "#22d3ee" },
    { id: "elder_tree", name: "Elder Tree", category: "Sacred Tree", x: 750, y: 475, r: 28, color: "#4ade80" },
  ],
  // Trees lining the outer boundary and groves
  trees: [
    { x: 32, y: 50, s: 1.05 }, { x: 110, y: 38, s: 0.9 }, { x: 205, y: 34, s: 1.1 },
    { x: 340, y: 36, s: 0.95 }, { x: 620, y: 36, s: 0.95 }, { x: 755, y: 34, s: 1.1 },
    { x: 855, y: 38, s: 0.9 }, { x: 928, y: 52, s: 1.05 },
    { x: 28, y: 155, s: 1.0 }, { x: 26, y: 270, s: 1.15 }, { x: 28, y: 385, s: 1.0 },
    { x: 28, y: 500, s: 1.1 }, { x: 34, y: 600, s: 1.0 },
    { x: 932, y: 155, s: 1.0 }, { x: 934, y: 270, s: 1.15 }, { x: 932, y: 385, s: 1.0 },
    { x: 932, y: 500, s: 1.1 }, { x: 926, y: 600, s: 1.0 },
    { x: 120, y: 615, s: 0.95 }, { x: 265, y: 618, s: 1.05 },
    { x: 695, y: 618, s: 1.05 }, { x: 840, y: 615, s: 0.95 },
  ],
  // Braziers with subtle warm glow
  braziers: [
    { x: 380, y: 295 },
    { x: 580, y: 295 },
    { x: 380, y: 365 },
    { x: 580, y: 365 },
  ],
  // Deterministic decorative props (grass, flowers, pebbles)
  decorations: [],
  dustMotes: [],
};

// Seeded PRNG so decorations stay consistent every load
function createSeededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function initEnvironment() {
  const rand = createSeededRandom(42019);
  for (let i = 0; i < 95; i++) {
    const x = WORLD_BOUNDS.left + 12 + rand() * (WORLD_BOUNDS.right - WORLD_BOUNDS.left - 24);
    const y = WORLD_BOUNDS.top + 12 + rand() * (WORLD_BOUNDS.bottom - WORLD_BOUNDS.top - 24);
    const typeRoll = rand();
    const type = typeRoll < 0.5 ? "grass" : typeRoll < 0.78 ? "flower" : "pebble";
    ENVIRONMENT.decorations.push({
      x,
      y,
      type,
      size: 2 + rand() * 3.5,
      color: rand() < 0.5 ? "#fde047" : rand() < 0.75 ? "#f472b6" : "#e0f2fe",
    });
  }
  for (let i = 0; i < 24; i++) {
    ENVIRONMENT.dustMotes.push({
      x: WORLD_BOUNDS.left + rand() * (WORLD_BOUNDS.right - WORLD_BOUNDS.left),
      y: WORLD_BOUNDS.top + rand() * (WORLD_BOUNDS.bottom - WORLD_BOUNDS.top),
      r: 1 + rand() * 1.8,
      speed: 6 + rand() * 10,
      phase: rand() * Math.PI * 2,
    });
  }
}

initEnvironment();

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
function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getCurrentTargetLandmark() {
  const id = gameState.targetSequence[gameState.currentTargetIndex];
  return ENVIRONMENT.landmarks.find((lm) => lm.id === id) || null;
}

function showFeedback(text, color = "#e2e8f0", duration = 1.6) {
  gameState.feedback.text = text;
  gameState.feedback.color = color;
  gameState.feedback.timer = duration;
}

function spawnSelectionEffect(x, y, color) {
  gameState.selectionEffects.push({
    x,
    y,
    r: 12,
    maxR: 68,
    alpha: 1,
    color,
  });
}

function checkLandmarkSelection(sourceX, sourceY, reachBonus = 48) {
  const target = getCurrentTargetLandmark();
  if (!target) return;

  let closest = null;
  let closestDist = Infinity;

  for (const lm of ENVIRONMENT.landmarks) {
    const d = Math.hypot(sourceX - lm.x, sourceY - lm.y);
    if (d < closestDist) {
      closestDist = d;
      closest = lm;
    }
  }

  // Require the selection point (player or mouse click) to be near a landmark
  const reachRange = closest ? closest.r + reachBonus : 0;
  if (!closest || closestDist > reachRange) {
    showFeedback("Select closer to a remembered landmark!", "#fbbf24", 1.2);
    spawnSelectionEffect(sourceX, sourceY, "#fbbf24");
    return;
  }

  if (gameState.foundLandmarks.includes(closest.id)) {
    showFeedback(`${closest.name} is already discovered!`, "#94a3b8", 1.2);
    spawnSelectionEffect(closest.x, closest.y, "#94a3b8");
    return;
  }

  if (closest.id === target.id) {
    gameState.foundLandmarks.push(closest.id);
    gameState.streak += 1;
    const basePoints = 100 + (gameState.streak - 1) * 25;
    const timeBonus = Math.round(gameState.playTimer * 2);
    const points = basePoints + timeBonus;
    gameState.score += points;
    gameState.currentTargetIndex += 1;
    showFeedback(`Correct! ${closest.name} (+${basePoints} +${timeBonus} time bonus)`, "#4ade80", 2.0);
    spawnSelectionEffect(closest.x, closest.y, "#4ade80");

    if (gameState.currentTargetIndex >= gameState.targetSequence.length) {
      gameState.phase = GAME_STATES.VICTORY;
      gameState.message = "Two-step objective complete! You reached both landmarks in order.";
    } else {
      const next = getCurrentTargetLandmark();
      gameState.message = `Step ${gameState.currentTargetIndex + 1}/2: Reach ${next.name} (${next.category})`;
    }
  } else {
    gameState.streak = 0;
    gameState.lives -= 1;
    showFeedback(`Incorrect! That was ${closest.name}. (-1 Life)`, "#f87171", 1.8);
    spawnSelectionEffect(closest.x, closest.y, "#f87171");

    if (gameState.lives <= 0) {
      gameState.phase = GAME_STATES.GAME_OVER;
      gameState.failureReason = "Out of Attempts";
      gameState.message = "No attempts left! Press Retry to try Level 1 again.";
    }
  }
}

function resetGame() {
  gameState.phase = GAME_STATES.MEMORIZE;
  gameState.score = 0;
  gameState.level = 1;
  gameState.lives = 3;
  gameState.streak = 0;
  gameState.timer = gameState.memorizeDuration;
  gameState.playTimer = gameState.playDuration;
  gameState.landmarkVisibility = 1;
  gameState.veilOpacity = 0;
  gameState.landmarksVisible = true;
  gameState.targetSequence = shuffleArray(ENVIRONMENT.landmarks.map((lm) => lm.id)).slice(0, 2);
  gameState.currentTargetIndex = 0;
  gameState.foundLandmarks = [];
  gameState.failureReason = "";
  gameState.feedback.timer = 0;
  gameState.selectionEffects = [];
  gameState.playerSequence = [];
  gameState.marker.x = CANVAS_WIDTH / 2;
  gameState.marker.y = 440;
  gameState.marker.vx = 0;
  gameState.marker.vy = 0;
  gameState.marker.facing = 1;
  gameState.marker.walkCycle = 0;
  gameState.marker.isMoving = false;
  gameState.message = "Memorize the 2-step landmark sequence (1 → 2)!";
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

      if (gameState.phase === GAME_STATES.MEMORIZE) {
        gameState.timer = Math.max(0, gameState.timer - dt);
        gameState.landmarksVisible = true;
        // Gradual fade-out over fadeDuration at the end of the observation period
        if (gameState.timer < gameState.fadeDuration) {
          const t = Math.max(0, gameState.timer / gameState.fadeDuration);
          gameState.landmarkVisibility = t * t * (3 - 2 * t); // smoothstep ease
          gameState.veilOpacity = 1 - gameState.landmarkVisibility;
        } else {
          gameState.landmarkVisibility = 1;
          gameState.veilOpacity = 0;
        }

        if (gameState.timer <= 0) {
          gameState.phase = GAME_STATES.PLAYING;
          gameState.landmarksVisible = false;
          gameState.landmarkVisibility = 0;
          gameState.veilOpacity = 1;
          const next = getCurrentTargetLandmark();
          gameState.message = `Step 1/2: Reach ${next.name} (${next.category}) — Press E / Space or Click`;
        }
      } else {
        // Keep mist veil active while environment remains fully playable
        gameState.landmarkVisibility = Math.max(0, gameState.landmarkVisibility - dt * 2.5);
        gameState.veilOpacity = Math.min(1, gameState.veilOpacity + dt * 2.0);
        gameState.playTimer = Math.max(0, gameState.playTimer - dt);

        if (gameState.playTimer <= 0 && gameState.phase === GAME_STATES.PLAYING) {
          gameState.phase = GAME_STATES.GAME_OVER;
          gameState.failureReason = "Time Expired";
          gameState.message = "Time expired! Press Retry to try Level 1 again.";
        }
      }

      if (gameState.feedback.timer > 0) {
        gameState.feedback.timer = Math.max(0, gameState.feedback.timer - dt);
      }

      // Update expanding selection feedback rings
      for (let i = gameState.selectionEffects.length - 1; i >= 0; i--) {
        const fx = gameState.selectionEffects[i];
        fx.r += 110 * dt;
        fx.alpha = Math.max(0, 1 - fx.r / fx.maxR);
        if (fx.r >= fx.maxR) gameState.selectionEffects.splice(i, 1);
      }

      if (gameState.phase === GAME_STATES.PLAYING) {
        if (input.mouse.justClicked) {
          checkLandmarkSelection(input.mouse.x, input.mouse.y, 40);
        } else if (
          input.justPressed.has("e") ||
          input.justPressed.has(" ") ||
          input.justPressed.has("enter")
        ) {
          checkLandmarkSelection(gameState.marker.x, gameState.marker.y, 52);
        }
      }
      break;

    case GAME_STATES.PAUSED:
      break;

    case GAME_STATES.VICTORY:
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

  // Smooth acceleration toward input direction, exponential damping when idle
  if (dx !== 0 || dy !== 0) {
    m.vx += dx * m.accel * dt;
    m.vy += dy * m.accel * dt;
    if (dx !== 0) m.facing = dx > 0 ? 1 : -1;
  } else {
    const damp = Math.exp(-m.drag * dt);
    m.vx *= damp;
    m.vy *= damp;
    if (Math.hypot(m.vx, m.vy) < 4) {
      m.vx = 0;
      m.vy = 0;
    }
  }

  // Clamp velocity to max speed
  const currentSpeed = Math.hypot(m.vx, m.vy);
  if (currentSpeed > m.speed) {
    const scale = m.speed / currentSpeed;
    m.vx *= scale;
    m.vy *= scale;
  }

  // Advance walking animation cycle based on actual speed
  m.isMoving = currentSpeed > 15;
  if (m.isMoving) {
    m.walkCycle += (currentSpeed / m.speed) * 11 * dt;
  } else {
    m.walkCycle = 0;
  }

  m.x += m.vx * dt;
  m.y += m.vy * dt;

  // Enforce playable world boundaries (inside the stone ruin walls)
  if (m.x < WORLD_BOUNDS.left + m.radius) {
    m.x = WORLD_BOUNDS.left + m.radius;
    m.vx = 0;
  } else if (m.x > WORLD_BOUNDS.right - m.radius) {
    m.x = WORLD_BOUNDS.right - m.radius;
    m.vx = 0;
  }
  if (m.y < WORLD_BOUNDS.top + m.radius) {
    m.y = WORLD_BOUNDS.top + m.radius;
    m.vy = 0;
  } else if (m.y > WORLD_BOUNDS.bottom - m.radius) {
    m.y = WORLD_BOUNDS.bottom - m.radius;
    m.vy = 0;
  }

  // Push out of solid obstacles (pillars, statues, central obelisk)
  for (const obs of ENVIRONMENT.obstacles) {
    const ox = m.x - obs.x;
    const oy = m.y - obs.y;
    const dist = Math.hypot(ox, oy);
    const minDist = m.radius + obs.r;
    if (dist > 0 && dist < minDist) {
      const nx = ox / dist;
      const ny = oy / dist;
      const push = minDist - dist;
      m.x += nx * push;
      m.y += ny * push;

      // Cancel inward velocity component for smooth sliding
      const dot = m.vx * nx + m.vy * ny;
      if (dot < 0) {
        m.vx -= dot * nx;
        m.vy -= dot * ny;
      }
    }
  }

  // Push out of rectangular obstacles (ruined walls & fallen trees)
  for (const rect of ENVIRONMENT.rectObstacles) {
    const closestX = Math.max(rect.x, Math.min(m.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(m.y, rect.y + rect.h));
    const ox = m.x - closestX;
    const oy = m.y - closestY;
    const dist = Math.hypot(ox, oy);

    if (dist < m.radius) {
      let nx = 0;
      let ny = 0;
      let push = 0;

      if (dist > 0.0001) {
        nx = ox / dist;
        ny = oy / dist;
        push = m.radius - dist;
      } else {
        // Fallback if player center is directly inside the rectangle
        const toLeft = m.x - rect.x;
        const toRight = rect.x + rect.w - m.x;
        const toTop = m.y - rect.y;
        const toBottom = rect.y + rect.h - m.y;
        const minPen = Math.min(toLeft, toRight, toTop, toBottom);
        if (minPen === toLeft) { nx = -1; push = toLeft + m.radius; }
        else if (minPen === toRight) { nx = 1; push = toRight + m.radius; }
        else if (minPen === toTop) { ny = -1; push = toTop + m.radius; }
        else { ny = 1; push = toBottom + m.radius; }
      }

      m.x += nx * push;
      m.y += ny * push;

      const dot = m.vx * nx + m.vy * ny;
      if (dot < 0) {
        m.vx -= dot * nx;
        m.vy -= dot * ny;
      }
    }
  }
}

// 6. Render Logic
function render() {
  // Deep forest backdrop outside walls
  ctx.fillStyle = "#16261d";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawMeadowGround();
  drawStonePathways();
  drawBoundaryWalls();
  drawDecorations();
  drawCentralPlaza();
  drawBraziers();
  drawObstacles();
  drawLandmarkObjects();
  drawVisibilityVeil();
  drawSelectionEffects();
  drawMarker();
  drawTrees();
  drawDustMotes();
  drawLandmarkLabels();
  drawMouseIndicator();

  if (gameState.phase === GAME_STATES.TITLE) {
    drawTitleScreen();
  } else {
    drawHUD();
    if (gameState.phase === GAME_STATES.PAUSED) {
      drawOverlay("PAUSED", "Press P or Esc to resume");
    } else if (gameState.phase === GAME_STATES.VICTORY) {
      drawResultScreen(true);
    } else if (gameState.phase === GAME_STATES.GAME_OVER) {
      drawResultScreen(false);
    }
  }
}

function drawMeadowGround() {
  const { left, top, right, bottom } = WORLD_BOUNDS;
  const grad = ctx.createRadialGradient(
    ENVIRONMENT.center.x, ENVIRONMENT.center.y, 40,
    ENVIRONMENT.center.x, ENVIRONMENT.center.y, 520
  );
  grad.addColorStop(0, "#3b593c");
  grad.addColorStop(0.65, "#2b462e");
  grad.addColorStop(1, "#1e3322");
  ctx.fillStyle = grad;
  ctx.fillRect(left, top, right - left, bottom - top);
}

function drawStonePathways() {
  const { x: cx, y: cy } = ENVIRONMENT.center;
  ctx.save();

  // Main cross paths (North-South & East-West)
  ctx.fillStyle = "#64748b";
  ctx.fillRect(cx - 28, WORLD_BOUNDS.top, 56, WORLD_BOUNDS.bottom - WORLD_BOUNDS.top);
  ctx.fillRect(WORLD_BOUNDS.left, cy - 26, WORLD_BOUNDS.right - WORLD_BOUNDS.left, 52);

  // Diagonal stone trails toward corner ruins
  ctx.strokeStyle = "#6b7280";
  ctx.lineWidth = 36;
  ctx.lineCap = "round";
  const targets = [
    { x: 205, y: 185 },
    { x: 755, y: 185 },
    { x: 195, y: 475 },
    { x: 765, y: 475 },
  ];
  for (const t of targets) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  }

  // Cobblestone pavers overlay
  ctx.fillStyle = "#94a3b8";
  for (let y = WORLD_BOUNDS.top + 12; y < WORLD_BOUNDS.bottom - 10; y += 22) {
    ctx.fillRect(cx - 20, y, 16, 12);
    ctx.fillRect(cx + 4, y + 6, 16, 12);
  }
  for (let x = WORLD_BOUNDS.left + 12; x < WORLD_BOUNDS.right - 10; x += 24) {
    ctx.fillRect(x, cy - 18, 16, 12);
    ctx.fillRect(x + 8, cy + 4, 16, 12);
  }

  ctx.restore();
}

function drawBoundaryWalls() {
  const { left, top, right, bottom } = WORLD_BOUNDS;
  const t = 14;
  ctx.save();

  // Outer shadow
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = t + 6;
  ctx.strokeRect(left - t / 2, top - t / 2, right - left + t, bottom - top + t);

  // Stone wall base
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = t;
  ctx.strokeRect(left - t / 2, top - t / 2, right - left + t, bottom - top + t);

  // Weathered cap stones along the perimeter
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  ctx.setLineDash([28, 14]);
  ctx.strokeRect(left - t / 2, top - t / 2, right - left + t, bottom - top + t);
  ctx.setLineDash([]);

  // Moss patches on wall corners
  ctx.fillStyle = "#3f6212";
  const corners = [
    [left, top], [right, top], [left, bottom], [right, bottom],
  ];
  for (const [x, y] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDecorations() {
  ctx.save();
  for (const d of ENVIRONMENT.decorations) {
    if (d.type === "grass") {
      ctx.strokeStyle = "#4d7c0f";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y - d.size * 2);
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + 3, d.y - d.size * 1.8);
      ctx.stroke();
    } else if (d.type === "flower") {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.size * 1.2, d.size * 0.7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSunkenWell() {
  ctx.save();
  const x = 195;
  const y = 475;
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0ea5e9";
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#bae6fd";
  ctx.beginPath();
  ctx.arc(x - 5, y - 5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCentralPlaza() {
  const { x: cx, y: cy } = ENVIRONMENT.center;
  ctx.save();

  // Outer stepped stone ring
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fill();

  // Compass markings
  ctx.strokeStyle = "rgba(226, 232, 240, 0.3)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing rune circle
  const pulse = 0.45 + 0.25 * Math.sin(gameState.elapsedTime * 2.2);
  ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawBraziers() {
  const flicker = Math.sin(gameState.elapsedTime * 11) * 2;
  for (const b of ENVIRONMENT.braziers) {
    ctx.save();
    const glow = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 34 + flicker);
    glow.addColorStop(0, "rgba(251, 146, 60, 0.55)");
    glow.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 34 + flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5 + flicker * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawObstacles() {
  for (const obs of ENVIRONMENT.obstacles) {
    ctx.save();
    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(obs.x + 6, obs.y + 8, obs.r * 1.05, obs.r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    if (obs.type === "obelisk") {
      // Base plinth
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
      ctx.fill();
      // Rising obelisk face
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y - 48);
      ctx.lineTo(obs.x + 18, obs.y - 6);
      ctx.lineTo(obs.x, obs.y + 12);
      ctx.lineTo(obs.x - 18, obs.y - 6);
      ctx.closePath();
      ctx.fill();
      // Glowing rune core
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(obs.x, obs.y - 14, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "statue") {
      // Pedestal
      ctx.fillStyle = "#64748b";
      ctx.fillRect(obs.x - 18, obs.y - 14, 36, 28);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x - 18, obs.y - 14, 36, 28);
      // Carved guardian bust
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(obs.x, obs.y - 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(obs.x - 2, obs.y - 20, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "rock") {
      // Static mossy boulder
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y, obs.r * 1.05, obs.r * 0.82, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.ellipse(obs.x - obs.r * 0.2, obs.y - obs.r * 0.2, obs.r * 0.65, obs.r * 0.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4d7c0f";
      ctx.beginPath();
      ctx.arc(obs.x + obs.r * 0.25, obs.y - obs.r * 0.35, obs.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Ruined stone pillar
      const height = obs.type === "pillar" ? 28 : 14;
      ctx.fillStyle = "#64748b";
      ctx.fillRect(obs.x - obs.r * 0.75, obs.y - height, obs.r * 1.5, height + 6);
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y - height, obs.r * 0.78, obs.r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      // Moss accent
      ctx.fillStyle = "#4d7c0f";
      ctx.beginPath();
      ctx.arc(obs.x + obs.r * 0.35, obs.y - height + 3, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw rectangular static obstacles (ruined walls & fallen trees)
  for (const rect of ENVIRONMENT.rectObstacles) {
    ctx.save();
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(rect.x + 5, rect.y + 6, rect.w, rect.h);

    if (rect.type === "wall") {
      ctx.fillStyle = "#475569";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      // Brick joints
      ctx.strokeStyle = "#334155";
      for (let bx = rect.x + 18; bx < rect.x + rect.w; bx += 18) {
        ctx.beginPath();
        ctx.moveTo(bx, rect.y);
        ctx.lineTo(bx, rect.y + rect.h);
        ctx.stroke();
      }
      // Moss cap
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(rect.x + 4, rect.y, 16, 4);
    } else {
      // Fallen tree log
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Bark lines
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, rect.y + 6);
      ctx.lineTo(rect.x + rect.w - 14, rect.y + 6);
      ctx.moveTo(rect.x + 18, rect.y + 12);
      ctx.lineTo(rect.x + rect.w - 20, rect.y + 12);
      ctx.stroke();
      // Hollow cut end
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.ellipse(rect.x + rect.w - 5, rect.y + rect.h / 2, 4, rect.h / 2 - 2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Moss patch on log
      ctx.fillStyle = "#4d7c0f";
      ctx.beginPath();
      ctx.ellipse(rect.x + 22, rect.y + 3, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawTrees() {
  for (const t of ENVIRONMENT.trees) {
    const r = 24 * t.s;
    ctx.save();
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(t.x + 6, t.y + 8, r, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    // Outer canopy
    ctx.fillStyle = "#14532d";
    ctx.beginPath();
    ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Mid canopy
    ctx.fillStyle = "#166534";
    ctx.beginPath();
    ctx.arc(t.x - r * 0.2, t.y - r * 0.2, r * 0.76, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit highlight
    ctx.fillStyle = "#22c55e";
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(t.x - r * 0.3, t.y - r * 0.3, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDustMotes() {
  ctx.save();
  for (const mote of ENVIRONMENT.dustMotes) {
    const driftY = ((mote.y - gameState.elapsedTime * mote.speed) % (WORLD_BOUNDS.bottom - WORLD_BOUNDS.top));
    const y = driftY < WORLD_BOUNDS.top ? WORLD_BOUNDS.bottom - (WORLD_BOUNDS.top - driftY) : driftY;
    const x = mote.x + Math.sin(gameState.elapsedTime + mote.phase) * 8;
    const alpha = 0.25 + 0.2 * Math.sin(gameState.elapsedTime * 2 + mote.phase);
    ctx.fillStyle = `rgba(254, 249, 195, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLandmarkObjects() {
  const t = gameState.elapsedTime;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);
  const visibility = gameState.phase === GAME_STATES.TITLE ? 1 : gameState.landmarkVisibility;

  for (const lm of ENVIRONMENT.landmarks) {
    const isFound = gameState.foundLandmarks.includes(lm.id);
    const localVisibility = isFound ? 1 : visibility;
    const hoverDist = Math.hypot(input.mouse.x - lm.x, input.mouse.y - lm.y);
    const playerDist = Math.hypot(gameState.marker.x - lm.x, gameState.marker.y - lm.y);
    const isHighlighted = hoverDist < 58 || playerDist < 72;

    ctx.save();

    // When landmarks are hidden, show only a subtle mist / memory silhouette
    if (localVisibility <= 0.02) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.r * 0.75, 0, Math.PI * 2);
      ctx.fill();
      if (isHighlighted) {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.6)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, lm.r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
      continue;
    }

    ctx.globalAlpha = localVisibility;

    // Subtle ground highlight ring when near or hovered
    if (isHighlighted || isFound) {
      ctx.strokeStyle = lm.color;
      ctx.globalAlpha = localVisibility * (isFound ? 0.85 : 0.45 + 0.35 * pulse);
      ctx.lineWidth = isFound ? 3.5 : 3;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.r + 12 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = localVisibility;
    }

    if (lm.id === "pillar") {
      // Unique Stone Pillar landmark (fluted ancient column with glowing rune band)
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 6, lm.y + 10, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#64748b";
      ctx.fillRect(lm.x - 16, lm.y - 44, 32, 52);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(lm.x - 11, lm.y - 44, 6, 52);
      ctx.fillRect(lm.x + 5, lm.y - 44, 6, 52);
      // Glowing rune ring
      ctx.fillStyle = lm.color;
      ctx.globalAlpha = 0.65 + 0.35 * pulse;
      ctx.fillRect(lm.x - 16, lm.y - 24, 32, 4);
      ctx.globalAlpha = 1;
      // Ornate capital top
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(lm.x - 20, lm.y - 50, 40, 8);
    } else if (lm.id === "statue") {
      // Unique Ancient Statue landmark (golden-crowned guardian on stepped plinth)
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 6, lm.y + 12, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stepped pedestal
      ctx.fillStyle = "#475569";
      ctx.fillRect(lm.x - 22, lm.y - 8, 44, 18);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(lm.x - 16, lm.y - 26, 32, 18);
      // Cloaked shoulders
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(lm.x - 16, lm.y - 24);
      ctx.lineTo(lm.x + 16, lm.y - 24);
      ctx.lineTo(lm.x + 10, lm.y - 40);
      ctx.lineTo(lm.x - 10, lm.y - 40);
      ctx.closePath();
      ctx.fill();
      // Head & golden crown
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 46, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.moveTo(lm.x - 8, lm.y - 52);
      ctx.lineTo(lm.x - 5, lm.y - 60);
      ctx.lineTo(lm.x, lm.y - 54);
      ctx.lineTo(lm.x + 5, lm.y - 60);
      ctx.lineTo(lm.x + 8, lm.y - 52);
      ctx.closePath();
      ctx.fill();
    } else if (lm.id === "fountain") {
      // Unique Crystal Fountain landmark (tiered basin with animated ripples)
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 5, lm.y + 8, 30, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer stone basin
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 28, 0, Math.PI * 2);
      ctx.fill();
      // Water pool
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 22, 0, Math.PI * 2);
      ctx.fill();
      // Expanding ripple ring
      const ripple = (t * 14) % 18;
      ctx.strokeStyle = "rgba(186, 230, 253, 0.7)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 4 + ripple, 0, Math.PI * 2);
      ctx.stroke();
      // Central spout
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 3 - Math.abs(Math.sin(t * 6)) * 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "elder_tree") {
      // Unique Elder Tree landmark (massive ancient tree with glowing blossoms)
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 6, lm.y + 12, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Gnarled trunk
      ctx.fillStyle = "#78350f";
      ctx.fillRect(lm.x - 10, lm.y - 24, 20, 32);
      // Lush canopy layers
      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 28, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(lm.x - 12, lm.y - 34, 18, 0, Math.PI * 2);
      ctx.arc(lm.x + 12, lm.y - 32, 16, 0, Math.PI * 2);
      ctx.fill();
      // Glowing spirit blossoms
      ctx.fillStyle = lm.color;
      ctx.globalAlpha = 0.6 + 0.4 * pulse;
      const blossoms = [[-14, -36], [10, -40], [0, -24], [16, -26], [-8, -18]];
      for (const [bx, by] of blossoms) {
        ctx.beginPath();
        ctx.arc(lm.x + bx, lm.y + by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}

function drawVisibilityVeil() {
  if (gameState.phase === GAME_STATES.TITLE || gameState.veilOpacity <= 0.01) return;

  const alpha = gameState.veilOpacity;
  const m = gameState.marker;
  const t = gameState.elapsedTime;

  ctx.save();

  // Atmospheric dark overlay over the ruins, with a soft lantern clearing around the player
  const grad = ctx.createRadialGradient(m.x, m.y, 40, m.x, m.y, 260);
  grad.addColorStop(0, `rgba(11, 17, 32, ${0.12 * alpha})`);
  grad.addColorStop(0.55, `rgba(11, 17, 32, ${0.42 * alpha})`);
  grad.addColorStop(1, `rgba(11, 17, 32, ${0.62 * alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(
    WORLD_BOUNDS.left,
    WORLD_BOUNDS.top,
    WORLD_BOUNDS.right - WORLD_BOUNDS.left,
    WORLD_BOUNDS.bottom - WORLD_BOUNDS.top
  );

  // Swirling dark mist clouds concealing each hidden (undiscovered) landmark position
  for (let i = 0; i < ENVIRONMENT.landmarks.length; i++) {
    const lm = ENVIRONMENT.landmarks[i];
    if (gameState.foundLandmarks.includes(lm.id)) continue;

    const driftX = Math.sin(t * 0.9 + i * 1.7) * 6;
    const driftY = Math.cos(t * 0.7 + i * 2.1) * 4;
    const r = lm.r + 22;

    const mist = ctx.createRadialGradient(lm.x + driftX, lm.y + driftY, 6, lm.x + driftX, lm.y + driftY, r);
    mist.addColorStop(0, `rgba(15, 23, 42, ${0.88 * alpha})`);
    mist.addColorStop(0.65, `rgba(30, 41, 59, ${0.58 * alpha})`);
    mist.addColorStop(1, "rgba(30, 41, 59, 0)");

    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(lm.x + driftX, lm.y + driftY, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSelectionEffects() {
  ctx.save();
  for (const fx of gameState.selectionEffects) {
    ctx.globalAlpha = fx.alpha;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLandmarkLabels() {
  const visibility = gameState.phase === GAME_STATES.TITLE ? 1 : gameState.landmarkVisibility;
  if (visibility <= 0.05) return;

  ctx.save();
  ctx.globalAlpha = visibility;
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  // Draw sequence path and step badges (1 -> 2) during MEMORIZE phase
  if (gameState.phase === GAME_STATES.MEMORIZE && visibility > 0.05 && gameState.targetSequence.length === 2) {
    const lm1 = ENVIRONMENT.landmarks.find((lm) => lm.id === gameState.targetSequence[0]);
    const lm2 = ENVIRONMENT.landmarks.find((lm) => lm.id === gameState.targetSequence[1]);
    if (lm1 && lm2) {
      ctx.save();
      ctx.globalAlpha = visibility * 0.85;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(lm1.x, lm1.y);
      ctx.lineTo(lm2.x, lm2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      [lm1, lm2].forEach((lm, idx) => {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(lm.x, lm.y - 54, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.font = "700 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx + 1), lm.x, lm.y - 54);
      });
      ctx.restore();
    }
  }

  for (const lm of ENVIRONMENT.landmarks) {
    const hoverDist = Math.hypot(input.mouse.x - lm.x, input.mouse.y - lm.y);
    const playerDist = Math.hypot(gameState.marker.x - lm.x, gameState.marker.y - lm.y);
    if (gameState.phase === GAME_STATES.MEMORIZE || hoverDist < 68 || playerDist < 80 || lm.id === "monument") {
      const label = `${lm.name} (${lm.category})`;
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      const w = ctx.measureText(label).width + 16;
      ctx.fillRect(lm.x - w / 2, lm.y - 82, w, 21);
      ctx.strokeStyle = lm.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(lm.x - w / 2, lm.y - 82, w, 21);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, lm.x, lm.y - 67);
    }
  }
  ctx.restore();
}

function drawTitleScreen() {
  ctx.save();
  ctx.fillStyle = "rgba(11, 17, 32, 0.58)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 46px system-ui, sans-serif";
  ctx.fillText("Memory Landmark", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 24);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "400 18px system-ui, sans-serif";
  ctx.fillText("Press Enter, Space, or Click to Start", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 24);
  ctx.restore();
}

function drawHUD() {
  ctx.save();

  // Top translucent HUD bar
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, 52);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(CANVAS_WIDTH, 52);
  ctx.stroke();

  // Left stats: Score, Completed landmarks, Remaining attempts
  ctx.textAlign = "left";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(`Score: ${gameState.score}`, 20, 31);

  ctx.fillStyle = "#38bdf8";
  ctx.fillText(
    `Landmarks: ${gameState.foundLandmarks.length}/${gameState.targetSequence.length}`,
    132,
    31
  );

  ctx.fillStyle = gameState.lives > 1 ? "#fb7185" : "#ef4444";
  ctx.fillText(`Attempts: ${"♥".repeat(Math.max(0, gameState.lives))}${"♡".repeat(Math.max(0, 3 - gameState.lives))}`, 275, 31);

  // Right: Countdown timer
  ctx.textAlign = "right";
  const activeTime = gameState.phase === GAME_STATES.MEMORIZE ? gameState.timer : gameState.playTimer;
  const timerLabel = gameState.phase === GAME_STATES.MEMORIZE ? "Memorize" : "Time";
  ctx.fillStyle = activeTime < 10 && gameState.phase === GAME_STATES.PLAYING ? "#f97316" : "#e2e8f0";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillText(`${timerLabel}: ${activeTime.toFixed(1)}s`, CANVAS_WIDTH - 20, 31);

  // Center: Current objective banner / memorize progress bar
  if (gameState.phase === GAME_STATES.MEMORIZE) {
    const barW = 240;
    const barH = 10;
    const bx = CANVAS_WIDTH / 2 - barW / 2;
    const by = 14;
    const ratio = Math.max(0, gameState.timer / gameState.memorizeDuration);

    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = ratio > 0.35 ? "#38bdf8" : "#f97316";
    ctx.fillRect(bx, by, barW * ratio, barH);
    ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
    ctx.strokeRect(bx, by, barW, barH);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText("Objective: Memorize sequence 1 → 2", CANVAS_WIDTH / 2, 41);
  } else if (gameState.phase === GAME_STATES.PLAYING) {
    const target = getCurrentTargetLandmark();
    if (target) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.fillText(
        `Step ${gameState.currentTargetIndex + 1}/2: Find ${target.name}`,
        CANVAS_WIDTH / 2 + 45,
        31
      );
    }
  }

  // Transient feedback toast
  if (gameState.feedback.timer > 0) {
    ctx.textAlign = "center";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.fillStyle = gameState.feedback.color;
    ctx.fillText(gameState.feedback.text, CANVAS_WIDTH / 2, 74);
  }

  if (gameState.message) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 15px system-ui, sans-serif";
    ctx.fillText(gameState.message, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 22);
  }
  ctx.restore();
}

function drawMarker() {
  const m = gameState.marker;
  const bob = m.isMoving
    ? Math.abs(Math.sin(m.walkCycle * 2)) * 3.2
    : Math.sin(gameState.elapsedTime * 3.2) * 1.1;
  const legSwing = m.isMoving ? Math.sin(m.walkCycle) * 5.5 : 0;
  const armSwing = m.isMoving ? -Math.sin(m.walkCycle) * 4.5 : 0;
  const capeSway = m.isMoving ? Math.sin(m.walkCycle - 0.6) * 3 : Math.sin(gameState.elapsedTime * 2) * 1.2;

  ctx.save();
  ctx.translate(m.x, m.y);

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 11, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flip horizontally based on facing direction
  ctx.scale(m.facing, 1);

  // Flowing explorer scarf / cape behind body
  ctx.fillStyle = "#e11d48";
  ctx.beginPath();
  ctx.moveTo(-4, -10 - bob);
  ctx.lineTo(-14 - capeSway * 0.6, 2 - bob * 0.4);
  ctx.lineTo(-6, 4 - bob * 0.4);
  ctx.closePath();
  ctx.fill();

  // Back leg
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2, 2 - bob * 0.5);
  ctx.lineTo(-2 - legSwing, 10);
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(2, 2 - bob * 0.5);
  ctx.lineTo(2 + legSwing, 10);
  ctx.stroke();

  // Tunic / torso
  ctx.fillStyle = "#0284c7";
  ctx.beginPath();
  ctx.roundRect(-7, -11 - bob, 14, 15, 4);
  ctx.fill();

  // Leather belt
  ctx.fillStyle = "#78350f";
  ctx.fillRect(-7, -1 - bob, 14, 3);

  // Arm (front swinging)
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(4, -7 - bob);
  ctx.lineTo(5 + armSwing, 0 - bob);
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(0, -17 - bob, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(3, -17.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Explorer hat / hood
  ctx.fillStyle = "#0369a1";
  ctx.beginPath();
  ctx.arc(0, -19.5 - bob, 7.8, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-9, -20.5 - bob, 18, 2.8);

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

function drawResultScreen(isVictory) {
  ctx.save();
  ctx.fillStyle = "rgba(11, 17, 32, 0.78)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const cardW = 440;
  const cardH = 290;
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2;
  const x = cx - cardW / 2;
  const y = cy - cardH / 2;
  const accent = isVictory ? "#4ade80" : "#f87171";

  // Card panel
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(x, y, cardW, cardH, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Heading
  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "800 32px system-ui, sans-serif";
  ctx.fillText(isVictory ? "LEVEL 1 COMPLETE!" : "LEVEL 1 FAILED", cx, y + 54);

  // Subtitle / failure reason
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 15px system-ui, sans-serif";
  ctx.fillText(
    isVictory
      ? "Both landmarks identified in sequence!"
      : gameState.failureReason || "Try again to master the ruins.",
    cx,
    y + 84
  );

  // Stats grid
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText(`Final Score: ${gameState.score}`, cx, y + 128);
  ctx.fillText(
    `Landmarks: ${gameState.foundLandmarks.length}/${gameState.targetSequence.length}`,
    cx,
    y + 156
  );
  ctx.fillText(
    `Time Remaining: ${gameState.playTimer.toFixed(1)}s  |  Attempts: ${gameState.lives}/3`,
    cx,
    y + 184
  );

  // Action button
  const btnW = 200;
  const btnH = 44;
  const bx = cx - btnW / 2;
  const by = y + 216;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(bx, by, btnW, btnH, 10);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText(isVictory ? "Play Again" : "Retry Level 1", cx, by + 28);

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
