(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const livesEl = document.getElementById("lives");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayMessage = document.getElementById("overlayMessage");
  const overlayScore = document.getElementById("overlayScore");
  const startBtn = document.getElementById("startBtn");
  const muteBtn = document.getElementById("muteBtn");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const BEST_KEY = "compass_catcher_best";

  let state = "menu"; // menu | playing | paused | gameover
  let score = 0;
  let best = Number(localStorage.getItem(BEST_KEY) || 0);
  let lives = 3;
  let lastTime = 0;
  let starTimer = 0;
  let hazardTimer = 0;
  let invulnTimer = 0;
  let muted = true;
  let audioCtx = null;

  const keys = new Set();
  const pointer = { active: false, x: WIDTH / 2, y: HEIGHT - 70 };

  const player = {
    x: WIDTH / 2,
    y: HEIGHT - 70,
    radius: 18,
    speed: 360,
    angle: -Math.PI / 2,
  };

  let stars = [];
  let hazards = [];
  let particles = [];
  const bgDots = Array.from({ length: 48 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    r: Math.random() * 1.6 + 0.5,
    a: Math.random() * 0.45 + 0.15,
  }));

  bestEl.textContent = String(best);

  function playTone(freq, duration, type = "sine", gainVal = 0.06) {
    if (muted) return;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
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
  }

  function resetGame() {
    score = 0;
    lives = 3;
    starTimer = 0.25;
    hazardTimer = 0.8;
    invulnTimer = 0;
    stars = [];
    hazards = [];
    particles = [];
    player.x = WIDTH / 2;
    player.y = HEIGHT - 70;
    player.angle = -Math.PI / 2;
    updateHud();
  }

  function showOverlay(title, message, buttonText, finalScoreText = "") {
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    startBtn.textContent = buttonText;
    if (finalScoreText) {
      overlayScore.textContent = finalScoreText;
      overlayScore.hidden = false;
    } else {
      overlayScore.hidden = true;
    }
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function startGame() {
    resetGame();
    state = "playing";
    hideOverlay();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      showOverlay("Paused", "Take a breather. Press Space or Resume to continue.", "Resume");
    } else if (state === "paused") {
      state = "playing";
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
    stars.push({
      x: 28 + Math.random() * (WIDTH - 56),
      y: -20,
      radius: 12,
      speed: 120 + Math.random() * 60 + Math.min(score * 1.2, 140),
      spin: Math.random() * Math.PI * 2,
    });
  }

  function spawnHazard() {
    const size = 14 + Math.random() * 8;
    hazards.push({
      x: 28 + Math.random() * (WIDTH - 56),
      y: -24,
      radius: size,
      speed: 150 + Math.random() * 75 + Math.min(score * 1.8, 220),
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 4,
    });
  }

  function update(dt) {
    if (state !== "playing") return;

    const prevX = player.x;
    const prevY = player.y;

    let dx = 0;
    let dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

    if (dx !== 0 || dy !== 0) {
      pointer.active = false;
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.speed * dt;
      player.y += (dy / len) * player.speed * dt;
    } else if (pointer.active) {
      const lerp = 1 - Math.exp(-12 * dt);
      player.x += (pointer.x - player.x) * lerp;
      player.y += (pointer.y - player.y) * lerp;
    }

    player.x = Math.max(player.radius + 6, Math.min(WIDTH - player.radius - 6, player.x));
    player.y = Math.max(player.radius + 6, Math.min(HEIGHT - player.radius - 6, player.y));

    if (Math.hypot(player.x - prevX, player.y - prevY) > 0.6) {
      player.angle = Math.atan2(player.y - prevY, player.x - prevX);
    }

    if (invulnTimer > 0) invulnTimer -= dt;

    starTimer -= dt;
    if (starTimer <= 0) {
      spawnStar();
      starTimer = Math.max(0.45, 0.95 - score * 0.002);
    }

    hazardTimer -= dt;
    if (hazardTimer <= 0) {
      spawnHazard();
      hazardTimer = Math.max(0.35, 1.05 - score * 0.003);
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
        spawnParticles(s.x, s.y, "#facc15", 10);
        playTone(660, 0.09, "triangle", 0.05);
        stars.splice(i, 1);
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
          state = "gameover";
          showOverlay(
            "Game Over",
            "Nice run! Try again to beat your best score.",
            "Play Again",
            `Final Score: ${score}`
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
    ctx.fillStyle = "#facc15";
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.restore();
  }

  function drawHazard(h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.beginPath();
    ctx.moveTo(0, -h.radius);
    ctx.lineTo(h.radius * 0.85, 0);
    ctx.lineTo(0, h.radius);
    ctx.lineTo(-h.radius * 0.85, 0);
    ctx.closePath();
    ctx.fillStyle = "#f43f5e";
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer() {
    if (invulnTimer > 0 && Math.floor(invulnTimer * 12) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Outer glow ring
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.stroke();

    // Compass needle
    ctx.beginPath();
    ctx.moveTo(player.radius * 0.72, 0);
    ctx.lineTo(-player.radius * 0.48, -player.radius * 0.42);
    ctx.lineTo(-player.radius * 0.25, 0);
    ctx.lineTo(-player.radius * 0.48, player.radius * 0.42);
    ctx.closePath();
    ctx.fillStyle = "#e0f2fe";
    ctx.fill();

    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Subtle background grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 40; x < WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    for (let y = 40; y < HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Ambient background stars
    for (const d of bgDots) {
      ctx.fillStyle = `rgba(226, 232, 240, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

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
  }

  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.05);
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * WIDTH;
    pointer.y = ((clientY - rect.top) / rect.height) * HEIGHT;
    pointer.active = true;
  }

  canvas.addEventListener("pointermove", (e) => {
    if (state === "playing") updatePointer(e.clientX, e.clientY);
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (state === "playing") updatePointer(e.clientX, e.clientY);
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "Space" || e.code === "KeyP") {
      if (state === "playing" || state === "paused") togglePause();
      return;
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", () => {
    if (state === "paused") {
      togglePause();
    } else {
      startGame();
    }
  });

  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  });

  updateHud();
  requestAnimationFrame(loop);
})();
