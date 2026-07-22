(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const gridSize = 24;
  const cellSize = canvas.width / gridSize;
  const tickRate = 120;
  const highScoreKey = "snake-protocol-high-score";
  const directions = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  const elements = {
    overlay: document.querySelector("#game-overlay"), overlayTitle: document.querySelector("#overlay-title"),
    overlayMessage: document.querySelector("#overlay-message"), status: document.querySelector("#game-status"),
    score: document.querySelector("#score"), highScore: document.querySelector("#high-score"),
    start: document.querySelector("#start-button"), pause: document.querySelector("#pause-button"), restart: document.querySelector("#restart-button")
  };

  let snake = [];
  let food = null;
  let enemy = null;
  let direction = directions.right;
  let nextDirection = directions.right;
  let score = 0;
  let timerId = null;
  let running = false;
  let paused = false;
  let highScore = readHighScore();

  function readHighScore() {
    try { return Number.parseInt(localStorage.getItem(highScoreKey) || "0", 10) || 0; } catch { return 0; }
  }

  function saveHighScore() {
    try { localStorage.setItem(highScoreKey, String(highScore)); } catch { /* Storage may be unavailable. */ }
  }

  function resetState() {
    snake = [{ x: 12, y: 12 }, { x: 11, y: 12 }, { x: 10, y: 12 }];
    direction = directions.right;
    nextDirection = directions.right;
    score = 0;
    food = randomFreeCell();
    enemy = { x: 4, y: 4, direction: directions.right };
    updateScore();
    render();
  }

  function randomFreeCell() {
    const open = [];
    for (let y = 0; y < gridSize; y += 1) {
      for (let x = 0; x < gridSize; x += 1) {
        if (!snake.some((part) => part.x === x && part.y === y) && (!enemy || enemy.x !== x || enemy.y !== y)) open.push({ x, y });
      }
    }
    return open[Math.floor(Math.random() * open.length)] || { x: 2, y: 2 };
  }

  function updateScore() {
    elements.score.textContent = String(score);
    elements.highScore.textContent = String(highScore);
  }

  function setOverlay(title, message, visible = true) {
    elements.overlayTitle.textContent = title;
    elements.overlayMessage.textContent = message;
    const blocksBoard = title !== "READY" && title !== "GAME OVER";
    elements.overlay.hidden = !visible || !blocksBoard;
  }

  function startGame() {
    if (running && !paused) return;
    if (!running) resetState();
    running = true;
    paused = false;
  elements.overlay.hidden = true;
    elements.status.textContent = "게임 진행 중";
    elements.start.disabled = true;
    elements.pause.disabled = false;
    if (timerId === null) timerId = window.setInterval(tick, tickRate);
  }

  function pauseGame() {
    if (!running) return;
    paused = !paused;
    if (paused) {
      clearTimer();
      setOverlay("PAUSED", "PAUSE를 눌러 계속하세요.");
      elements.status.textContent = "일시정지됨";
      elements.pause.textContent = "RESUME";
    } else {
      elements.overlay.hidden = true;
      elements.status.textContent = "게임 진행 중";
      elements.pause.textContent = "PAUSE";
      if (timerId === null) timerId = window.setInterval(tick, tickRate);
    }
  }

  function restartGame() {
    clearTimer();
    running = false;
    paused = false;
    elements.pause.textContent = "PAUSE";
    elements.pause.disabled = true;
    elements.start.disabled = false;
    resetState();
    setOverlay("READY", "START를 눌러 게임을 시작하세요.");
    elements.status.textContent = "게임 준비 완료";
  }

  function clearTimer() {
    if (timerId !== null) window.clearInterval(timerId);
    timerId = null;
  }

  function tick() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    moveEnemy();
    if (isCollision(head)) { endGame(); return; }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      if (score > highScore) { highScore = score; saveHighScore(); }
      food = randomFreeCell();
      elements.status.textContent = `데이터 수집 성공 · ${score}점`;
    } else snake.pop();
    render();
  }

  function moveEnemy() {
    const options = Object.values(directions).filter((candidate) => candidate.x !== -enemy.direction.x || candidate.y !== -enemy.direction.y)
      .map((candidate) => ({ direction: candidate, x: enemy.x + candidate.x, y: enemy.y + candidate.y }))
      .filter((candidate) => candidate.x >= 0 && candidate.x < gridSize && candidate.y >= 0 && candidate.y < gridSize);
    const preferred = options.filter((candidate) => !snake.some((part) => part.x === candidate.x && part.y === candidate.y));
    const choices = preferred.length ? preferred : options;
    if (choices.length) {
      const choice = choices[Math.floor(Math.random() * choices.length)];
      enemy = { x: choice.x, y: choice.y, direction: choice.direction };
    }
  }

  function isCollision(head) {
    return head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize || snake.some((part) => part.x === head.x && part.y === head.y) || (enemy.x === head.x && enemy.y === head.y);
  }

  function endGame() {
    clearTimer();
    running = false;
    paused = false;
    elements.pause.disabled = true;
    elements.start.disabled = false;
    setOverlay("GAME OVER", `최종 점수 ${score}점 · RESTART로 재시작하세요.`);
    elements.status.textContent = "게임 오버";
    render();
  }

  function setDirection(name) {
    const candidate = directions[name];
    if (!candidate || (candidate.x + nextDirection.x === 0 && candidate.y + nextDirection.y === 0)) return;
    nextDirection = candidate;
  }

  function render() {
    context.fillStyle = "#020805";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(89, 255, 155, .08)";
    context.lineWidth = 1;
    for (let i = 0; i <= gridSize; i += 1) { const p = i * cellSize; context.beginPath(); context.moveTo(p, 0); context.lineTo(p, canvas.height); context.stroke(); context.beginPath(); context.moveTo(0, p); context.lineTo(canvas.width, p); context.stroke(); }
    drawCell(food, "#b8ffcf", true);
    drawCell(enemy, "#ff7b86");
    snake.forEach((part, index) => drawCell(part, index === 0 ? "#b8ffcf" : "#59ff9b"));
    updateScore();
  }

  function drawCell(cell, color, circle = false) {
    if (!cell) return;
    context.fillStyle = color;
    const padding = 2;
    if (circle) { context.beginPath(); context.arc(cell.x * cellSize + cellSize / 2, cell.y * cellSize + cellSize / 2, cellSize / 3, 0, Math.PI * 2); context.fill(); }
    else context.fillRect(cell.x * cellSize + padding, cell.y * cellSize + padding, cellSize - padding * 2, cellSize - padding * 2);
  }

  elements.start.addEventListener("click", startGame);
  elements.pause.addEventListener("click", pauseGame);
  elements.restart.addEventListener("click", restartGame);
  document.querySelectorAll("[data-direction]").forEach((button) => button.addEventListener("click", () => setDirection(button.dataset.direction)));
  document.addEventListener("keydown", (event) => {
    const keyMap = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
    if (keyMap[event.key]) { event.preventDefault(); setDirection(keyMap[event.key]); }
    if (event.key.toLowerCase() === "p") pauseGame();
  });
  resetState();
  setOverlay("READY", "START를 눌러 게임을 시작하세요.");
})();
