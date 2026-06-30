/**
 * Keyboard input. Replaces the MARS keyboard mapping at 0xffff0000.
 *
 * The ASM debounced keys via `key_busy`: one action per physical press, no
 * auto-repeat. We reproduce that by ignoring `keydown` repeats (tracking the
 * set of currently-held keys). The single exception is soft drop, which may be
 * held for continuous fast dropping (a small playability enhancement).
 */
export type GameAction = "left" | "right" | "rotate" | "softdrop" | "pause" | "restart";

const SOFT_DROP_KEYS = new Set(["arrowdown", "s"]);

export class InputManager {
  private readonly held = new Set<string>();

  constructor(private readonly onAction: (action: GameAction) => void) {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  /** True while the player holds a soft-drop key (for continuous dropping). */
  isSoftDropHeld(): boolean {
    return [...SOFT_DROP_KEYS].some((k) => this.held.has(k));
  }

  private static map(key: string): GameAction | null {
    switch (key) {
      case "arrowleft":
      case "a":
        return "left";
      case "arrowright":
      case "d":
        return "right";
      case "arrowup":
      case "w":
      case " ":
        return "rotate";
      case "arrowdown":
      case "s":
        return "softdrop";
      case "p":
        return "pause";
      case "r":
        return "restart";
      default:
        return null;
    }
  }

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    const action = InputManager.map(key);
    if (action === null) return;

    e.preventDefault();
    if (this.held.has(key)) return; // ignore OS auto-repeat (ASM key_busy)
    this.held.add(key);
    this.onAction(action);
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.key.toLowerCase());
  };

  private readonly handleBlur = (): void => {
    this.held.clear();
  };
}
