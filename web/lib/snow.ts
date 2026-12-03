// Snowfall that slowly piles up at the bottom of the screen (New Year look).
type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; freq: number; alpha: number };

export function createSnow(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BIN = 4;            // width of one column of the snow pile, px
  const MAX_PILE = 18;      // pile never grows above this, px
  let w = 0, h = 0, dpr = 1;
  const flakes: Flake[] = [];
  let pile: number[] = [];            // pile height per column
  let base: number[] = [];            // thin layer that never melts away
  const MELT_EVERY = 10;    // seconds between melts
  const MELT_FOR = 2.5;     // how long a melt lasts, seconds
  let sinceMelt = 0, melting = 0;
  let raf = 0, last = 0, running = false;

  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  function makeFlake(anywhere: boolean): Flake {
    const r = Math.pow(Math.random(), 2.2) * 3.2 + 0.8;   // many small, few big
    return {
      x: rand(0, w),
      y: anywhere ? rand(-h, h) : rand(-40, -5),
      r,
      vy: 18 + r * 14 + rand(-6, 6),                      // bigger flakes fall faster
      sway: rand(8, 26),                                  // side-to-side drift
      phase: rand(0, Math.PI * 2),
      freq: rand(0.4, 1.2),
      alpha: rand(0.55, 0.95),
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const oldPile = pile;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep the existing pile when the window is resized; start with a thin uneven layer
    const n = Math.ceil(w / BIN) + 1;
    base = Array.from({ length: n }, (_, i) => 4 + 1.5 * Math.sin(i * 0.09) + 1 * Math.sin(i * 0.23 + 1));
    pile = Array.from({ length: n }, (_, i) =>
      oldPile[i] !== undefined ? oldPile[i] : base[i] + 2 + 1.5 * Math.sin(i * 0.17) + rand(0, 1));

    const count = Math.round(Math.min(220, (w * h) / 4500));
    while (flakes.length < count) flakes.push(makeFlake(true));
    flakes.length = count;
  }

  function land(f: Flake) {
    // Add the flake to the pile, spread over neighbouring columns so it stays smooth
    const i = Math.round(f.x / BIN);
    const add = f.r * 2.2;
    for (let k = -3; k <= 3; k++) {
      const j = i + k;
      if (j < 0 || j >= pile.length) continue;
      pile[j] = Math.min(MAX_PILE, pile[j] + add * (1 - Math.abs(k) / 4));
    }
  }

  function drawPile() {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < pile.length; i++) ctx.lineTo(i * BIN, h - pile[i]);
    ctx.lineTo(w, h);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, h - MAX_PILE, 0, h);
    g.addColorStop(0, "#f7fafd");
    g.addColorStop(1, "#ffffff");
    ctx.fillStyle = g;
    ctx.shadowColor = "rgba(110, 140, 175, 0.35)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = -2;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Soft blue edge on top so the white snow reads against the white page
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(150, 175, 205, 0.55)";
    ctx.beginPath();
    for (let i = 0; i < pile.length; i++) {
      const y = h - pile[i];
      if (i) ctx.lineTo(i * BIN, y); else ctx.moveTo(0, y);
    }
    ctx.stroke();
  }

  function drawFlake(f: Flake, t: number) {
    const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
    // Soft white flake with a faint cool halo so it shows on the white page
    ctx.shadowColor = `rgba(95, 125, 160, ${0.5 * f.alpha})`;
    ctx.shadowBlur = f.r * 2.2;
    ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
    ctx.beginPath();
    ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    return x;
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, w, h);

    // Every MELT_EVERY seconds the pile melts back down to the thin base layer
    sinceMelt += dt;
    if (sinceMelt >= MELT_EVERY) { sinceMelt = 0; melting = MELT_FOR; }
    if (melting > 0) {
      melting -= dt;
      const k = 1 - Math.exp(-1.3 * dt);
      for (let i = 0; i < pile.length; i++) pile[i] -= (pile[i] - base[i]) * k;
    }

    for (let k = 0; k < flakes.length; k++) {
      const f = flakes[k];
      f.y += f.vy * dt;
      const x = drawFlake(f, t);
      const col = Math.max(0, Math.min(pile.length - 1, Math.round(x / BIN)));
      if (f.y >= h - pile[col]) {
        f.x = x;
        land(f);
        flakes[k] = makeFlake(false);
      }
    }
    drawPile();
    if (running) raf = requestAnimationFrame(frame);
  }

  function drawStill() {
    ctx.clearRect(0, 0, w, h);
    flakes.forEach((f) => drawFlake(f, 0));
    drawPile();
  }

  const onResize = () => {
    resize();
    if (running && reduceMotion) drawStill();
  };
  window.addEventListener("resize", onResize);

  return {
    start() {
      if (running) return;
      running = true;
      canvas.hidden = false;
      resize();
      if (reduceMotion) return drawStill();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
      canvas.hidden = true;
    },
    destroy() {
      this.stop();
      window.removeEventListener("resize", onResize);
    },
  };
}
