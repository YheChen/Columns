import {
  CELL_PX,
  COLORS,
  COLS,
  EMPTY_COLOR,
  GRID_LINE,
  PREVIEW_CELL_PX,
  PREVIEW_GAP_PX,
  PIECE_SIZE,
  QUEUE_SIZE,
  ROWS,
  VISIBLE_ROWS,
} from "../game/constants";
import { pieceCells } from "../game/Piece";
import type { Game } from "../game/Game";

/**
 * Canvas renderer. Replaces the MARS bitmap display at 0x10008000:
 * each grid cell (an 8x8 VRAM block in the original) becomes a CELL_PX square.
 *
 * The visible board is VISIBLE_ROWS tall: render row 0 is the spawn buffer
 * (logical row -1) and render rows 1..ROWS map to logical match rows 0..ROWS-1.
 */
export class CanvasRenderer {
  static readonly boardWidth = COLS * CELL_PX;
  static readonly boardHeight = VISIBLE_ROWS * CELL_PX;
  static readonly previewWidth = QUEUE_SIZE * PREVIEW_CELL_PX + (QUEUE_SIZE - 1) * PREVIEW_GAP_PX;
  static readonly previewHeight = PIECE_SIZE * PREVIEW_CELL_PX;

  constructor(
    private readonly board: CanvasRenderingContext2D,
    private readonly preview: CanvasRenderingContext2D,
  ) {}

  render(game: Game): void {
    this.drawBoard(game);
    this.drawPreview(game);
  }

  private drawBoard(game: Game): void {
    const ctx = this.board;
    const w = CanvasRenderer.boardWidth;
    const h = CanvasRenderer.boardHeight;

    ctx.fillStyle = EMPTY_COLOR;
    ctx.fillRect(0, 0, w, h);
    this.drawGridLines(ctx, w, h, CELL_PX);

    // Locked cells (logical row r -> render row r + 1).
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const color = game.board.grid[r][c];
        if (color !== null) this.drawCell(ctx, c, r + 1, CELL_PX, color);
      }
    }

    // The live falling column (skip cells above the visible buffer row).
    if (game.status !== "gameover") {
      for (const { row, col, color } of pieceCells(game.piece)) {
        const renderRow = row + 1;
        if (renderRow >= 0) this.drawCell(ctx, col, renderRow, CELL_PX, color);
      }
    }
  }

  private drawPreview(game: Game): void {
    const ctx = this.preview;
    ctx.clearRect(0, 0, CanvasRenderer.previewWidth, CanvasRenderer.previewHeight);

    const columns = game.nextColumns;
    columns.forEach((triple, i) => {
      const xCells = (i * (PREVIEW_CELL_PX + PREVIEW_GAP_PX)) / PREVIEW_CELL_PX;
      triple.forEach((color, row) => {
        this.drawCell(ctx, xCells, row, PREVIEW_CELL_PX, color);
      });
    });
  }

  private drawGridLines(ctx: CanvasRenderingContext2D, w: number, h: number, size: number): void {
    ctx.strokeStyle = GRID_LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += size) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += size) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  }

  /** Draw one beveled cell at grid position (gx, gy) in `size`-px units. */
  private drawCell(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    size: number,
    colorIdx: number,
  ): void {
    const x = gx * size;
    const y = gy * size;
    const inset = Math.max(1, Math.round(size * 0.06));
    const s = size - inset * 2;

    ctx.fillStyle = COLORS[colorIdx] ?? "#ffffff";
    ctx.fillRect(x + inset, y + inset, s, s);

    // Light top/left edge.
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x + inset, y + inset, s, inset);
    ctx.fillRect(x + inset, y + inset, inset, s);

    // Dark bottom/right edge.
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.fillRect(x + inset, y + size - inset * 2, s, inset);
    ctx.fillRect(x + size - inset * 2, y + inset, inset, s);
  }
}
