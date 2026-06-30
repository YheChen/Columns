import "./styles.css";
import { Game, type GameEvents } from "./game/Game";
import { CanvasRenderer } from "./rendering/CanvasRenderer";
import { InputManager, type GameAction } from "./input/InputManager";
import { AudioManager } from "./audio/AudioManager";

/** Configure a canvas for crisp rendering on high-DPI displays. */
function setupCanvas(canvas: HTMLCanvasElement, cssW: number, cssH: number): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("2D canvas context unavailable");
  ctx.scale(dpr, dpr);
  return ctx;
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`Missing element #${id}`);
  return el as T;
}

// ---- DOM ----
const boardCanvas = byId<HTMLCanvasElement>("board");
const previewCanvas = byId<HTMLCanvasElement>("preview");
const scoreEl = byId<HTMLSpanElement>("score");
const speedEl = byId<HTMLSpanElement>("speed");
const finalScoreEl = byId<HTMLSpanElement>("final-score");

const overlayStart = byId<HTMLDivElement>("overlay-start");
const overlayPause = byId<HTMLDivElement>("overlay-pause");
const overlayGameOver = byId<HTMLDivElement>("overlay-gameover");

const btnStart = byId<HTMLButtonElement>("btn-start");
const btnRetry = byId<HTMLButtonElement>("btn-retry");
const btnMute = byId<HTMLButtonElement>("btn-mute");

const boardCtx = setupCanvas(boardCanvas, CanvasRenderer.boardWidth, CanvasRenderer.boardHeight);
const previewCtx = setupCanvas(
  previewCanvas,
  CanvasRenderer.previewWidth,
  CanvasRenderer.previewHeight,
);

// ---- Wiring ----
const audio = new AudioManager();
const renderer = new CanvasRenderer(boardCtx, previewCtx);

const events: GameEvents = {
  onMove: () => audio.move(),
  onRotate: () => audio.rotate(),
  onLock: () => audio.lock(),
  onClear: () => audio.clear(),
  onSpawn: () => {},
  onGameOver: () => {
    audio.stopMusic();
    audio.gameOver();
  },
};

const game = new Game(events);

const input = new InputManager((action: GameAction) => {
  const now = performance.now();
  switch (action) {
    case "left":
      game.moveLeft();
      break;
    case "right":
      game.moveRight();
      break;
    case "rotate":
      game.rotate();
      break;
    case "softdrop":
      game.softStep(now);
      break;
    case "pause":
      if (game.status === "playing" || game.status === "paused") {
        game.togglePause(now);
        if (game.status === "paused") audio.pauseMusic();
        else audio.resumeMusic();
      }
      break;
    case "restart":
      restartGame();
      break;
  }
});

function startGame(): void {
  if (game.status === "playing" || game.status === "paused") return;
  void audio.init().then(() => audio.startMusic());
  game.start(performance.now());
}

function restartGame(): void {
  void audio.init().then(() => audio.startMusic());
  game.restart(performance.now());
}

btnStart.addEventListener("click", startGame);
btnRetry.addEventListener("click", restartGame);
btnMute.addEventListener("click", () => {
  void audio.init();
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? "🔇 Unmute" : "🔊 Mute";
});

// ---- Overlay / HUD sync ----
let lastStatus = "";

function syncUI(): void {
  scoreEl.textContent = String(game.score);
  speedEl.textContent = `${game.speedMultiplier.toFixed(1)}×`;

  if (game.status !== lastStatus) {
    overlayStart.classList.toggle("hidden", game.status !== "ready");
    overlayPause.classList.toggle("hidden", game.status !== "paused");
    overlayGameOver.classList.toggle("hidden", game.status !== "gameover");
    if (game.status === "gameover") finalScoreEl.textContent = String(game.score);
    lastStatus = game.status;
  }
}

// ---- Game loop: MARS syscall 32 (sleep) -> requestAnimationFrame ----
function loop(): void {
  const now = performance.now();
  game.setSoftDrop(input.isSoftDropHeld());
  game.update(now);
  renderer.render(game);
  syncUI();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
