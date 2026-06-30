import { COLS, ROWS } from "./constants";
import { collapseColumns, findMarks } from "./matching";
import { pieceCells } from "./Piece";
import type { Cell, Piece } from "./types";

/**
 * The playfield grid and all collision / match-resolution logic.
 *
 * Collision rules mirror the ASM (can_move_left/right/down, can_spawn_at):
 *  - side and floor borders block movement,
 *  - the spawn buffer (row < 0) is always free.
 */
export class Board {
  /** grid[row][col]; row 0 is the top match row, row ROWS-1 the floor row. */
  readonly grid: Cell[][];

  constructor() {
    this.grid = Board.emptyGrid();
  }

  private static emptyGrid(): Cell[][] {
    return Array.from({ length: ROWS }, () => new Array<Cell>(COLS).fill(null));
  }

  reset(): void {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) this.grid[r][c] = null;
    }
  }

  /** A cell position is free if in-bounds-and-empty, or in the spawn buffer. */
  isFree(row: number, col: number): boolean {
    if (col < 0 || col >= COLS) return false; // left/right border
    if (row >= ROWS) return false; // floor border
    if (row < 0) return true; // spawn buffer above the playfield
    return this.grid[row][col] === null;
  }

  // ASM can_move_left / can_move_right: the neighbor of all three blocks is empty.
  canMoveLeft(p: Piece): boolean {
    return [0, 1, 2].every((i) => this.isFree(p.topRow + i, p.col - 1));
  }

  canMoveRight(p: Piece): boolean {
    return [0, 1, 2].every((i) => this.isFree(p.topRow + i, p.col + 1));
  }

  // ASM can_move_down: only the cell directly below the bottom block matters,
  // since the column falls as a unit (top+3 rows).
  canMoveDown(p: Piece): boolean {
    return this.isFree(p.topRow + 3, p.col);
  }

  // ASM can_spawn_at: all three target cells must be empty.
  canPlace(p: Piece): boolean {
    return [0, 1, 2].every((i) => this.isFree(p.topRow + i, p.col));
  }

  /** Write the piece's colors into the grid (skipping any buffer-row cell). */
  lock(p: Piece): void {
    for (const { row, col, color } of pieceCells(p)) {
      if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
        this.grid[row][col] = color;
      }
    }
  }

  /** ASM game_over_if_top_filled: any non-empty cell in the top match row. */
  isTopRowFilled(): boolean {
    return this.grid[0].some((cell) => cell !== null);
  }

  /**
   * ASM resolve_matches: repeatedly scan -> erase marked -> apply gravity until
   * no marks remain (handles cascades). Returns the number of cells cleared in
   * each cascade step, so the caller can apply combo scoring.
   */
  resolveMatches(): number[] {
    const clearedPerStep: number[] = [];

    for (;;) {
      const marks = findMarks(this.grid);
      let count = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (marks[r][c]) {
            this.grid[r][c] = null;
            count++;
          }
        }
      }
      if (count === 0) break;
      clearedPerStep.push(count);
      collapseColumns(this.grid);
    }

    return clearedPerStep;
  }
}
