/**
 * Game constants translated directly from columns.asm.
 *
 * Original bitmap layout: 256x256 display, 8x8 px units => 32x32 grid of cells.
 * The playfield was a 6-wide x 17-tall interior region (COLS / ROWS below),
 * with one extra "buffer" row above it where a new column's top block spawns
 * (VRAM row 3, just inside the top border). We reproduce that geometry exactly.
 */

// ---- Playfield geometry (ASM: COLS=6, ROWS=17) ----
export const COLS = 6;
export const ROWS = 17; // logical match rows, indices 0..16
export const VISIBLE_ROWS = ROWS + 1; // +1 spawn buffer row rendered at the top

// ASM spawns the column at cur_col=3 (0-based middle column) with the top
// block one row above the playfield (logical row -1 => the buffer row).
export const SPAWN_COL = 3;
export const SPAWN_TOP_ROW = -1;

export const PIECE_SIZE = 3; // vertical 3-block column
export const QUEUE_SIZE = 5; // ASM keeps a 5-deep preview queue (next_*_q)

// A run of this many same-colored cells clears (ASM scans use `>= 3`).
export const MIN_RUN = 3;

// ---- Colors (ASM COLOR_TABLE): red, orange, yellow, green, blue, purple ----
export const COLORS: readonly string[] = [
  "#FF4040", // red
  "#FF8000", // orange
  "#FFFF40", // yellow
  "#40FF40", // green
  "#4040FF", // blue
  "#A040FF", // purple
];
export const NUM_COLORS = COLORS.length;

export const BORDER_COLOR = "#808080"; // ASM GREY (borders, pause bars, game-over text)
export const EMPTY_COLOR = "#0a0a14"; // empty cell background
export const GRID_LINE = "#1b1b29";

// ---- Speed / drop timing (ASM Milestone 4) ----
// interval_ms = INTERVAL_NUMERATOR / speed_m10   (ASM compute_interval_ms: 20000 / speed_m10)
export const INTERVAL_NUMERATOR = 20000;
export const START_SPEED_M10 = 5; // ASM main: li $t2,5 ; sw speed_m10 (=> 4000ms first drop)
export const SPEED_MAX_M10 = 30; // cap at 3.0x
export const SPEED_BUMP_DELTA = 1; // +0.1x
export const SPEED_BUMP_MS = 10000; // bump speed every 10 seconds

// Soft-drop step interval while the drop key is held (browser enhancement;
// the original required repeated taps because of its key debounce).
export const SOFT_DROP_INTERVAL_MS = 45;

// ---- Rendering ----
export const CELL_PX = 28;
export const PREVIEW_CELL_PX = 16;
export const PREVIEW_GAP_PX = 10;

// ---- Scoring (NOT in the original ASM; added for the web remake) ----
export const SCORE_PER_CELL = 10;
