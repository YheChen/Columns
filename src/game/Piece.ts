import { NUM_COLORS, QUEUE_SIZE, SPAWN_COL, SPAWN_TOP_ROW } from "./constants";
import type { ColorTriple, Piece } from "./types";

/**
 * MARS syscall 42 (random int in [lower, upper)) -> JS Math.random.
 * The ASM used `li $a0,0; li $a1,6` for color indices.
 */
export function randColorIndex(): number {
  return Math.floor(Math.random() * NUM_COLORS);
}

/**
 * Three independent random colors, matching how the ASM filled
 * next_top_q / next_mid_q / next_bot_q with separate RNG calls per cell.
 */
export function randomColors(): ColorTriple {
  return [randColorIndex(), randColorIndex(), randColorIndex()];
}

export function createPiece(colors: ColorTriple): Piece {
  return { col: SPAWN_COL, topRow: SPAWN_TOP_ROW, colors: [...colors] as ColorTriple };
}

/**
 * on_w in the ASM: top = mid, mid = bot, bot = old top.
 * i.e. the three colors cycle upward: [t, m, b] -> [m, b, t].
 */
export function rotatePiece(p: Piece): void {
  const [t, m, b] = p.colors;
  p.colors = [m, b, t];
}

/** The three (row, col, color) cells of the piece, top to bottom. */
export function pieceCells(p: Piece): { row: number; col: number; color: number }[] {
  return p.colors.map((color, i) => ({ row: p.topRow + i, col: p.col, color }));
}

/**
 * The 5-deep preview queue from the ASM (next_*_q). The head becomes the live
 * column; a fresh random column is appended to keep the queue full.
 */
export class PieceQueue {
  private queue: ColorTriple[] = [];

  constructor() {
    this.refill();
  }

  private refill(): void {
    while (this.queue.length < QUEUE_SIZE) {
      this.queue.push(randomColors());
    }
  }

  /** Pop the head as a live piece and top the queue back up. */
  next(): Piece {
    const colors = this.queue.shift() ?? randomColors();
    this.refill();
    return createPiece(colors);
  }

  /** The upcoming columns (for the preview), oldest first. */
  peek(): ColorTriple[] {
    return this.queue.map((c) => [...c] as ColorTriple);
  }

  reset(): void {
    this.queue = [];
    this.refill();
  }
}
