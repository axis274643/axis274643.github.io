// The hand-drawn meadow. Everything is a function of time `t` (seconds) and
// `n`, which runs from 0 (day) to 1 (night).

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
type RGB = [number, number, number];

const hex = (s: string): RGB => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
const lerp = (a: number, b: number, n: number) => a + (b - a) * n;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const PALETTE = {
  ink: ['#2f4a55', '#0b1230'],
  seaFar: ['#8cc6d8', '#27466b'],
  seaNear: ['#4f9dbd', '#13284a'],
  seaLight: ['#c5e6e6', '#3d6188'],
  headland: ['#8fbfae', '#1f3a58'],
  hillTop: ['#a3cc6e', '#2c5257'],
  hillLow: ['#5f9a4d', '#14303a'],
  bladeLight: ['#c3de83', '#4a7a72'],
  bladeMid: ['#86ba58', '#2f5c5b'],
  bladeDark: ['#4f8a45', '#1b3f46'],
  cloud: ['#ffffff', '#5a789f'],
  cloudInk: ['#8db4c8', '#40608a'],
  petal: ['#fffdf2', '#8fa9c4'],
  pollen: ['#f4c542', '#6d7f8f'],
  ginger: ['#f0a45a', '#8a6a68'],
  gingerDark: ['#cf7a35', '#644c58'],
  grey: ['#a9b3ba', '#5d7090'],
  greyDark: ['#7a878f', '#425474'],
  cream: ['#fff6e2', '#a5b0c6'],
  blush: ['#f2a59a', '#7f7690'],
} as const;
type Colour = keyof typeof PALETTE;

const RAW = Object.fromEntries(
  Object.entries(PALETTE).map(([k, [d, m]]) => [k, [hex(d), hex(m)]]),
) as Record<Colour, [RGB, RGB]>;

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth curve through points, nudged a little so no line is quite straight. */
function trace(c: Ctx, pts: Pt[], closed: boolean, seed: number, wobble: number) {
  const r = random(seed);
  const p = pts.map(([x, y]) => [x + (r() - 0.5) * wobble, y + (r() - 0.5) * wobble] as Pt);
  const at = (i: number) => (closed ? p[(i + p.length) % p.length] : p[clamp(i, 0, p.length - 1)]);
  c.beginPath();
  c.moveTo(...at(0));
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (closed) c.closePath();
}

export function createMeadow(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  const back = document.createElement('canvas');
  const b = back.getContext('2d')!;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let backKey = '';
  let n = 0;
  let grain: CanvasPattern;

  const col = (k: Colour, alpha = 1) => {
    const [d, m] = RAW[k];
    return `rgba(${d.map((v, i) => Math.round(lerp(v, m[i], n))).join(',')},${alpha})`;
  };

  type Blade = { x: number; y: number; len: number; lean: number; phase: number; tone: number };
  type Flower = Blade & { yellow: boolean };
  let rows: Blade[][] = [];
  let flowers: Flower[] = [];
  let stars: { x: number; y: number; r: number; p: number }[] = [];

  const horizon = () => h * 0.5;
  const lightX = () => w * 0.72;
  const sunY = () => lerp(h * 0.25, h * 0.8, clamp(n * 1.35));
  const moonY = () => lerp(h * 0.8, h * 0.25, clamp((n - 0.25) / 0.75));
  const hill = (x: number) => {
    const u = x / w;
    return h * (0.8 - 0.19 * Math.exp(-(((u - 0.17) / 0.27) ** 2)) - 0.06 * Math.exp(-(((u - 1) / 0.2) ** 2)) + 0.006 * Math.sin(u * 11));
  };

  /** Gusts travel across the field by day; at night the air barely moves. */
  const wind = (x: number, t: number) => {
    const gust = Math.max(0, Math.sin(x * 0.0042 - t * 0.85)) ** 2;
    const day = 0.28 + 0.62 * gust + 0.1 * Math.sin(x * 0.03 - t * 2.4);
    const night = 0.1 + 0.05 * Math.sin(x * 0.004 - t * 0.4);
    return lerp(day, night, n);
  };

  function resize(width: number, height: number) {
    w = width;
    h = height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const el of [canvas, back]) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    backKey = '';

    const r = random(7);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const g = tile.getContext('2d')!;
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.3})`;
      g.fillRect(r() * 192, r() * 192, 0.8 + r() * 1.4, 0.8 + r());
    }
    grain = c.createPattern(tile, 'repeat')!;

    rows = [0, 1, 2, 3, 4, 5].map((k) => {
      const out: Blade[] = [];
      for (let x = -10; x < w + 10; x += 3.4 + k * 0.7) {
        const top = hill(x);
        out.push({
          x: x + r() * 4,
          y: top + (h - top) * (k / 5.4) + r() * 12 + 2,
          len: (9 + k * 5) * (0.6 + r() * 0.8),
          lean: (r() - 0.5) * 8,
          phase: r() * 6,
          tone: Math.floor(r() * 3),
        });
      }
      return out;
    });
    flowers = Array.from({ length: Math.round(w / 26) }, () => {
      const x = r() * w;
      const depth = 0.08 + r() * 0.7;
      return { x, y: lerp(hill(x), h, depth), len: 12 + depth * 24, lean: (r() - 0.5) * 6, phase: r() * 6, tone: 0, yellow: r() < 0.35 };
    });
    stars = Array.from({ length: Math.round((w * h) / 6500) }, () => ({ x: r() * w, y: r() * h * 0.44, r: 0.5 + r() * 1.1, p: r() * 6 }));
  }

  /** Sun, moon, sea and hill: redrawn only when the light changes. */
  function backdrop() {
    const key = `${w}|${h}|${n.toFixed(3)}`;
    if (key === backKey) return;
    backKey = key;
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.clearRect(0, 0, w, h);
    b.lineCap = b.lineJoin = 'round';
    const r = random(21);
    const y0 = horizon();
    const lx = lightX();
    const R = clamp(h * 0.065, 20, 34);

    const disc = (y: number, fill: string) => {
      const ring = Array.from({ length: 12 }, (_, i) => [lx + Math.cos((i / 12) * 6.283) * R, y + Math.sin((i / 12) * 6.283) * R] as Pt);
      trace(b, ring, true, 3, R * 0.045);
      b.fillStyle = fill;
      b.fill();
    };
    if (n < 0.75) disc(sunY(), '#ffe58a');
    if (n > 0.25) {
      const y = moonY();
      disc(y, '#fff3cf');
      b.fillStyle = 'rgba(196,186,160,.35)';
      for (const [dx, dy, s] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.28], [0.3, -0.4, 0.14]]) {
        b.beginPath();
        b.ellipse(lx + dx * R, y + dy * R, s * R, s * R * 0.85, 0.4, 0, 6.283);
        b.fill();
      }
    }

    // sea, in long sideways crayon strokes
    b.fillStyle = col('seaFar');
    trace(b, [[-20, y0], [w * 0.3, y0 + 0.6], [w * 0.7, y0 - 0.6], [w + 20, y0], [w + 20, h], [-20, h]], false, 5, 0);
    const sea = b.createLinearGradient(0, y0, 0, h * 0.82);
    sea.addColorStop(0, col('seaFar'));
    sea.addColorStop(1, col('seaNear'));
    b.fillStyle = sea;
    b.fillRect(0, y0, w, h - y0);
    for (let i = 0; i < w * 0.45; i++) {
      const d = r() ** 1.4;
      const y = y0 + 2 + d * h * 0.33;
      const x = r() * w;
      const len = 8 + d * 70 * r();
      b.strokeStyle = col(r() < 0.4 ? 'seaLight' : 'seaNear', 0.18 + r() * 0.3);
      b.lineWidth = 0.7 + d * 1.6;
      b.beginPath();
      b.moveTo(x, y);
      b.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 3, x + len, y + (r() - 0.5) * 1.5);
      b.stroke();
    }

    // far land, very small, so the water feels wide
    for (const pts of [
      [[-20, 0], [w * 0.05, -h * 0.05], [w * 0.13, -h * 0.062], [w * 0.22, -h * 0.03], [w * 0.31, -h * 0.018], [w * 0.38, 0]],
      [[w * 0.9, 0], [w * 0.925, -h * 0.014], [w * 0.95, -h * 0.02], [w * 0.98, 0]],
    ] as Pt[][]) {
      trace(b, pts.map(([x, y]) => [x, y + y0 + 1] as Pt), false, 9, 2);
      b.fillStyle = col('headland');
      b.fill();
    }

    // meadow
    const ridge: Pt[] = [];
    for (let i = 0; i <= 24; i++) ridge.push([(w * i) / 24, hill((w * i) / 24)]);
    trace(b, [[-30, hill(0)], ...ridge, [w + 30, hill(w)]], false, 4, 1.5);
    b.lineTo(w + 30, h + 5);
    b.lineTo(-30, h + 5);
    b.closePath();
    const ground = b.createLinearGradient(0, h * 0.6, 0, h);
    ground.addColorStop(0, col('hillTop'));
    ground.addColorStop(1, col('hillLow'));
    b.fillStyle = ground;
    b.fill();
  }

  /** Fill and outline one shape; `tick` makes the line redraw itself now and then. */
  function shape(pts: Pt[], fill: Colour | null, tick: number, closed = true, width = 1.7) {
    trace(c, pts, closed, 11 + tick + pts.length * 13, 0.9);
    if (fill) {
      c.fillStyle = col(fill);
      c.fill();
    }
    c.strokeStyle = col('ink');
    c.lineWidth = width;
    c.stroke();
  }

  function ear(x: number, y: number, dir: number, fill: Colour) {
    c.beginPath();
    c.moveTo(x - 6 * dir, y + 5);
    c.quadraticCurveTo(x - 3 * dir, y - 7, x + 2 * dir, y - 10);
    c.quadraticCurveTo(x + 6 * dir, y - 3, x + 7 * dir, y + 6);
    c.fillStyle = col(fill);
    c.fill();
    c.strokeStyle = col('ink');
    c.lineWidth = 1.7;
    c.stroke();
  }

  const oval = (x: number, y: number, rx: number, ry: number): Pt[] =>
    Array.from({ length: 10 }, (_, i) => [x + Math.cos((i / 10) * 6.283) * rx, y + Math.sin((i / 10) * 6.283) * ry]);

  function strokes(lines: number[][], colour: Colour, width: number) {
    c.strokeStyle = col(colour);
    c.lineWidth = width;
    for (const [x1, y1, qx, qy, x2, y2] of lines) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(qx, qy, x2, y2);
      c.stroke();
    }
  }

  function tail(pts: Pt[], fill: Colour, tick: number) {
    trace(c, pts, false, 5 + tick, 0.6);
    c.strokeStyle = col('ink');
    c.lineWidth = 9.4;
    c.stroke();
    c.strokeStyle = col(fill);
    c.lineWidth = 6;
    c.stroke();
  }

  /** The :3 face, centred on the nose. */
  function face(asleep: boolean) {
    const L = 'ink' as const;
    if (asleep) strokes([[-9, -3, -6, 0, -3, -3], [3, -3, 6, 0, 9, -3]], L, 1.5);
    else {
      c.fillStyle = col(L);
      for (const x of [-6, 6]) {
        c.beginPath();
        c.ellipse(x, -3.5, 1.7, 2.3, 0, 0, 6.283);
        c.fill();
      }
    }
    c.fillStyle = col('blush', 0.8);
    for (const x of [-10, 10]) {
      c.beginPath();
      c.ellipse(x, 1.5, 2.6, 1.6, 0, 0, 6.283);
      c.fill();
    }
    strokes([[0, 0.5, -1.6, 4, -4, 1.6], [0, 0.5, 1.6, 4, 4, 1.6]], L, 1.4);
    strokes([[-12, 0, -17, -1.5, -20, -1], [-12, 3, -17, 3.5, -19, 5], [12, 0, 17, -1.5, 20, -1], [12, 3, 17, 3.5, 19, 5]], L, 0.8);
  }

  /** Seen from behind, looking out to sea. */
  function watcher(x: number, y: number, s: number, t: number, tick: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const sway = Math.sin(t * lerp(1.3, 0.5, n)) * lerp(6, 3, n);
    tail([[12, -5], [25, -3], [34, -9], [36 + sway * 0.5, -20], [31 + sway, -29]], 'ginger', tick);
    shape([[-19, 0], [-21, -11], [-17, -25], [-10, -37], [0, -41], [10, -37], [17, -25], [21, -11], [19, 0], [0, 3]], 'ginger', tick);
    strokes([[-7, -29, 0, -26, 7, -29], [-9, -20, 0, -17, 9, -20], [-8, -11, 0, -8, 8, -11]], 'gingerDark', 2.6);
    c.translate(0, -47);
    c.rotate(0.05 + Math.sin(t * 0.35) * 0.05);
    ear(-10, -9, -1, 'ginger');
    ear(10, -9, 1, 'ginger');
    shape(oval(0, 0, 17, 13.5), 'ginger', tick);
    strokes([[0, -12, 0.5, -8, 0, -4], [-5, -11, -5, -8, -4.5, -5.5], [5, -11, 5, -8, 4.5, -5.5]], 'gingerDark', 2.4);
    c.restore();
  }

  /** A loaf in the grass; dozes off at night. */
  function loaf(x: number, y: number, s: number, t: number, tick: number, fur: Colour, dark: Colour, asleep: boolean) {
    const breath = Math.sin(t * (asleep ? 1.1 : 1.7)) * 0.7;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shape([[-28, 0], [-30, -12], [-20, -23 - breath], [0, -28 - breath], [20, -25 - breath], [33, -14], [34, -3], [26, 2], [0, 3]], fur, tick);
    strokes([[4, -26, 7, -21, 6, -16], [13, -25, 16, -20, 15, -15], [22, -21, 25, -17, 24, -12]], dark, 2.6);
    tail([[31, -2], [20, 1], [8, 0], [0, -1]], fur, tick);
    c.translate(-17, asleep ? -17 + breath * 0.4 : -25);
    ear(-10, -9, -1, fur);
    ear(10, -9, 1, fur);
    shape(oval(0, 0, 18, 14), fur, tick);
    strokes([[0, -13, 0.4, -10, 0, -7.5], [-4.5, -12, -4.5, -10, -4, -8], [4.5, -12, 4.5, -10, 4, -8]], dark, 2.2);
    c.translate(0, 3);
    face(asleep || Math.sin(t * 0.9) > 0.985);
    c.restore();
  }

  /** Flying, by dandelion seed. */
  function flyer(x: number, y: number, s: number, t: number, tick: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(0.1 + Math.sin(t * 0.8) * 0.09);
    const rays: number[][] = [];
    for (let i = 0; i < 17; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / 17;
      const len = 30 + (i % 3) * 3;
      rays.push([0, -58, Math.cos(a) * len * 0.5, -58 + Math.sin(a) * len * 0.35, Math.cos(a) * len, -58 + Math.sin(a) * len * 0.8]);
    }
    strokes(rays, 'cloudInk', 1);
    c.fillStyle = col('petal');
    for (const q of rays) {
      c.beginPath();
      c.arc(q[4], q[5], 2.1, 0, 6.283);
      c.fill();
    }
    strokes([[0, -58, 2, -36, 0, -12]], 'ink', 1.5);

    const swing = Math.sin(t * 0.8 - 0.7) * 5;
    tail([[5 + swing * 0.3, 46], [15 + swing, 53], [22 + swing * 1.6, 47], [27 + swing * 2, 53]], 'cream', tick);
    for (const d of [-1, 1]) shape([[d * 4, 42], [d * 5 + swing * 0.5, 55], [d * 8 + swing * 0.6, 60], [d * 11 + swing * 0.5, 55], [d * 10, 42]], 'cream', tick);
    shape([[-9, 14], [-12, 28], [-12, 42], [-5, 49], [6, 49], [13, 42], [12, 28], [9, 14]], 'cream', tick);
    ear(-10, -7, -1, 'grey');
    ear(10, -7, 1, 'cream');
    shape(oval(0, 3, 17, 13.5), 'cream', tick);
    for (const d of [-1, 1]) shape([[d * 11, 17], [d * 8, 2], [d * 1.5, -14], [d * 5.5, -18], [d * 12, -6], [d * 15, 10]], 'cream', tick);
    c.translate(0, 6);
    face(false);
    c.restore();
  }

  function cloud(x: number, y: number, s: number, alpha: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.globalAlpha *= alpha;
    const pts: Pt[] = [[-62, 6], [-60, -9], [-42, -13], [-34, -27], [-13, -28], [-2, -38], [20, -34], [28, -20], [46, -19], [60, -8], [58, 6], [28, 10], [-6, 8], [-36, 11]];
    trace(c, pts, true, 31, 2);
    c.fillStyle = col('cloud');
    c.fill();
    c.strokeStyle = col('cloudInk', 0.75);
    c.lineWidth = 1.5 / s;
    c.stroke();
    strokes([[-26, -8, -16, -17, -5, -10], [8, -14, 18, -22, 28, -9]], 'cloudInk', 1.1 / s);
    c.restore();
  }

  function grass(row: Blade[], t: number) {
    (['bladeDark', 'bladeMid', 'bladeLight'] as const).forEach((tone, i) => {
      c.beginPath();
      for (const g of row) {
        if (g.tone !== i) continue;
        const push = (wind(g.x, t) + Math.sin(t * 1.8 + g.phase) * lerp(0.05, 0.02, n)) * g.len * 0.9;
        c.moveTo(g.x, g.y);
        c.quadraticCurveTo(g.x + g.lean * 0.4, g.y - g.len * 0.6, g.x + g.lean + push, g.y - g.len + push * 0.25);
      }
      c.strokeStyle = col(tone);
      c.lineWidth = 1.8;
      c.stroke();
    });
  }

  function draw(t: number, night: number) {
    n = night;
    backdrop();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineCap = c.lineJoin = 'round';
    const tick = Math.floor(t * 2.5) % 3; // the ink line breathes, like a flipbook
    const s = clamp(h / 480, 0.72, 1.12);
    const lx = lightX();
    const y0 = horizon();

    if (n > 0) {
      for (const p of stars) {
        if (Math.hypot(p.x - lx, p.y - h * 0.25) < 60) continue;
        c.fillStyle = `rgba(255,246,220,${n * (0.45 + 0.4 * Math.sin(t * 0.9 + p.p))})`;
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, 6.283);
        c.fill();
      }
    }
    c.drawImage(back, 0, 0, w, h);

    // light on the water: a path under the moon, scattered glints by day
    const r = random(77);
    for (let i = 0; i < 130; i++) {
      const d = r() ** 1.25;
      const y = y0 + 3 + d * h * 0.31;
      const spread = lerp(w * 0.32, 12 + d * 95, n);
      const x = lx + (r() + r() - 1) * spread;
      const len = (3 + d * 17) * (0.5 + r());
      const glint = Math.max(0, Math.sin(t * (0.7 + r() * 1.3) + r() * 6.283)) ** 2;
      c.strokeStyle = n > 0.5 ? `rgba(255,243,207,${glint * 0.9})` : `rgba(255,255,255,${glint * 0.8})`;
      c.lineWidth = 1 + d * 1.5;
      if (y > hill(x)) continue;
      c.beginPath();
      c.moveTo(x - len / 2, y);
      c.quadraticCurveTo(x, y - 1, x + len / 2, y);
      c.stroke();
    }

    const drift = (start: number, speed: number) => ((start * w + t * speed + 120) % (w + 240)) - 120;
    const air = lerp(1, 0.18, n);
    cloud(drift(0.1, 3.2 * 0.6), h * 0.26, s * 0.95, lerp(0.95, 0.4 * air + 0.1, n));
    cloud(drift(0.55, 2.4 * 0.6), h * 0.36, s * 0.5, lerp(0.85, 0.12, n));
    cloud(drift(0.93, 3.6 * 0.6), h * 0.17, s * 0.72, lerp(0.95, 0.14, n));

    // the traveller: out flying by day, asleep on a cloud at night
    if (n < 0.98) {
      c.globalAlpha = clamp(1 - n * 1.6);
      flyer(drift(0.42, 9), h * 0.24 + Math.sin(t * 0.45) * h * 0.035, s * 0.72, t, tick);
      c.globalAlpha = 1;
    }
    if (n > 0.3) {
      c.globalAlpha = clamp((n - 0.3) * 1.5);
      const y = h * 0.27 + Math.sin(t * 0.3) * 3;
      cloud(w * 0.46, y, s * 0.92, 0.95);
      loaf(w * 0.46, y - 24 * s, s * 0.6, t, tick, 'cream', 'grey', true);
      c.globalAlpha = 1;
    }

    grass(rows[0], t);
    const wx = w * 0.2;
    watcher(wx, hill(wx) + 9 * s, s, t, tick);
    grass(rows[1], t);
    const gx = w * 0.5;
    loaf(gx, hill(gx) + h * 0.06, s, t, tick, 'grey', 'greyDark', n > 0.5);
    for (let k = 2; k < rows.length; k++) grass(rows[k], t);

    for (const f of flowers) {
      if (Math.abs(f.x - gx) < 44 * s || Math.abs(f.x - wx - 8 * s) < 32 * s) continue; // not on the cats
      const push = wind(f.x, t) * f.len * 0.7;
      const x = f.x + f.lean + push;
      const y = f.y - f.len;
      strokes([[f.x, f.y, f.x, f.y - f.len * 0.6, x, y]], 'bladeDark', 1.4);
      c.fillStyle = col(f.yellow ? 'pollen' : 'petal');
      for (let i = 0; i < 5; i++) {
        const a = f.phase + (i / 5) * 6.283;
        c.beginPath();
        c.arc(x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.2, 1.9, 0, 6.283);
        c.fill();
      }
      c.fillStyle = col('pollen');
      c.beginPath();
      c.arc(x, y, 1.6, 0, 6.283);
      c.fill();
    }

    // wax over paper
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = grain;
    c.fillRect(0, 0, w, h);

    // glow goes behind everything, after the grain so it stays soft
    c.globalCompositeOperation = 'destination-over';
    const reach = h * 0.25;
    for (const [y, rgb, strength] of [[sunY(), '255,240,170', 0.6 * (1 - n)], [moonY(), '190,208,245', 0.5 * n]] as const) {
      const halo = c.createRadialGradient(lx, y, 0, lx, y, reach);
      for (const q of [0, 0.25, 0.5, 0.75, 1]) halo.addColorStop(q, `rgba(${rgb},${strength * (1 - q) ** 2})`);
      c.fillStyle = halo;
      c.fillRect(lx - reach, y - reach, reach * 2, reach * 2);
    }
    c.globalCompositeOperation = 'source-over';

    if (n > 0.3) {
      const f = random(5);
      for (let i = 0; i < 12; i++) {
        const bx = f() * w;
        const by = hill(bx) - 14 + f() * h * 0.22;
        const p = f() * 6.283;
        const x = bx + Math.sin(t * 0.3 + p) * 22;
        const y = by + Math.sin(t * 0.47 + p * 2) * 11;
        const on = Math.max(0, Math.sin(t * 0.8 + p * 3)) * n;
        const glow = c.createRadialGradient(x, y, 0, x, y, 10);
        glow.addColorStop(0, `rgba(255,226,130,${on * 0.95})`);
        glow.addColorStop(0.25, `rgba(255,214,110,${on * 0.4})`);
        glow.addColorStop(1, 'rgba(255,214,110,0)');
        c.fillStyle = glow;
        c.fillRect(x - 10, y - 10, 20, 20);
      }
    }
  }

  return { resize, draw };
}
