import { COLS, MIN_RUN, ROWS } from "./constants";
import type { Cell } from "./types";

/**
 * Match detection, translated from the ASM scan routines:
 *   scan_horizontal, scan_vertical, scan_diag_dr, scan_diag_dl.
 * Each marks any run of >= MIN_RUN same-colored, non-empty cells.
 *
 * The four directions (dr, dc):
 *   horizontal  (0, 1)
 *   vertical    (1, 0)
 *   diag down-right (1, 1)
 *   diag down-left  (1, -1)
 */
const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

/** Build a fresh ROWS x COLS boolean grid of marks (mirrors mark_grid). */
function emptyMarks(): boolean[][] {
  return Array.from({ length: ROWS }, () => new Array<boolean>(COLS).fill(false));
}

function markRun(
  marks: boolean[][],
  line: ReadonlyArray<readonly [number, number]>,
  start: number,
  end: number,
): void {
  for (let k = start; k < end; k++) {
    const cell = line[k];
    marks[cell[0]][cell[1]] = true;
  }
}

function scanDirection(grid: Cell[][], marks: boolean[][], dr: number, dc: number): void {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Only walk a line from its starting cell (no in-bounds predecessor).
      if (inBounds(r - dr, c - dc)) continue;

      // Collect every cell along this line.
      const line: [number, number][] = [];
      let rr = r;
      let cc = c;
      while (inBounds(rr, cc)) {
        line.push([rr, cc]);
        rr += dr;
        cc += dc;
      }

      // Find maximal runs of equal, non-empty color (>= MIN_RUN -> mark).
      let runColor: Cell = null;
      let runStart = 0;
      for (let i = 0; i < line.length; i++) {
        const color = grid[line[i][0]][line[i][1]];
        if (color !== null && color === runColor) continue; // extend current run
        if (runColor !== null && i - runStart >= MIN_RUN) markRun(marks, line, runStart, i);
        runColor = color;
        runStart = i;
      }
      if (runColor !== null && line.length - runStart >= MIN_RUN) {
        markRun(marks, line, runStart, line.length);
      }
    }
  }
}

/** Compute the full mark grid for the four scan directions. */
export function findMarks(grid: Cell[][]): boolean[][] {
  const marks = emptyMarks();
  for (const [dr, dc] of DIRECTIONS) scanDirection(grid, marks, dr, dc);
  return marks;
}

/**
 * apply_gravity in the ASM: collapse each of the 6 columns downward so that
 * existing cells fall to fill gaps left by cleared cells.
 */
export function collapseColumns(grid: Cell[][]): void {
  for (let c = 0; c < COLS; c++) {
    let writeRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const color = grid[r][c];
      if (color !== null) {
        grid[writeRow][c] = color;
        if (writeRow !== r) grid[r][c] = null;
        writeRow--;
      }
    }
    for (; writeRow >= 0; writeRow--) grid[writeRow][c] = null;
  }
}
