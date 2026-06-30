/** Shared types. Kept separate to avoid import cycles between Board/matching. */

/** A board cell holds a color index (0..NUM_COLORS-1) or null when empty. */
export type Cell = number | null;

/** The three color indices of a column: [top, mid, bot]. */
export type ColorTriple = [number, number, number];

/** A live falling column. `topRow` may be -1 (the spawn buffer row). */
export interface Piece {
  col: number;
  topRow: number;
  colors: ColorTriple;
}

export type GameStatus = "ready" | "playing" | "paused" | "gameover";
