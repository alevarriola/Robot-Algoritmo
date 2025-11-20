export type Op = "FORWARD" | "BACK" | "LEFT" | "RIGHT";
export type Step = { op: Op; n?: number; deg?: number };

export type Cell = "#" | "." | "S" | "E";
export type Grid = string[];

export type Pos = { x: number; y: number };
export type Dir = 0 | 90 | 180 | 270;

export interface World {
  grid: Grid;
  start: Pos;
  exit: Pos;
  cols: number;
  rows: number;
}

export function parseWorld(grid: Grid): World {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  let start: Pos | null = null;
  let exit: Pos | null = null;
  for (let y = 0; y < rows; y++) {
    const line = grid[y];
    for (let x = 0; x < cols; x++) {
      const c = line[x] as Cell;
      if (c === "S") start = { x, y };
      if (c === "E") exit = { x, y };
    }
  }
  if (!start || !exit) throw new Error("Mapa inválido: falta S o E");
  return { grid, start, exit, cols, rows };
}

export function isWall(w: World, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return true;
  const c = w.grid[y][x] as Cell;
  return c === "#";
}
export function isExit(w: World, p: Pos): boolean {
  return w.grid[p.y][p.x] === "E";
}
export function stepDelta(dir: Dir): { dx: number; dy: number } {
  switch (dir) {
    case 0: return { dx: 0, dy: -1 };
    case 90: return { dx: 1, dy: 0 };
    case 180: return { dx: 0, dy: 1 };
    case 270: return { dx: -1, dy: 0 };
  }
}
export function rotate(dir: Dir, deg: number, right: boolean): Dir {
  let d = dir + (right ? deg : -deg);
  d = ((d % 360) + 360) % 360;
  return d as Dir;
}

export type RunnerMode = "perTile" | "perStep";

export type RunnerCallbacks = {
  onTick?: (state: RunnerState) => void;                     // movimiento/rotación aplicado
  onRotate?: (state: RunnerState) => void;                   // por compatibilidad
  onStep?: (state: RunnerState, idx: number, phase: "start" | "done" | "failed") => void;
  onEnd?: (state: RunnerState, result: "success" | "wall" | "done") => void;
};

export type RunnerState = {
  pos: Pos;
  dir: Dir;
  stepIndex: number;          // índice de la próxima orden a ejecutar
};

export class Runner {
  private w: World;
  private steps: Step[];
  private cb: RunnerCallbacks;
  private timer: any = null;
  private tickMs: number;
  private mode: RunnerMode;
  private state: RunnerState;

  constructor(w: World, steps: Step[], cb: RunnerCallbacks = {}, tickMs = 200, mode: RunnerMode = "perTile") {
    this.w = w;
    this.steps = steps;
    this.cb = cb;
    this.tickMs = tickMs;
    this.mode = mode;
    this.state = {
      pos: { ...w.start },
      dir: 90,
      stepIndex: 0,
    };
  }

  getState() { return this.state; }
  setTick(ms: number) { this.tickMs = ms; }
  setMode(m: RunnerMode) { this.mode = m; }

  reset() {
    this.stop();
    this.state = { pos: { ...this.w.start }, dir: 90, stepIndex: 0 };
  }
  stop() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
  }
  start() {
    this.stop();
    if (this.mode === "perStep") this.loopPerStep();
    else this.loopPerTile(); // (sigue disponible si alguna vez lo querés)
  }

  // --------- MODO: una ORDEN por tick ----------
  private loopPerStep() {
    const s = this.state;
    if (s.stepIndex >= this.steps.length) {
      this.cb.onEnd?.(this.state, "done");
      return;
    }
    const step = this.steps[s.stepIndex];
    this.cb.onStep?.(this.state, s.stepIndex, "start");

    if (step.op === "LEFT" || step.op === "RIGHT") {
      const deg = step.deg ?? 90;
      s.dir = rotate(s.dir, deg, step.op === "RIGHT");
      this.cb.onRotate?.(this.state);
      this.cb.onTick?.(this.state);
      s.stepIndex++;
      if (isExit(this.w, s.pos)) { this.cb.onEnd?.(this.state, "success"); return; }
      this.cb.onStep?.(this.state, s.stepIndex - 1, "done");
      this.timer = setTimeout(() => this.loopPerStep(), this.tickMs);
      return;
    }

    // FORWARD/BACK: intentamos mover n celdas; si choca, fallamos esta orden
    const n = step.n ?? 1;
    const sign = (step.op === "FORWARD") ? +1 : -1;
    const { dx, dy } = stepDelta(s.dir);
    let nx = s.pos.x, ny = s.pos.y;
    for (let i = 0; i < n; i++) {
      nx += dx * sign; ny += dy * sign;
      if (isWall(this.w, nx, ny)) {
        // vuelve al último punto válido (no avanza)
        this.cb.onStep?.(this.state, s.stepIndex, "failed");
        this.cb.onEnd?.(this.state, "wall");
        return;
      }
    }
    // aplica el movimiento completo
    s.pos = { x: nx, y: ny };
    this.cb.onTick?.(this.state);
    s.stepIndex++;
    if (isExit(this.w, s.pos)) { this.cb.onStep?.(this.state, s.stepIndex - 1, "done"); this.cb.onEnd?.(this.state, "success"); return; }
    this.cb.onStep?.(this.state, s.stepIndex - 1, "done");
    this.timer = setTimeout(() => this.loopPerStep(), this.tickMs);
  }

  // --------- MODO: por CELDA (legacy) ----------
  private loopPerTile() {
    const s = this.state;
    if (s.stepIndex >= this.steps.length) { this.cb.onEnd?.(this.state, "done"); return; }
    const step = this.steps[s.stepIndex];

    if (step.op === "LEFT" || step.op === "RIGHT") {
      const deg = step.deg ?? 90;
      s.dir = rotate(s.dir, deg, step.op === "RIGHT");
      this.cb.onRotate?.(this.state);
      this.cb.onTick?.(this.state);
      s.stepIndex++;
      if (isExit(this.w, s.pos)) { this.cb.onEnd?.(this.state, "success"); return; }
      this.timer = setTimeout(() => this.loopPerTile(), this.tickMs);
      return;
    }

    const n = step.n ?? 1;
    const sign = (step.op === "FORWARD") ? +1 : -1;
    const { dx, dy } = stepDelta(s.dir);
    // mover 1 celda por tick, contando subpasos
    let moved = 0;
    const moveOne = () => {
      const nx = s.pos.x + dx * sign;
      const ny = s.pos.y + dy * sign;
      if (isWall(this.w, nx, ny)) { this.cb.onEnd?.(this.state, "wall"); return; }
      s.pos = { x: nx, y: ny };
      moved++;
      this.cb.onTick?.(this.state);
      if (isExit(this.w, s.pos)) { this.cb.onEnd?.(this.state, "success"); return; }
      if (moved >= n) { s.stepIndex++; this.timer = setTimeout(() => this.loopPerTile(), this.tickMs); return; }
      this.timer = setTimeout(moveOne, this.tickMs);
    };
    moveOne();
  }
}
