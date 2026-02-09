const GRID_SIZE = 20;
const TICK_MS = 140;

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const boardElement = document.getElementById("board");
const scoreElement = document.getElementById("score");
const statusElement = document.getElementById("status");
const restartButton = document.getElementById("restart");
const pauseButton = document.getElementById("pause");

let boardCells = [];
let state = null;
let timerId = null;
let isPaused = false;
let queuedDirection = null;

function createEmptyBoard() {
  boardElement.innerHTML = "";
  boardCells = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    boardElement.appendChild(cell);
    boardCells.push(cell);
  }
}

function indexFromPosition(position) {
  return position.y * GRID_SIZE + position.x;
}

function randomFreeCell(snake) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const freeCells = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (freeCells.length === 0) {
    return null;
  }
  return freeCells[Math.floor(Math.random() * freeCells.length)];
}

function initialState() {
  const startX = Math.floor(GRID_SIZE / 2);
  const startY = Math.floor(GRID_SIZE / 2);
  const snake = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  return {
    snake,
    direction: "right",
    nextDirection: "right",
    food: randomFreeCell(snake),
    score: 0,
    isGameOver: false,
  };
}

function resetGame() {
  state = initialState();
  queuedDirection = null;
  isPaused = false;
  statusElement.textContent = "";
  pauseButton.textContent = "Pause";
  render();
  startLoop();
}

function setDirection(nextDirection) {
  if (!DIRECTIONS[nextDirection]) {
    return;
  }
  if (OPPOSITES[nextDirection] === state.direction) {
    return;
  }
  queuedDirection = nextDirection;
}

function step(currentState) {
  const direction = queuedDirection ?? currentState.direction;
  const vector = DIRECTIONS[direction];
  const head = currentState.snake[0];
  const nextHead = { x: head.x + vector.x, y: head.y + vector.y };

  const hitsWall =
    nextHead.x < 0 ||
    nextHead.x >= GRID_SIZE ||
    nextHead.y < 0 ||
    nextHead.y >= GRID_SIZE;

  const hitsSelf = currentState.snake.some(
    (segment, index) =>
      index !== currentState.snake.length - 1 &&
      segment.x === nextHead.x &&
      segment.y === nextHead.y
  );

  if (hitsWall || hitsSelf) {
    return { ...currentState, isGameOver: true };
  }

  const nextSnake = [nextHead, ...currentState.snake];
  let food = currentState.food;
  let score = currentState.score;

  if (food && nextHead.x === food.x && nextHead.y === food.y) {
    score += 1;
    food = randomFreeCell(nextSnake);
  } else {
    nextSnake.pop();
  }

  return {
    ...currentState,
    snake: nextSnake,
    direction,
    food,
    score,
    isGameOver: false,
  };
}

function render() {
  boardCells.forEach((cell) => {
    cell.className = "cell";
  });

  state.snake.forEach((segment, index) => {
    const cell = boardCells[indexFromPosition(segment)];
    if (!cell) {
      return;
    }
    cell.classList.add("snake");
    if (index === 0) {
      cell.classList.add("head");
    }
  });

  if (state.food) {
    const foodCell = boardCells[indexFromPosition(state.food)];
    if (foodCell) {
      foodCell.classList.add("food");
    }
  }

  scoreElement.textContent = String(state.score);
}

function loop() {
  if (isPaused || state.isGameOver) {
    return;
  }
  state = step(state);
  queuedDirection = null;
  render();
  if (state.isGameOver) {
    statusElement.textContent = "Game over. Press Restart to play again.";
  }
}

function startLoop() {
  clearInterval(timerId);
  timerId = setInterval(loop, TICK_MS);
}

function togglePause() {
  if (state.isGameOver) {
    return;
  }
  isPaused = !isPaused;
  pauseButton.textContent = isPaused ? "Resume" : "Pause";
  statusElement.textContent = isPaused ? "Paused" : "";
}

function handleKey(event) {
  const key = event.key.toLowerCase();
  if (key === "arrowup" || key === "w") {
    setDirection("up");
  } else if (key === "arrowdown" || key === "s") {
    setDirection("down");
  } else if (key === "arrowleft" || key === "a") {
    setDirection("left");
  } else if (key === "arrowright" || key === "d") {
    setDirection("right");
  } else if (key === " ") {
    togglePause();
  }
}

createEmptyBoard();
resetGame();

window.addEventListener("keydown", handleKey);
restartButton.addEventListener("click", resetGame);
pauseButton.addEventListener("click", togglePause);

boardElement.addEventListener("touchstart", (event) => {
  const target = event.target.closest("[data-direction]");
  if (target) {
    setDirection(target.dataset.direction);
  }
});

Array.from(document.querySelectorAll(".control")).forEach((button) => {
  button.addEventListener("click", () => {
    setDirection(button.dataset.direction);
  });
});
