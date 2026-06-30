import {
  INTERVAL_NUMERATOR,
  SCORE_PER_CELL,
  SOFT_DROP_INTERVAL_MS,
  SPEED_BUMP_DELTA,
  SPEED_BUMP_MS,
  SPEED_MAX_M10,
  START_SPEED_M10,
} from "./constants";
import { Board } from "./Board";
import { PieceQueue, rotatePiece } from "./Piece";
import type { ColorTriple, GameStatus, Piece } from "./types";

/** Hooks for audio / feedback. The Game stays free of any I/O. */
export interface GameEvents {
  onMove(): void;
  onRotate(): void;
  onLock(): void;
  onClear(cleared: number, chains: number): void;
  onGameOver(): void;
  onSpawn(): void;
}

const noopEvents: GameEvents = {
  onMove: () => {},
  onRotate: () => {},
  onLock: () => {},
  onClear: () => {},
  onGameOver: () => {},
  onSpawn: () => {},
};

/**
 * The game state machine. Timing uses millisecond timestamps from
 * performance.now() (MARS syscall 30); update() is driven by rAF (syscall 32).
 */
export class Game {
  readonly board = new Board();
  readonly queue = new PieceQueue();

  status: GameStatus = "ready";
  piece: Piece;
  score = 0;

  // ASM Milestone 4 timing state.
  private speedM10 = START_SPEED_M10;
  private nextDropMs = 0;
  private nextSpeedBumpMs = 0;
  private pausedAt = 0;
  private softDropActive = false;

  private readonly events: GameEvents;

  constructor(events: GameEvents = noopEvents) {
    this.events = events;
    this.piece = this.queue.next();
  }

  /** ASM compute_interval_ms: 20000 / speed_m10. */
  private interval(): number {
    return INTERVAL_NUMERATOR / this.speedM10;
  }

  get speedMultiplier(): number {
    return this.speedM10 / 10;
  }

  get nextColumns(): ColorTriple[] {
    return this.queue.peek();
  }

  /** Begin a fresh game (used both for the first start and for restarts). */
  start(now: number): void {
    this.board.reset();
    this.queue.reset();
    this.piece = this.queue.next();
    this.score = 0;
    this.speedM10 = START_SPEED_M10;
    this.nextDropMs = now + this.interval();
    this.nextSpeedBumpMs = now + SPEED_BUMP_MS;
    this.softDropActive = false;
    this.status = "playing";
  }

  restart(now: number): void {
    this.start(now);
  }

  togglePause(now: number): void {
    if (this.status === "playing") {
      this.status = "paused";
      this.pausedAt = now;
    } else if (this.status === "paused") {
      const delta = now - this.pausedAt;
      this.nextDropMs += delta;
      this.nextSpeedBumpMs += delta;
      this.status = "playing";
    }
  }

  setSoftDrop(active: boolean): void {
    this.softDropActive = active;
  }

  moveLeft(): void {
    if (this.status !== "playing") return;
    if (this.board.canMoveLeft(this.piece)) {
      this.piece.col--;
      this.events.onMove();
    }
  }

  moveRight(): void {
    if (this.status !== "playing") return;
    if (this.board.canMoveRight(this.piece)) {
      this.piece.col++;
      this.events.onMove();
    }
  }

  rotate(): void {
    if (this.status !== "playing") return;
    rotatePiece(this.piece);
    this.events.onRotate();
  }

  /** One immediate soft-drop step (on key press). Holding is handled in update(). */
  softStep(now: number): void {
    if (this.status !== "playing") return;
    if (this.board.canMoveDown(this.piece)) {
      this.piece.topRow++;
      this.nextDropMs = now + (this.softDropActive ? SOFT_DROP_INTERVAL_MS : this.interval());
      this.events.onMove();
    }
  }

  /** Main tick: speed bumps, gravity drop, and landing/lock detection. */
  update(now: number): void {
    if (this.status !== "playing") return;

    // ASM ad_bump_check: bump speed while past the next bump deadline.
    while (now >= this.nextSpeedBumpMs) {
      this.speedM10 = Math.min(SPEED_MAX_M10, this.speedM10 + SPEED_BUMP_DELTA);
      this.nextSpeedBumpMs += SPEED_BUMP_MS;
    }

    // When holding soft drop, pull the next drop forward for a responsive feel.
    if (this.softDropActive) {
      this.nextDropMs = Math.min(this.nextDropMs, now + SOFT_DROP_INTERVAL_MS);
    }

    // ASM auto_drop_if_due: step down one row when the deadline passes.
    if (now >= this.nextDropMs) {
      if (this.board.canMoveDown(this.piece)) this.piece.topRow++;
      const step = this.softDropActive ? SOFT_DROP_INTERVAL_MS : this.interval();
      this.nextDropMs = now + step;
    }

    // ASM check_collisions runs every frame: a resting column locks immediately.
    if (!this.board.canMoveDown(this.piece)) {
      this.lockAndSpawn(now);
    }
  }

  private lockAndSpawn(now: number): void {
    this.board.lock(this.piece);
    this.events.onLock();

    // ASM resolve_matches: cascade of clears + gravity.
    const cleared = this.board.resolveMatches();
    if (cleared.length > 0) {
      let total = 0;
      let points = 0;
      cleared.forEach((count, i) => {
        total += count;
        points += count * SCORE_PER_CELL * (i + 1); // combo multiplier per cascade step
      });
      this.score += points;
      this.events.onClear(total, cleared.length);
    }

    // ASM create_column: spawn next; game over if the top row is filled or the
    // spawn cells are blocked (can_spawn_at fails -> enter_game_over).
    const next = this.queue.next();
    if (this.board.isTopRowFilled() || !this.board.canPlace(next)) {
      this.piece = next;
      this.status = "gameover";
      this.events.onGameOver();
      return;
    }

    this.piece = next;
    this.nextDropMs = now + this.interval();
    this.events.onSpawn();
  }
}
