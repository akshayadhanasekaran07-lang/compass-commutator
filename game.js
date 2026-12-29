(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const livesEl = document.getElementById("lives");
  const hudElectricityEl = document.getElementById("hudElectricity");
  const hudRotorEl = document.getElementById("hudRotor");
  const hudFrictionEl = document.getElementById("hudFriction");
  const overlay = document.getElementById("overlay");
  const menuPanel = document.getElementById("menuPanel");
  const levelPanel = document.getElementById("levelPanel");
  const instructionsPanel = document.getElementById("instructionsPanel");
  const statusPanel = document.getElementById("statusPanel");
  const statusEmblem = document.getElementById("statusEmblem");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayMessage = document.getElementById("overlayMessage");
  const overlayScore = document.getElementById("overlayScore");
  const playBtn = document.getElementById("playBtn");
  const levelSelectBtn = document.getElementById("levelSelectBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const levelBackBtn = document.getElementById("levelBackBtn");
  const instBackBtn = document.getElementById("instBackBtn");
  const startLevelBtn = document.getElementById("startLevelBtn");
  const instPlayBtn = document.getElementById("instPlayBtn");
  const statusActionBtn = document.getElementById("statusActionBtn");
  const statusRestartBtn = document.getElementById("statusRestartBtn");
  const statusMenuBtn = document.getElementById("statusMenuBtn");
  const hudPauseBtn = document.getElementById("hudPauseBtn");
  const leftBtn = document.getElementById("leftBtn");
  const rightBtn = document.getElementById("rightBtn");
  const jumpBtn = document.getElementById("jumpBtn");
  const stateBadge = document.getElementById("stateBadge");
  const levelCards = Array.from(document.querySelectorAll(".level-card"));
  const muteBtn = document.getElementById("muteBtn");
  const frictionBtn = document.getElementById("frictionBtn");

  const FRICTION_MODES = [
    { id: "high", label: "High", maxSpeed: 195, accel: 3400, drag: 30 },
    { id: "zero", label: "Zero", maxSpeed: 400, accel: 950, drag: 0.15 },
  ];
  let frictionIndex = 0;

  const GAME_STATES = Object.freeze({
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "levelcomplete",
    GAME_OVER: "gameover",
  });

  const STATE_LABELS = {
    [GAME_STATES.MENU]: "Menu",
    [GAME_STATES.PLAYING]: "Playing",
    [GAME_STATES.PAUSED]: "Paused",
    [GAME_STATES.LEVEL_COMPLETE]: "Complete",
    [GAME_STATES.GAME_OVER]: "Game Over",
  };

  const GROUND_Y = HEIGHT - 54;
  const GRAVITY = 1280;
  const COYOTE_TIME = 0.12;
  const JUMP_BUFFER_TIME = 0.12;
  let coyoteTimer = 0;
  let jumpBufferTimer = 0;

  const LEVELS = [
    {
      name: "Level 1 — Calm Waters",
      targetScore: 50,
      starSpeed: 115,
      hazardSpeed: 135,
      starRate: 0.95,
      hazardRate: 1.25,
      showElectricalNetwork: false,
      platforms: [
        { x: 90, y: GROUND_Y - 82, w: 220, h: 18 },
        { x: 490, y: GROUND_Y - 82, w: 220, h: 18 },
        { x: 280, y: GROUND_Y - 156, w: 240, h: 18 },
      ],
      obstacles: [],
      dangerZones: [],
    },
    {
      name: "Level 2 — Trade Winds",
      targetScore: 100,
      starSpeed: 145,
      hazardSpeed: 180,
      starRate: 0.82,
      hazardRate: 0.88,
      showElectricalNetwork: true,
      platforms: [
        { x: 60, y: GROUND_Y - 86, w: 150, h: 18, friction: "high" },
        { x: 315, y: GROUND_Y - 86, w: 170, h: 18, friction: "zero" },
        { x: 590, y: GROUND_Y - 86, w: 150, h: 18, friction: "high" },
        { x: 165, y: GROUND_Y - 178, w: 160, h: 18, friction: "zero" },
        { x: 475, y: GROUND_Y - 178, w: 160, h: 18, friction: "high" },
        { x: 325, y: GROUND_Y - 262, w: 150, h: 16, friction: "zero" },
      ],
      obstacles: [
        { x: 225, y: GROUND_Y - 30, w: 34, h: 30 },
        { x: 540, y: GROUND_Y - 30, w: 34, h: 30 },
        { x: 383, y: GROUND_Y - 86 - 28, w: 34, h: 28 },
        { x: 195, y: GROUND_Y - 178 - 26, w: 30, h: 26 },
      ],
      dangerZones: [
        { x: 356, y: GROUND_Y - 12, w: 88, h: 12 },
        { x: 515, y: GROUND_Y - 178 - 10, w: 80, h: 10 },
      ],
    },
    {
      name: "Level 3 — Tempest Sea",
      targetScore: 150,
      starSpeed: 175,
      hazardSpeed: 230,
      starRate: 0.72,
      hazardRate: 0.65,
      showElectricalNetwork: true,
      platforms: [
        { x: 110, y: GROUND_Y - 96, w: 170, h: 18, friction: "zero" },
        { x: 520, y: GROUND_Y - 96, w: 170, h: 18, friction: "zero" },
        { x: 300, y: GROUND_Y - 188, w: 200, h: 18, friction: "high" },
        { x: 140, y: GROUND_Y - 275, w: 140, h: 16, friction: "zero" },
        { x: 520, y: GROUND_Y - 275, w: 140, h: 16, friction: "high" },
      ],
      obstacles: [
        { x: 250, y: GROUND_Y - 30, w: 34, h: 30 },
        { x: 516, y: GROUND_Y - 30, w: 34, h: 30 },
      ],
      dangerZones: [
        { x: 356, y: GROUND_Y - 12, w: 88, h: 12 },
        { x: 358, y: GROUND_Y - 188 - 10, w: 84, h: 10 },
      ],
    },
  ];
  let selectedLevel = 0;

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const BEST_KEY = "compass_catcher_best";

  let state = GAME_STATES.MENU;
  let score = 0;
  let best = Number(localStorage.getItem(BEST_KEY) || 0);
  let lives = 3;
  let lastTime = 0;
  let elapsed = 0;
  let starTimer = 0;
  let hazardTimer = 0;
  let invulnTimer = 0;
  let muted = true;
  let audioCtx = null;

  const getCurrentLevel = () => LEVELS[selectedLevel] || LEVELS[0];
  let needleAngle = -Math.PI / 2;
  let needleFlipped = false;

  const COMPASS_POS = { x: WIDTH - 64, y: 64 };
  const DEVICES = [
    { id: "dynamo", x: 76, y: 74, label: "DYNAMO" },
    { id: "relay", x: 400, y: 64, label: "RELAY" },
    { id: "lamp", x: 76, y: GROUND_Y - 46, label: "BEACON" },
  ];

  // Two compass targets the player must activate
  let compassTargets = [];

  function resetCompassTargets() {
    const level = getCurrentLevel();
    const leftPlat = level.platforms[0];
    const rightPlat = level.platforms[1] || level.platforms[0];
    compassTargets = [
      {
        x: leftPlat ? leftPlat.x + leftPlat.w / 2 : 180,
        y: (leftPlat ? leftPlat.y : GROUND_Y) - 26,
        radius: 18,
        activated: false,
        label: "A",
      },
      {
        x: rightPlat ? rightPlat.x + rightPlat.w / 2 : WIDTH - 180,
        y: (rightPlat ? rightPlat.y : GROUND_Y) - 26,
        radius: 18,
        activated: false,
        label: "B",
      },
    ];
  }

  const keys = new Set();
  const touchInput = { left: false, right: false, jumpQueued: false };

  const player = {
    x: WIDTH / 2,
    y: GROUND_Y - 24,
    vx: 0,
    vy: 0,
    radius: 22,
    speed: 330,
    jumpForce: 560,
    grounded: true,
    facing: 1,
    scaleX: 1,
    scaleY: 1,
  };

  let stars = [];
  let hazards = [];
  let particles = [];
  let storms = [];

  function resetStorms() {
    if (selectedLevel === 0) {
      storms = [];
    } else if (selectedLevel === 1) {
      storms = [
        { x: 260, y: GROUND_Y - 128, w: 72, h: 36, minX: 140, maxX: 588, vx: 95 },
      ];
    } else {
      storms = [
        { x: 200, y: GROUND_Y - 128, w: 76, h: 38, minX: 90, maxX: 620, vx: 130 },
        { x: 520, y: GROUND_Y - 224, w: 68, h: 34, minX: 160, maxX: 580, vx: -155 },
      ];
    }
  }

  bestEl.textContent = String(best);

  function playTone(freq, duration, type = "sine", gainVal = 0.06) {
    if (muted) return;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(best);
    livesEl.textContent = "❤️".repeat(Math.max(0, lives)) || "—";

    const hasNet = getCurrentLevel().showElectricalNetwork;
    const isPlaying = state === GAME_STATES.PLAYING;

    hudElectricityEl.classList.remove("is-fwd", "is-rev");
    if (!hasNet) {
      hudElectricityEl.textContent = "OFF";
    } else if (needleFlipped) {
      hudElectricityEl.textContent = "REV";
      hudElectricityEl.classList.add("is-rev");
    } else {
      hudElectricityEl.textContent = "FWD";
      hudElectricityEl.classList.add("is-fwd");
    }

    hudRotorEl.classList.remove("is-active");
    if (hasNet && isPlaying) {
      hudRotorEl.textContent = needleFlipped ? "REV" : "ACTIVE";
      hudRotorEl.classList.add("is-active");
    } else if (hasNet) {
      hudRotorEl.textContent = "IDLE";
    } else {
      hudRotorEl.textContent = "OFF";
    }

    const activeFm = getActiveFrictionMode();
    hudFrictionEl.classList.remove("is-fwd", "is-rev");
    hudFrictionEl.textContent = activeFm.id === "zero" ? "ZERO" : "HIGH";
    hudFrictionEl.classList.add(activeFm.id === "zero" ? "is-fwd" : "is-rev");
  }

  function resetGame() {
    score = 0;
    lives = 3;
    starTimer = 0.25;
    hazardTimer = 0.85;
    invulnTimer = 0;
    stars = [];
    hazards = [];
    particles = [];
    player.x = WIDTH / 2;
    player.y = GROUND_Y - player.radius;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    touchInput.left = false;
    touchInput.right = false;
    touchInput.jumpQueued = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    needleFlipped = false;
    resetCompassTargets();
    resetStorms();
    updateHud();
  }

  function showPanel(panel) {
    [menuPanel, levelPanel, instructionsPanel, statusPanel].forEach((p) => {
      p.hidden = p !== panel;
    });
    overlay.classList.remove("hidden");
  }

  function showOverlay(title, message, buttonText, finalScoreText = "", emblem = "⏸") {
    statusEmblem.textContent = emblem;
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    statusActionBtn.textContent = buttonText;
    if (finalScoreText) {
      overlayScore.textContent = finalScoreText;
      overlayScore.hidden = false;
    } else {
      overlayScore.hidden = true;
    }
    showPanel(statusPanel);
  }

  function setGameState(nextState) {
    state = nextState;
    document.body.dataset.gameState = nextState;
    stateBadge.textContent = STATE_LABELS[nextState] || nextState;
    hudPauseBtn.hidden = nextState !== GAME_STATES.PLAYING;
  }

  function goToMenu() {
    resetGame();
    setGameState(GAME_STATES.MENU);
    showPanel(menuPanel);
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function startGame() {
    resetGame();
    setGameState(GAME_STATES.PLAYING);
    hideOverlay();
  }

  function togglePause() {
    if (state === GAME_STATES.PLAYING) {
      setGameState(GAME_STATES.PAUSED);
      showOverlay("Paused", "Take a breather. Tap Resume or press Space to continue.", "Resume");
    } else if (state === GAME_STATES.PAUSED) {
      setGameState(GAME_STATES.PLAYING);
      hideOverlay();
    }
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 160;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  function spawnStar() {
    const lvl = LEVELS[selectedLevel];
    stars.push({
      x: 34 + Math.random() * (WIDTH - 68),
      y: -22,
      radius: 13,
      speed: lvl.starSpeed + Math.random() * 55 + Math.min(score * 1.15, 140),
      spin: Math.random() * Math.PI * 2,
    });
  }

  function spawnHazard() {
    const lvl = LEVELS[selectedLevel];
    const size = 14 + Math.random() * 8;
    hazards.push({
      x: 34 + Math.random() * (WIDTH - 68),
      y: -26,
      radius: size,
      speed: lvl.hazardSpeed + Math.random() * 70 + Math.min(score * 1.65, 220),
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 4,
    });
  }

  function getActiveFrictionMode() {
    if (player.grounded) {
      const level = getCurrentLevel();
      for (const plat of level.platforms) {
        if (!plat.friction) continue;
        const onTop = Math.abs(player.y + player.radius - plat.y) <= 3;
        const withinX =
          player.x + player.radius * 0.6 > plat.x &&
          player.x - player.radius * 0.6 < plat.x + plat.w;
        if (onTop && withinX) {
          return FRICTION_MODES.find((m) => m.id === plat.friction) || FRICTION_MODES[frictionIndex];
        }
      }
    }
    return FRICTION_MODES[frictionIndex];
  }

  function update(dt) {
    elapsed += dt;
    if (state !== "playing") return;

    let move = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA") || touchInput.left) move -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD") || touchInput.right) move += 1;

    const fm = getActiveFrictionMode();
    if (move !== 0) {
      player.vx += move * fm.accel * dt;
      player.vx = Math.max(-fm.maxSpeed, Math.min(fm.maxSpeed, player.vx));
      player.facing = move > 0 ? 1 : -1;
    } else if (player.grounded || fm.id !== "zero") {
      player.vx *= Math.exp(-fm.drag * dt);
      if (Math.abs(player.vx) < 2) player.vx = 0;
    }

    const wantsJump =
      keys.has("ArrowUp") || keys.has("KeyW") || keys.has("Space") || touchInput.jumpQueued;
    if (wantsJump) {
      jumpBufferTimer = JUMP_BUFFER_TIME;
      touchInput.jumpQueued = false;
    } else if (jumpBufferTimer > 0) {
      jumpBufferTimer -= dt;
    }

    if (player.grounded) {
      coyoteTimer = COYOTE_TIME;
    } else if (coyoteTimer > 0) {
      coyoteTimer -= dt;
    }

    if (jumpBufferTimer > 0 && coyoteTimer > 0) {
      player.vy = -player.jumpForce;
      player.grounded = false;
      player.scaleX = 0.84;
      player.scaleY = 1.18;
      coyoteTimer = 0;
      jumpBufferTimer = 0;
      spawnParticles(player.x, player.y + player.radius, "#f5ebd1", 5);
      playTone(420, 0.1, "sine", 0.05);
    }

    const wasGrounded = player.grounded;

    // Variable jump height when releasing jump early
    if (!wantsJump && player.vy < -220) {
      player.vy += GRAVITY * 0.9 * dt;
    }

    const prevBottom = player.y + player.radius;
    const prevTop = player.y - player.radius;

    player.vy = Math.min(player.vy + GRAVITY * dt, 920);
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    player.x = Math.max(player.radius + 14, Math.min(WIDTH - player.radius - 14, player.x));

    player.grounded = false;

    // One-way platform collisions (land on top when falling)
    if (player.vy >= 0) {
      const nextBottom = player.y + player.radius;
      for (const plat of getCurrentLevel().platforms) {
        const withinX =
          player.x + player.radius * 0.68 > plat.x &&
          player.x - player.radius * 0.68 < plat.x + plat.w;
        if (withinX && prevBottom <= plat.y + 10 && nextBottom >= plat.y) {
          player.y = plat.y - player.radius;
          player.vy = 0;
          player.grounded = true;
          break;
        }
      }
    }

    if (player.y >= GROUND_Y - player.radius) {
      player.y = GROUND_Y - player.radius;
      player.vy = 0;
      player.grounded = true;
    }

    // Landing squash-and-stretch + dust puff + soft thud
    if (!wasGrounded && player.grounded) {
      player.scaleX = 1.18;
      player.scaleY = 0.82;
      spawnParticles(player.x, player.y + player.radius, "#d4a84f", 6);
      playTone(140, 0.06, "triangle", 0.04);
    }
    player.scaleX += (1 - player.scaleX) * (1 - Math.exp(-14 * dt));
    player.scaleY += (1 - player.scaleY) * (1 - Math.exp(-14 * dt));

    // Improved solid crate obstacle collisions (top, bottom, left, right)
    for (const ob of getCurrentLevel().obstacles) {
      const closestX = Math.max(ob.x, Math.min(player.x, ob.x + ob.w));
      const closestY = Math.max(ob.y, Math.min(player.y, ob.y + ob.h));
      const dx = player.x - closestX;
      const dy = player.y - closestY;
      if (dx * dx + dy * dy < player.radius * player.radius) {
        if (prevBottom <= ob.y + 10 && player.vy >= 0) {
          player.y = ob.y - player.radius;
          player.vy = 0;
          player.grounded = true;
        } else if (prevTop >= ob.y + ob.h - 10 && player.vy < 0) {
          player.y = ob.y + ob.h + player.radius;
          player.vy = 0;
        } else if (player.x < ob.x + ob.w / 2) {
          player.x = ob.x - player.radius;
          if (player.vx > 0) player.vx = 0;
        } else {
          player.x = ob.x + ob.w + player.radius;
          if (player.vx < 0) player.vx = 0;
        }
      }
    }

    // Update moving storm obstacles (block / push player back)
    for (const st of storms) {
      st.x += st.vx * dt;
      if (st.x <= st.minX) {
        st.x = st.minX;
        st.vx = Math.abs(st.vx);
      } else if (st.x + st.w >= st.maxX + st.w) {
        st.x = st.maxX;
        st.vx = -Math.abs(st.vx);
      }

      const closestX = Math.max(st.x, Math.min(player.x, st.x + st.w));
      const closestY = Math.max(st.y, Math.min(player.y, st.y + st.h));
      const sdx = player.x - closestX;
      const sdy = player.y - closestY;
      if (sdx * sdx + sdy * sdy < player.radius * player.radius) {
        const pushDir = player.x < st.x + st.w / 2 ? -1 : 1;
        player.x = pushDir < 0 ? st.x - player.radius : st.x + st.w + player.radius;
        player.vx = pushDir * 240;
        spawnParticles(closestX, closestY, "#7dd3fc", 6);
        playTone(120, 0.08, "sawtooth", 0.04);
      }
    }

    // Check compass target activation
    for (const ct of compassTargets) {
      if (!ct.activated && Math.hypot(player.x - ct.x, player.y - ct.y) < player.radius + ct.radius) {
        ct.activated = true;
        score += 20;
        if (score > best) {
          best = score;
          localStorage.setItem(BEST_KEY, String(best));
        }
        updateHud();
        spawnParticles(ct.x, ct.y, "#38bdf8", 16);
        playTone(740, 0.14, "triangle", 0.06);
      }
    }

    // Dangerous area collisions
    if (invulnTimer <= 0) {
      for (const dz of getCurrentLevel().dangerZones) {
        const hitX = player.x + player.radius * 0.7 > dz.x && player.x - player.radius * 0.7 < dz.x + dz.w;
        const hitY = player.y + player.radius > dz.y && player.y - player.radius < dz.y + dz.h;
        if (hitX && hitY) {
          lives -= 1;
          invulnTimer = 1.2;
          player.vy = -340;
          player.grounded = false;
          updateHud();
          spawnParticles(player.x, player.y, "#f43f5e", 16);
          playTone(150, 0.24, "sawtooth", 0.06);
          if (lives <= 0) {
            setGameState(GAME_STATES.GAME_OVER);
            showOverlay(
              "Game Over",
              "Watch out for the danger zones! Try again.",
              "▶ Play Again",
              `Final Score: ${score}`,
              "⚓"
            );
            return;
          }
          break;
        }
      }
    }

    // Rotate compass device needle toward the nearest golden star
    let targetAngle = -Math.PI / 2 + Math.sin(elapsed * 1.4) * 0.45;
    if (stars.length > 0) {
      let nearest = stars[0];
      let bestDist = Infinity;
      for (const s of stars) {
        const d = Math.hypot(s.x - player.x, s.y - player.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = s;
        }
      }
      targetAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
    }
    let diff = targetAngle + (needleFlipped ? Math.PI : 0) - needleAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    needleAngle += diff * (1 - Math.exp(-8 * dt));

    if (invulnTimer > 0) invulnTimer -= dt;

    starTimer -= dt;
    if (starTimer <= 0) {
      spawnStar();
      starTimer = Math.max(0.42, LEVELS[selectedLevel].starRate - score * 0.002);
    }

    hazardTimer -= dt;
    if (hazardTimer <= 0) {
      spawnHazard();
      hazardTimer = Math.max(0.32, LEVELS[selectedLevel].hazardRate - score * 0.003);
    }

    for (let i = stars.length - 1; i >= 0; i -= 1) {
      const s = stars[i];
      s.y += s.speed * dt;
      s.spin += 2.6 * dt;

      if (Math.hypot(s.x - player.x, s.y - player.y) < s.radius + player.radius) {
        score += 10;
        if (score > best) {
          best = score;
          localStorage.setItem(BEST_KEY, String(best));
        }
        updateHud();
        spawnParticles(s.x, s.y, "#f2cf7e", 10);
        playTone(660, 0.09, "triangle", 0.05);
        stars.splice(i, 1);

        const lvl = getCurrentLevel();
        if (score >= lvl.targetScore) {
          setGameState(GAME_STATES.LEVEL_COMPLETE);
          const hasNext = selectedLevel < LEVELS.length - 1;
          showOverlay(
            "Level Complete!",
            hasNext
              ? `${lvl.name} cleared! Ready for the next sea chart?`
              : "You conquered all three sea charts!",
            hasNext ? "▶ Next Level" : "▶ Play Again",
            `Score: ${score} / ${lvl.targetScore}`,
            "🏆"
          );
          playTone(880, 0.18, "triangle", 0.06);
          return;
        }
      } else if (s.y > HEIGHT + 30) {
        stars.splice(i, 1);
      }
    }

    for (let i = hazards.length - 1; i >= 0; i -= 1) {
      const h = hazards[i];
      h.y += h.speed * dt;
      h.rot += h.rotSpeed * dt;

      if (
        invulnTimer <= 0 &&
        Math.hypot(h.x - player.x, h.y - player.y) < h.radius * 0.8 + player.radius * 0.85
      ) {
        lives -= 1;
        invulnTimer = 1.1;
        updateHud();
        spawnParticles(player.x, player.y, "#f43f5e", 18);
        playTone(170, 0.22, "sawtooth", 0.06);
        hazards.splice(i, 1);

        if (lives <= 0) {
          setGameState(GAME_STATES.GAME_OVER);
          showOverlay(
            "Game Over",
            "Nice voyage! Try again to beat your best score.",
            "▶ Play Again",
            `Final Score: ${score}`,
            "⚓"
          );
          return;
        }
      } else if (h.y > HEIGHT + 40) {
        hazards.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawGear(cx, cy, outerR, innerR, teeth, angle, strokeColor, fillColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner cutout
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spokes
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * innerR * 0.42, Math.sin(a) * innerR * 0.42);
      ctx.lineTo(Math.cos(a) * innerR * 0.85, Math.sin(a) * innerR * 0.85);
      ctx.stroke();
    }
    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawIsland(points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(182, 149, 92, 0.2)";
    ctx.fill();
    ctx.strokeStyle = "rgba(218, 184, 114, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawCompassRose(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer calibrated rings
    ctx.strokeStyle = "rgba(212, 168, 79, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    for (let i = 0; i < 36; i += 1) {
      const a = (i * Math.PI * 2) / 36;
      const major = i % 3 === 0;
      const inner = major ? r * 0.88 : r * 0.93;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }

    // 8-point star
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? r * 0.8 : r * 0.48;
      const w = i % 2 === 0 ? r * 0.14 : r * 0.09;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = "rgba(242, 207, 126, 0.22)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = "rgba(125, 91, 32, 0.28)";
      ctx.fill();
      ctx.restore();
    }

    // Cardinal letters
    ctx.fillStyle = "rgba(242, 207, 126, 0.5)";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", 0, -r - 12);
    ctx.fillText("S", 0, r + 12);
    ctx.fillText("E", r + 12, 0);
    ctx.fillText("W", -r - 12, 0);

    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawSeaMapBackground() {
    // Deep nautical gradient
    const grad = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.45, 60, WIDTH * 0.5, HEIGHT * 0.5, WIDTH * 0.68);
    grad.addColorStop(0, "#1c4b68");
    grad.addColorStop(0.55, "#113046");
    grad.addColorStop(1, "#0a1e2e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle wave contour lines
    ctx.strokeStyle = "rgba(180, 218, 236, 0.06)";
    ctx.lineWidth = 1.2;
    for (let y = 30; y < HEIGHT; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= WIDTH; x += 24) {
        const wy = y + Math.sin(x * 0.015 + y * 0.04) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Subtle islands / landmasses
    drawIsland([[42, 70], [118, 46], [160, 88], [134, 148], [66, 134], [28, 102]]);
    drawIsland([[648, 360], [728, 342], [774, 392], [748, 456], [678, 444], [630, 404]]);
    drawIsland([[628, 62], [692, 48], [734, 92], [696, 118], [642, 98]]);

    // Latitude / longitude chart grid
    ctx.strokeStyle = "rgba(212, 168, 79, 0.1)";
    ctx.lineWidth = 1;
    for (let x = 80; x < WIDTH; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    for (let y = 65; y < HEIGHT; y += 65) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Rhumb lines radiating from center compass rose
    ctx.strokeStyle = "rgba(212, 168, 79, 0.09)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i += 1) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, HEIGHT / 2);
      ctx.lineTo(WIDTH / 2 + Math.cos(a) * 520, HEIGHT / 2 + Math.sin(a) * 520);
      ctx.stroke();
    }

    // Rotating mechanical brass gears in corners
    drawGear(78, HEIGHT - 72, 62, 50, 14, elapsed * 0.18, "rgba(212, 168, 79, 0.25)", "rgba(125, 91, 32, 0.12)");
    drawGear(152, HEIGHT - 40, 34, 26, 10, -elapsed * 0.28, "rgba(212, 168, 79, 0.22)", "rgba(125, 91, 32, 0.1)");
    drawGear(WIDTH - 68, 68, 52, 41, 12, -elapsed * 0.16, "rgba(212, 168, 79, 0.22)", "rgba(125, 91, 32, 0.1)");

    // Center Compass Rose
    drawCompassRose(WIDTH / 2, HEIGHT / 2, 118);

    // Inner brass deck / floor platform (reflects active friction mode)
    const fm = getActiveFrictionMode();
    ctx.fillStyle =
      fm.id === "zero"
        ? "rgba(56, 189, 248, 0.32)"
        : fm.id === "high"
          ? "rgba(120, 53, 15, 0.65)"
          : "rgba(92, 62, 24, 0.55)";
    ctx.fillRect(10, GROUND_Y, WIDTH - 20, HEIGHT - GROUND_Y - 10);
    ctx.strokeStyle = fm.id === "zero" ? "#7dd3fc" : fm.id === "high" ? "#d97706" : "#d4a84f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(10, GROUND_Y);
    ctx.lineTo(WIDTH - 10, GROUND_Y);
    ctx.stroke();

    if (fm.id !== "normal") {
      ctx.fillStyle = fm.id === "zero" ? "rgba(186, 230, 253, 0.85)" : "rgba(253, 186, 116, 0.9)";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        fm.id === "zero" ? "ZERO FRICTION ROOM (ICE)" : "HIGH FRICTION ROOM (HEAVY)",
        WIDTH / 2,
        GROUND_Y + 28
      );
    }

    // Inner brass corner rivets & frame line
    ctx.strokeStyle = "rgba(212, 168, 79, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);
    const rivets = [
      [18, 18],
      [WIDTH - 18, 18],
      [18, HEIGHT - 18],
      [WIDTH - 18, HEIGHT - 18],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#d4a84f";
      ctx.fill();
      ctx.strokeStyle = "#5c4014";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawStar(x, y, outerR, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const b = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      ctx.lineTo(Math.cos(b) * (outerR * 0.48), Math.sin(b) * (outerR * 0.48));
    }
    ctx.closePath();
    ctx.fillStyle = "#f2cf7e";
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 14;
    ctx.fill();
    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawHazard(h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.beginPath();
    ctx.moveTo(0, -h.radius);
    ctx.lineTo(h.radius * 0.82, 0);
    ctx.lineTo(0, h.radius);
    ctx.lineTo(-h.radius * 0.82, 0);
    ctx.closePath();
    ctx.fillStyle = "#e11d48";
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.strokeStyle = "#fecdd3";
    ctx.lineWidth = 1;
    ctx.stroke();
    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawPlayer() {
    if (invulnTimer > 0 && Math.floor(invulnTimer * 12) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Shadow on the deck when near/above ground
    const heightAboveDeck = Math.max(0, GROUND_Y - player.radius - player.y);
    const shadowScale = Math.max(0.35, 1 - heightAboveDeck / 260);
    ctx.save();
    ctx.translate(0, GROUND_Y - player.y + 2);
    ctx.scale(shadowScale, 0.28 * shadowScale);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fill();
    ctx.restore();

    ctx.scale(player.facing * player.scaleX, player.scaleY);

    // Boots / legs
    const swing = player.grounded ? Math.sin(elapsed * 14) * (player.vx !== 0 ? 5 : 0) : 4;
    ctx.fillStyle = "#5c4014";
    ctx.fillRect(-10 - swing * 0.5, 14, 8, 9);
    ctx.fillRect(2 + swing * 0.5, 14, 8, 9);

    // Brass compass torso
    ctx.beginPath();
    ctx.arc(0, 0, player.radius - 3, 0, Math.PI * 2);
    ctx.fillStyle = "#16384f";
    ctx.strokeStyle = "#d4a84f";
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(242, 207, 126, 0.45)";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Captain cap brim
    ctx.fillStyle = "#0e2230";
    ctx.fillRect(-16, -player.radius + 1, 32, 6);
    ctx.fillStyle = "#d4a84f";
    ctx.fillRect(-12, -player.radius - 4, 24, 5);

    // Eyes
    ctx.fillStyle = "#fff7dc";
    ctx.beginPath();
    ctx.arc(6, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1e2d";
    ctx.beginPath();
    ctx.arc(7.2, -3, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Small compass emblem on chest
    ctx.fillStyle = "#f2cf7e";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(4, 7);
    ctx.lineTo(0, 12);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();

    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawPlatforms() {
    for (const plat of getCurrentLevel().platforms) {
      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.fillRect(plat.x + 3, plat.y + 5, plat.w, plat.h);

      // Platform surface gradient (ice = zero friction, bronze = high friction)
      const grad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
      if (plat.friction === "zero") {
        grad.addColorStop(0, "#7dd3fc");
        grad.addColorStop(1, "#0369a1");
      } else if (plat.friction === "high") {
        grad.addColorStop(0, "#b45309");
        grad.addColorStop(1, "#451a03");
      } else {
        grad.addColorStop(0, "#8f622a");
        grad.addColorStop(1, "#5c3d16");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      // Border trim
      ctx.strokeStyle =
        plat.friction === "zero" ? "#bae6fd" : plat.friction === "high" ? "#f59e0b" : "#d4a84f";
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);

      // Surface label for friction platforms
      if (plat.friction) {
        ctx.fillStyle = plat.friction === "zero" ? "#082f49" : "#fef3c7";
        ctx.font = "bold 8px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          plat.friction === "zero" ? "ICE" : "GRIP",
          plat.x + plat.w / 2,
          plat.y + plat.h / 2 + 0.5
        );
      }

      // End rivets
      ctx.fillStyle = "#f2cf7e";
      ctx.beginPath();
      ctx.arc(plat.x + 9, plat.y + plat.h / 2, 2.5, 0, Math.PI * 2);
      ctx.arc(plat.x + plat.w - 9, plat.y + plat.h / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCompassDevice() {
    const cx = WIDTH - 64;
    const cy = 64;
    const r = 42;

    ctx.save();
    ctx.translate(cx, cy);

    // Drop shadow
    ctx.beginPath();
    ctx.arc(2, 4, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fill();

    // Outer brass bezel
    const bezelGrad = ctx.createRadialGradient(-10, -10, r * 0.2, 0, 0, r + 4);
    bezelGrad.addColorStop(0, "#f5d78c");
    bezelGrad.addColorStop(0.75, "#c5943a");
    bezelGrad.addColorStop(1, "#6b4a14");
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Dial face
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#0e2436";
    ctx.fill();
    ctx.strokeStyle = "rgba(242, 207, 126, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Degree tick marks
    for (let i = 0; i < 24; i += 1) {
      const a = (i * Math.PI * 2) / 24;
      const major = i % 6 === 0;
      const inner = major ? r - 11 : r - 7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.strokeStyle = major ? "#f2cf7e" : "rgba(242, 207, 126, 0.45)";
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.stroke();
    }

    // Cardinal labels
    ctx.fillStyle = "#f5ebd1";
    ctx.font = "bold 9px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", 0, -r + 16);
    ctx.fillText("S", 0, r - 16);
    ctx.fillText("E", r - 16, 0);
    ctx.fillText("W", -r + 16, 0);

    // Rotating needle
    ctx.save();
    ctx.rotate(needleAngle + Math.PI / 2);
    // North (red) pointer
    ctx.beginPath();
    ctx.moveTo(0, -(r - 10));
    ctx.lineTo(5, 0);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = "#ef4444";
    ctx.fill();

    // South (gold) pointer
    ctx.beginPath();
    ctx.moveTo(0, r - 12);
    ctx.lineTo(5, 0);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = "#f2cf7e";
    ctx.fill();
    ctx.restore();

    // Center pivot cap
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff3c4";
    ctx.fill();
    ctx.strokeStyle = "#7d5b20";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle glass sheen
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Small flip indicator label below compass
    ctx.fillStyle = needleFlipped ? "#f2cf7e" : "rgba(245, 235, 209, 0.65)";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(needleFlipped ? "FLIPPED (F)" : "F / CLICK", 0, r + 15);

    ctx.restore();
  }

  function drawElectricalConnections() {
    const wireColor = needleFlipped ? "#fb923c" : "#38bdf8";
    const glowColor = needleFlipped ? "rgba(251, 146, 60, 0.75)" : "rgba(56, 189, 248, 0.75)";
    const dir = needleFlipped ? -1 : 1;

    // Cable segments: Compass -> Relay -> Dynamo -> Beacon
    const cables = [
      { from: COMPASS_POS, to: DEVICES[1] },
      { from: DEVICES[1], to: DEVICES[0] },
      { from: DEVICES[0], to: DEVICES[2] },
    ];

    // Base copper cables
    for (const c of cables) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c.from.x, c.from.y);
      ctx.lineTo(c.to.x, c.to.y);
      ctx.strokeStyle = "rgba(180, 130, 60, 0.55)";
      ctx.lineWidth = 4;
      ctx.stroke();

      // Inner live wire
      ctx.beginPath();
      ctx.moveTo(c.from.x, c.from.y);
      ctx.lineTo(c.to.x, c.to.y);
      ctx.strokeStyle = wireColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 14]);
      ctx.lineDashOffset = -elapsed * 65 * dir;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();

      // Traveling energy pulse orb
      const t = ((elapsed * 0.48 * dir) % 1 + 1) % 1;
      const px = c.from.x + (c.to.x - c.from.x) * t;
      const py = c.from.y + (c.to.y - c.from.y) * t;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = "#fff7dc";
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    }

    // Draw rotating mechanical machines powered by electricity
    const machineDir = needleFlipped ? -1 : 1;
    const isPowered = state === GAME_STATES.PLAYING;
    const spinSpeed = isPowered ? 2.4 * machineDir : 0.45 * machineDir;

    for (let i = 0; i < DEVICES.length; i += 1) {
      const d = DEVICES[i];
      const angle = elapsed * spinSpeed * (i === 1 ? -1.2 : 1);

      ctx.save();
      ctx.translate(d.x, d.y);

      // Outer rotating gear / turbine blades
      drawGear(
        0,
        0,
        24,
        18,
        i === 0 ? 10 : 8,
        angle,
        "rgba(242, 207, 126, 0.85)",
        "rgba(125, 91, 32, 0.35)"
      );

      // Inner spinning rotor spokes
      ctx.save();
      ctx.rotate(-angle * 1.4);
      ctx.strokeStyle = wireColor;
      ctx.lineWidth = 2;
      for (let s = 0; s < 3; s += 1) {
        const a = (s * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.restore();

      // Brass housing ring
      ctx.fillStyle = "#10283b";
      ctx.strokeStyle = "#d4a84f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing indicator core
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = wireColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = isPowered ? 14 : 6;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Label
      ctx.fillStyle = "rgba(245, 235, 209, 0.85)";
      ctx.font = "bold 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(d.label, 0, 33);
      ctx.restore();
    }
  }

  function drawObstaclesAndDangers() {
    const level = getCurrentLevel();
    // Solid brass-bound wooden crates
    for (const ob of level.obstacles) {
      ctx.save();
      ctx.fillStyle = "#6e471b";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "#d4a84f";
      ctx.lineWidth = 2;
      ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
      ctx.beginPath();
      ctx.moveTo(ob.x, ob.y);
      ctx.lineTo(ob.x + ob.w, ob.y + ob.h);
      ctx.moveTo(ob.x + ob.w, ob.y);
      ctx.lineTo(ob.x, ob.y + ob.h);
      ctx.strokeStyle = "rgba(212, 168, 79, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Dangerous electrical spike zones
    const pulse = 0.65 + Math.sin(elapsed * 8) * 0.35;
    for (const dz of level.dangerZones) {
      ctx.save();
      ctx.fillStyle = `rgba(244, 63, 94, ${0.35 * pulse})`;
      ctx.fillRect(dz.x, dz.y - 4, dz.w, dz.h + 4);

      const spikeCount = Math.floor(dz.w / 12);
      const step = dz.w / spikeCount;
      ctx.fillStyle = "#f43f5e";
      ctx.strokeStyle = "#fecdd3";
      ctx.lineWidth = 1;
      for (let i = 0; i < spikeCount; i += 1) {
        const sx = dz.x + i * step;
        ctx.beginPath();
        ctx.moveTo(sx, dz.y + dz.h);
        ctx.lineTo(sx + step / 2, dz.y);
        ctx.lineTo(sx + step, dz.y + dz.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawLevel1Tutorial() {
    if (selectedLevel !== 0 || state !== GAME_STATES.PLAYING) return;

    const x = 24;
    const y = 24;
    const w = 232;
    const h = 88;

    ctx.save();
    ctx.fillStyle = "rgba(11, 28, 42, 0.78)";
    ctx.strokeStyle = "rgba(212, 168, 79, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f2cf7e";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`LEVEL 1 GUIDE (${score}/${getCurrentLevel().targetScore})`, x + 12, y + 19);

    ctx.fillStyle = "#f5ebd1";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText("1. Move: ← →  or  A / D", x + 12, y + 38);
    ctx.fillText("2. Jump: ↑ / W / Space", x + 12, y + 54);
    ctx.fillText("3. Flip Compass: F / Click", x + 12, y + 70);
    ctx.fillText("4. Collect ★ stars & dodge shards!", x + 12, y + 83);
    ctx.restore();
  }

  function drawCompassTargets() {
    for (const ct of compassTargets) {
      ctx.save();
      ctx.translate(ct.x, ct.y);

      const pulse = 0.75 + Math.sin(elapsed * 5) * 0.25;
      const stroke = ct.activated ? "#38bdf8" : `rgba(242, 207, 126, ${pulse})`;

      // Outer target ring
      ctx.beginPath();
      ctx.arc(0, 0, ct.radius, 0, Math.PI * 2);
      ctx.fillStyle = ct.activated ? "rgba(56, 189, 248, 0.22)" : "rgba(15, 38, 56, 0.75)";
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = ct.activated ? 3 : 2;
      if (!ct.activated) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner rotating compass diamond
      ctx.save();
      ctx.rotate(ct.activated ? elapsed * 1.8 : elapsed * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fillStyle = ct.activated ? "#7dd3fc" : "#d4a84f";
      ctx.fill();
      ctx.restore();

      // Label badge
      ctx.fillStyle = ct.activated ? "#bae6fd" : "#f5ebd1";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ct.activated ? `✓ ${ct.label}` : `TARGET ${ct.label}`, 0, ct.radius + 11);
      ctx.restore();
    }

    // Small active-targets counter when playing
    if (state === GAME_STATES.PLAYING && compassTargets.length > 0) {
      const activeCount = compassTargets.filter((t) => t.activated).length;
      ctx.save();
      ctx.fillStyle = "rgba(11, 28, 42, 0.8)";
      ctx.strokeStyle = activeCount === compassTargets.length ? "#38bdf8" : "rgba(212, 168, 79, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 58, 16, 116, 26, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = activeCount === compassTargets.length ? "#7dd3fc" : "#f2cf7e";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Targets: ${activeCount}/${compassTargets.length}`, WIDTH / 2, 29);
      ctx.restore();
    }
  }

  function drawStorms() {
    for (const st of storms) {
      ctx.save();
      const cx = st.x + st.w / 2;
      const cy = st.y + st.h / 2;

      // Dark storm glow
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(st.x, st.y, st.w, st.h, 16);
      ctx.fill();
      ctx.stroke();

      // Swirling cloud puffs
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(cx - st.w * 0.24, cy - 2, st.h * 0.42, 0, Math.PI * 2);
      ctx.arc(cx, cy - 7, st.h * 0.5, 0, Math.PI * 2);
      ctx.arc(cx + st.w * 0.24, cy - 2, st.h * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Crackling lightning bolt
      if (Math.sin(elapsed * 18 + st.x * 0.1) > 0.25) {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 3, cy + 4);
        ctx.lineTo(cx + 4, cy + 12);
        ctx.lineTo(cx - 2, cy + 12);
        ctx.lineTo(cx + 3, cy + 20);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function draw() {
    drawSeaMapBackground();
    if (getCurrentLevel().showElectricalNetwork) {
      drawElectricalConnections();
    }
    drawPlatforms();
    drawObstaclesAndDangers();
    drawStorms();
    drawCompassTargets();

    for (const s of stars) drawStar(s.x, s.y, s.radius, s.spin);
    for (const h of hazards) drawHazard(h);
    drawPlayer();

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawCompassDevice();
    drawLevel1Tutorial();
  }

  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.05);
    lastTime = timestamp;
    update(dt);
    if (state === GAME_STATES.PLAYING) updateHud();
    draw();
    requestAnimationFrame(loop);
  }

  function bindHold(btn, key) {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      touchInput[key] = true;
    });
    const release = () => {
      touchInput[key] = false;
    };
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  }

  bindHold(leftBtn, "left");
  bindHold(rightBtn, "right");
  jumpBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    touchInput.jumpQueued = true;
  });

  function flipCompassNeedle() {
    if (state !== GAME_STATES.PLAYING) return;
    needleFlipped = !needleFlipped;
    playTone(needleFlipped ? 540 : 380, 0.08, "triangle", 0.05);
    spawnParticles(WIDTH - 64, 64, "#f2cf7e", 8);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 0) flipCompassNeedle();
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "KeyP") {
      if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED) togglePause();
      return;
    }
    if (e.code === "KeyF" && !e.repeat) {
      flipCompassNeedle();
      return;
    }
    if (e.code === "KeyG" && !e.repeat) {
      cycleFrictionMode();
      return;
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  playBtn.addEventListener("click", startGame);
  startLevelBtn.addEventListener("click", startGame);
  instPlayBtn.addEventListener("click", startGame);
  levelSelectBtn.addEventListener("click", () => showPanel(levelPanel));
  instructionsBtn.addEventListener("click", () => showPanel(instructionsPanel));
  levelBackBtn.addEventListener("click", () => showPanel(menuPanel));
  instBackBtn.addEventListener("click", () => showPanel(menuPanel));
  statusMenuBtn.addEventListener("click", goToMenu);
  statusRestartBtn.addEventListener("click", startGame);
  hudPauseBtn.addEventListener("click", togglePause);

  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectedLevel = Number(card.dataset.level) || 0;
      levelCards.forEach((c) => c.classList.toggle("selected", c === card));
    });
  });

  statusActionBtn.addEventListener("click", () => {
    if (state === GAME_STATES.PAUSED) {
      togglePause();
    } else if (state === GAME_STATES.LEVEL_COMPLETE && selectedLevel < LEVELS.length - 1) {
      selectedLevel += 1;
      levelCards.forEach((c) => c.classList.toggle("selected", Number(c.dataset.level) === selectedLevel));
      startGame();
    } else {
      startGame();
    }
  });

  function cycleFrictionMode() {
    frictionIndex = (frictionIndex + 1) % FRICTION_MODES.length;
    const fm = getActiveFrictionMode();
    frictionBtn.textContent = `Friction: ${fm.label}`;
    playTone(fm.id === "zero" ? 720 : fm.id === "high" ? 240 : 440, 0.08, "sine", 0.04);
  }

  frictionBtn.addEventListener("click", cycleFrictionMode);

  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  });

  setGameState(GAME_STATES.MENU);
  updateHud();
  requestAnimationFrame(loop);
})();
