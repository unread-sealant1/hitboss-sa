/**
 * generate-art.mjs
 * ----------------------------------------------------------------------------
 * Procedural brand-art pipeline for the Hitboss SA website.
 *
 * Official artist photography is supplied separately (artist-hero.jpg,
 * artist-portrait.jpg and the composed og-image.jpg in
 * client/public/assets/images). This script generates the remaining
 * atmospheric brand backgrounds deterministically from code using layered
 * gradients, volumetric light, value-noise haze, bokeh and grain, then encoded
 * to PNG with a tiny dependency-free encoder. These are brand artwork, never
 * fabricated photographs of the artist.
 *
 * Run from the project root:  node scripts/generate-art.mjs
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "client", "public", "assets", "images");
fs.mkdirSync(OUT, { recursive: true });

/* ------------------------------ tiny PNG encoder ------------------------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgb) {
  const stride = w * 3;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgb.buffer, rgb.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ------------------------------ math & noise ----------------------------- */
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(ix, iy) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 1013904223;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}
function fbm(x, y, oct = 4, lac = 2.02, gain = 0.5) {
  let amp = 0.5, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise2(x * f + i * 17.3, y * f + i * 9.1);
    norm += amp; amp *= gain; f *= lac;
  }
  return sum / norm;
}

/* ------------------------------ float canvas ----------------------------- */
class Canvas {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Float32Array(w * h * 3); }
  add(x, y, r, g, b) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] += r; this.px[i + 1] += g; this.px[i + 2] += b;
  }
  addBox(x0, y0, x1, y1, fn) {
    const ax = Math.max(0, Math.floor(x0)), ay = Math.max(0, Math.floor(y0));
    const bx = Math.min(this.w - 1, Math.ceil(x1)), by = Math.min(this.h - 1, Math.ceil(y1));
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
      const i = (y * this.w + x) * 3;
      fn(x, y, i);
    }
  }
  /** soft filled circle / bokeh (pixel coords) */
  bokeh(cx, cy, r, [cr, cg, cb], alpha, soft = 0.35, ring = 0) {
    const R = r * (1 + soft);
    this.addBox(cx - R, cy - R, cx + R, cy + R, (x, y, i) => {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d > 1 + soft) return;
      let f = 1 - smoothstep(1 - soft, 1 + soft, d);
      if (ring > 0) f = clamp(f * (0.55 + ring * smoothstep(0.55, 0.95, d) * (1 - smoothstep(0.95, 1.02, d))));
      const k = alpha * f;
      this.px[i] += cr * k; this.px[i + 1] += cg * k; this.px[i + 2] += cb * k;
    });
  }
  /** additive SDF shape. sdf(x,y) < 0 inside. */
  sdf(bbox, sdf, color, alpha = 1, feather = 1) {
    const [minx, miny, maxx, maxy] = bbox;
    this.addBox(minx - feather - 2, miny - feather - 2, maxx + feather + 2, maxy + feather + 2, (x, y, i) => {
      const d = sdf(x, y);
      if (d > feather) return;
      const f = alpha * (1 - smoothstep(-feather, feather, d));
      this.px[i] += color[0] * f; this.px[i + 1] += color[1] * f; this.px[i + 2] += color[2] * f;
    });
  }
  /** alpha-over SDF compositing (occludes what is behind) */
  sdfOver(bbox, sdf, color, alpha = 1, feather = 1) {
    const [minx, miny, maxx, maxy] = bbox;
    this.addBox(minx - feather - 2, miny - feather - 2, maxx + feather + 2, maxy + feather + 2, (x, y, i) => {
      const d = sdf(x, y);
      if (d > feather) return;
      const f = alpha * (1 - smoothstep(-feather, feather, d));
      this.px[i] = this.px[i] * (1 - f) + color[0] * f;
      this.px[i + 1] = this.px[i + 1] * (1 - f) + color[1] * f;
      this.px[i + 2] = this.px[i + 2] * (1 - f) + color[2] * f;
    });
  }
  /** line segment SDF (additive) */
  line(x0, y0, x1, y1, width, color, alpha = 1, feather = 1.2) {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    const sdf = (x, y) => {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / len2);
      return Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t)) - width / 2;
    };
    this.sdf([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)], sdf, color, alpha, feather);
  }
  lineOver(x0, y0, x1, y1, width, color, alpha = 1, feather = 1.2) {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    const sdf = (x, y) => {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / len2);
      return Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t)) - width / 2;
    };
    this.sdfOver([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)], sdf, color, alpha, feather);
  }
  /**
   * Finish: tone-map (soft shoulder), optional vignette + grain, write PNG.
   */
  save(filename, { grain = 5, vignette = 0.45, contrast = 1, exposure = 1, seed = 1 } = {}) {
    const { w, h, px } = this;
    const out = new Uint8Array(w * h * 3);
    const rnd = mulberry32(seed * 7919 + 13);
    const cx = w / 2, cy = h / 2, maxR = Math.hypot(cx, cy);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const rn = Math.hypot(x - cx, y - cy) / maxR;
      const vg = 1 - vignette * Math.pow(rn, 2.4);
      const g = (rnd() - 0.5) * 2 * grain;
      for (let c = 0; c < 3; c++) {
        let v = px[i + c] * exposure * vg;
        // filmic soft shoulder
        v = 255 * (1 - Math.exp(-Math.max(v, 0) / 255 * (1 + 0.18 * contrast)));
        v = mix(v, 255 * Math.pow(clamp(v / 255), 1.08), contrast > 1 ? 0.35 : 0);
        out[i + c] = clamp(v + g, 0, 255);
      }
    }
    const png = encodePNG(w, h, out);
    fs.writeFileSync(path.join(OUT, filename), png);
    console.log(`  ✓ ${filename} (${w}x${h}, ${(png.length / 1024).toFixed(0)} KB)`);
  }
}

const CRIMSON = [200, 16, 46];
const HOT = [255, 82, 104];
const AMBER = [255, 152, 92];
const OFFWHITE = [245, 245, 245];

/* ========================================================================== */
/* 1. HERO — volumetric crimson beams over a dark stage                        */
/* ========================================================================== */
function heroAtmosphere() {
  const w = 1920, h = 1080, c = new Canvas(w, h);
  const ox = w * 0.83, oy = -h * 0.12;
  const beams = [
    { a: 0.55, wd: 0.035, s: 0.55, col: CRIMSON },
    { a: 0.36, wd: 0.05, s: 0.85, col: CRIMSON },
    { a: 0.16, wd: 0.028, s: 0.5, col: HOT },
    { a: -0.02, wd: 0.06, s: 1.0, col: CRIMSON },
    { a: -0.22, wd: 0.04, s: 0.72, col: HOT },
    { a: -0.41, wd: 0.03, s: 0.42, col: OFFWHITE },
    { a: -0.62, wd: 0.045, s: 0.55, col: CRIMSON },
  ];
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    // deep base with warm floor glow
    const floor = Math.exp(-Math.pow((v - 0.9) / 0.16, 2)) * Math.exp(-Math.pow((u - 0.66) / 0.42, 2));
    const base = 5 + 22 * floor;
    c.px[i] = base * 1.7; c.px[i + 1] = base * 0.55; c.px[i + 2] = base * 0.7;
  });
  // light beams
  c.addBox(0, 0, w, h, (x, y, i) => {
    const dx = x - ox, dy = y - oy;
    const ang = Math.atan2(dx, dy); // 0 = straight down, + = right
    const dist = Math.hypot(dx, dy);
    const haze = 0.55 + 0.45 * fbm(x / 260, y / 260, 3);
    const sideMask = 0.28 + 0.72 * smoothstep(0.12, 0.62, x / w); // protect left for typography
    let r = 0, g = 0, b = 0;
    for (const bm of beams) {
      const d = (ang - bm.a) / bm.wd;
      if (Math.abs(d) > 3.2) continue;
      const core = Math.exp(-d * d) * 0.85 + Math.exp(-d * d * 0.18) * 0.15;
      const fall = Math.exp(-dist / (w * 0.95));
      const k = core * fall * bm.s * haze * sideMask;
      r += bm.col[0] * k; g += bm.col[1] * k; b += bm.col[2] * k;
    }
    // source hotspot
    const hot = Math.exp(-Math.pow(dist / (w * 0.075), 2)) * 0.9;
    c.px[i] += r * 1.15 + HOT[0] * hot * 0.55;
    c.px[i + 1] += g * 1.05 + HOT[1] * hot * 0.5;
    c.px[i + 2] += b * 1.05 + HOT[2] * hot * 0.55;
  });
  // stage floor glow strip
  c.addBox(0, h * 0.8, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const k = Math.exp(-Math.pow((v - 0.865) / 0.05, 2)) * Math.exp(-Math.pow((u - 0.7) / 0.36, 2)) * 0.55;
    c.px[i] += 255 * k * 0.75; c.px[i + 1] += 60 * k; c.px[i + 2] += 70 * k;
  });
  // subtle bokeh
  const rnd = mulberry32(42);
  for (let n = 0; n < 9; n++) {
    const bx = w * (0.5 + rnd() * 0.5), by = h * (0.18 + rnd() * 0.62), br = 22 + rnd() * 70;
    c.bokeh(bx, by, br, n % 3 === 0 ? AMBER : CRIMSON, 0.045 + rnd() * 0.05, 0.45, 0.7);
  }
  c.save("hero-atmosphere.png", { grain: 5.5, vignette: 0.62, contrast: 1.1, exposure: 1.0, seed: 3 });
}

/* ========================================================================== */
/* 2. STUDIO CONSOLE — stylised mixing desk (portrait)                         */
/* ========================================================================== */
function studioConsole() {
  const w = 1200, h = 1500, c = new Canvas(w, h);
  const rnd = mulberry32(7);
  // background ambient
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const gl1 = Math.exp(-(Math.pow((u - 0.1) / 0.6, 2) + Math.pow((v - 0.05) / 0.45, 2)));
    const gl2 = Math.exp(-(Math.pow((u - 0.95) / 0.5, 2) + Math.pow((v - 0.95) / 0.4, 2)));
    c.px[i] = 8 + 85 * gl1 + 120 * gl2 * 0.9;
    c.px[i + 1] = 8 + 8 * gl1 + 12 * gl2;
    c.px[i + 2] = 11 + 14 * gl1 + 34 * gl2;
  });
  // desk panel
  const px0 = 70, py0 = 230, px1 = 1130, py1 = 1420, pr = 34;
  const panelSdf = (x, y) => {
    const qx = Math.abs(x - (px0 + px1) / 2) - ((px1 - px0) / 2 - pr);
    const qy = Math.abs(y - (py0 + py1) / 2) - ((py1 - py0) / 2 - pr);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - pr;
  };
  c.sdfOver([px0, py0, px1, py1], panelSdf, [15, 15, 19], 1, 1.4);
  // panel top edge highlight
  c.sdf([px0, py0, px1, py0 + 8], (x, y) => Math.abs(y - (py0 + 2)) - 1 + Math.max(0, px0 + pr - x, x - (px1 - pr)) * 0.02, [255, 255, 255], 0.07, 1.2);

  // channel strips
  const strips = 10, left = px0 + 52, right = px1 - 52, step = (right - left) / (strips - 1);
  for (let s = 0; s < strips; s++) {
    const cx = left + s * step;
    // rail
    c.line(cx, 360, cx, 870, 4, [255, 255, 255], 0.08, 1);
    // scale ticks
    for (let t = 0; t < 11; t++) c.line(cx + 18, 390 + t * 45, cx + 27, 390 + t * 45, 2, [255, 255, 255], 0.1, 0.8);
    // fader knob
    const ky = 440 + rnd() * 380;
    const accent = s === 2 || s === 7;
    const knobCol = accent ? [255, 236, 232] : [214, 214, 220];
    const kx = cx;
    const kSdf = (x, y) => {
      const qx = Math.abs(x - kx) - 21, qy = Math.abs(y - ky) - 9;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 5;
    };
    c.sdfOver([kx - 26, ky - 14, kx + 26, ky + 14], kSdf, knobCol, 0.95, 1);
    c.line(kx - 15, ky, kx + 15, ky, 2.5, accent ? CRIMSON : [40, 40, 46], 0.9, 0.8);
    if (accent) c.bokeh(kx, ky, 46, CRIMSON, 0.28, 0.6);
    // LED
    const led = accent ? HOT : (s % 3 === 0 ? [255, 176, 92] : CRIMSON);
    c.bokeh(cx, 330, 24, led, 0.5, 0.6);
    c.bokeh(cx, 330, 6, led, 0.95, 0.35);
  }
  // knob rows
  for (let row = 0; row < 3; row++) {
    const ky = 985 + row * 92;
    for (let s = 0; s < strips; s++) {
      const cx = left + s * step;
      const r = 25;
      const ring = (row + s) % 4 === 0 ? CRIMSON : (row + s) % 4 === 1 ? AMBER : [190, 190, 200];
      const ringAlpha = (row + s) % 4 < 2 ? 0.85 : 0.35;
      c.sdfOver([cx - r, ky - r, cx + r, ky + r], (x, y) => Math.hypot(x - cx, y - ky) - r, [26, 26, 31], 1, 1);
      // ring arc
      c.sdf([cx - r, ky - r, cx + r, ky + r], (x, y) => {
        const d = Math.hypot(x - cx, y - ky);
        return Math.abs(d - (r - 1.5)) - 2.4;
      }, ring, ringAlpha, 1);
      // pointer
      const a = -Math.PI * 0.75 + ((s * 37 + row * 53) % 100) / 100 * Math.PI * 1.5;
      c.line(cx, ky, cx + Math.cos(a) * (r - 6), ky + Math.sin(a) * (r - 6), 3, [235, 235, 240], 0.75, 0.8);
    }
  }
  // pads at bottom
  for (let s = 0; s < strips; s++) {
    const cx = left + s * step, cy = 1330;
    const lit = s === 1 || s === 4 || s === 8;
    const col = s === 4 ? AMBER : CRIMSON;
    c.sdfOver([cx - 30, cy - 24, cx + 30, cy + 24], (x, y) => {
      const qx = Math.abs(x - cx) - 25, qy = Math.abs(y - cy) - 19;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 5;
    }, lit ? col : [28, 28, 34], 1, 1.2);
    if (lit) c.bokeh(cx, cy, 74, col, 0.3, 0.7);
  }
  c.save("studio-console.png", { grain: 4.5, vignette: 0.5, contrast: 1.08, seed: 11 });
}

/* ========================================================================== */
/* 3. BALCONY NIGHT — dusk skyline, bokeh lights, foreground railing           */
/* ========================================================================== */
function balconyNight() {
  const w = 1600, h = 1000, c = new Canvas(w, h);
  const horizon = h * 0.62;
  const rnd = mulberry32(99);
  // sky
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const t = clamp(v / 0.68);
    c.px[i] = mix(4, 34, t) + 60 * Math.exp(-Math.pow((u - 0.82) / 0.3, 2)) * Math.pow(t, 3);
    c.px[i + 1] = mix(6, 12, t) + 8 * Math.pow(t, 3);
    c.px[i + 2] = mix(16, 24, t) + 26 * Math.exp(-Math.pow((u - 0.82) / 0.34, 2)) * Math.pow(t, 3);
    // ground below horizon: dark
    if (y > horizon) {
      const k = smoothstep(horizon, horizon + 30, y);
      c.px[i] = mix(c.px[i], 5, k); c.px[i + 1] = mix(c.px[i + 1], 4, k); c.px[i + 2] = mix(c.px[i + 2], 8, k);
    }
  });
  // stars
  for (let n = 0; n < 220; n++) {
    const sx = rnd() * w, sy = rnd() * horizon * 0.8, a = 0.15 + rnd() * 0.5;
    c.bokeh(sx, sy, 1 + rnd() * 1.4, [220, 225, 255], a * 0.6, 0.6);
  }
  // crimson haze band above horizon
  c.addBox(0, horizon - 160, w, horizon + 40, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - (horizon - 18)) / 46, 2)) * (0.35 + 0.65 * Math.exp(-Math.pow((x - w * 0.74) / (w * 0.3), 2))) * 0.55;
    c.px[i] += 170 * k; c.px[i + 1] += 26 * k; c.px[i + 2] += 44 * k;
  });
  // skyline silhouette: houses / rooftops
  let bx = -40;
  while (bx < w + 40) {
    const bw = 34 + rnd() * 84, bh = 18 + rnd() * 64;
    const roof = rnd() > 0.55;
    c.sdfOver([bx, horizon - bh, bx + bw, horizon + 10], (x, y) => {
      const inX = Math.max(bx - x, x - (bx + bw));
      let d = Math.max(inX, y - (horizon + 10));
      if (roof) {
        // simple pitched roof above rect
        const midx = bx + bw / 2, peak = horizon - bh - bw * 0.18;
        const roofD = Math.max(Math.abs(x - midx) * (bw / 2) + (y - peak) * 1 - (bw / 2), (horizon - bh) - y);
        return Math.min(d, Math.max(roofD / 1.2, -10) + 0);
      }
      return d;
    }, [6, 5, 10], 1, 1.2);
    bx += bw + rnd() * 10;
  }
  // warm lights scattered across the town
  for (let n = 0; n < 900; n++) {
    const ly = horizon - 24 + Math.pow(rnd(), 0.7) * 250;
    const lx = rnd() * w;
    if (ly > h) continue;
    const palette = [[255, 176, 96], [255, 204, 138], [255, 140, 80], [255, 226, 190], [230, 60, 66], [245, 245, 245]];
    const col = palette[Math.floor(rnd() * palette.length)];
    const r = 1.2 + rnd() * (ly > horizon ? 3.6 : 2.2);
    c.bokeh(lx, ly, r, col, 0.35 + rnd() * 0.55, 0.55);
  }
  // select large bokeh
  for (let n = 0; n < 26; n++) {
    const ly = horizon + 12 + rnd() * 200, lx = rnd() * w;
    c.bokeh(lx, ly, 10 + rnd() * 22, n % 4 === 0 ? CRIMSON : AMBER, 0.12 + rnd() * 0.12, 0.5, 0.8);
  }
  // foreground balcony: floor, top rail, balusters
  const railTop = h * 0.70, railBot = h * 0.755, floorY = h * 0.905;
  c.sdfOver([0, floorY, w, h], (x, y) => floorY - y, [4, 4, 6], 1, 1.4);
  // balusters with a subtle tapered profile
  for (let x = 60; x < w; x += 108) {
    c.sdfOver([x, railBot - 4, x + 22, floorY + 4], (xx, yy) => {
      const cx = x + 11;
      const wHalf = yy < h * 0.79 || yy > floorY - 46 ? 11 : 6;
      return Math.abs(xx - cx) - wHalf;
    }, [5, 5, 8], 1, 1.2);
  }
  // top rail
  c.sdfOver([0, railTop, w, railBot], (x, y) => Math.max(railTop - y, y - railBot) + 2, [5, 5, 8], 1, 1.4);
  // crimson rim light on rail top
  c.addBox(0, railTop - 3, w, railTop + 4, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - railTop) / 2.2, 2)) * (0.25 + 0.75 * Math.exp(-Math.pow((x - w * 0.78) / (w * 0.24), 2))) * 0.85;
    c.px[i] += 255 * k; c.px[i + 1] += 70 * k; c.px[i + 2] += 86 * k;
  });
  c.save("balcony-night.png", { grain: 5, vignette: 0.5, contrast: 1.06, seed: 19 });
}

/* ========================================================================== */
/* 4. CROWD LIVE — crowd silhouettes facing crimson stage light               */
/* ========================================================================== */
function crowdLive() {
  const w = 1600, h = 900, c = new Canvas(w, h);
  const rnd = mulberry32(2026);
  // stage glow backdrop
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const glow = Math.exp(-(Math.pow((u - 0.5) / 0.36, 2) + Math.pow((v - 0.52) / 0.4, 2)));
    const base = 5 + 26 * Math.exp(-Math.pow((v - 0.66) / 0.2, 2));
    c.px[i] = base + 190 * glow * 0.85;
    c.px[i + 1] = base * 0.5 + 26 * glow;
    c.px[i + 2] = base * 0.62 + 44 * glow;
  });
  // beams from behind the stage
  const beams = [
    { ox: w * 0.38, a: -0.42, wd: 0.06, s: 0.65 }, { ox: w * 0.5, a: 0.0, wd: 0.045, s: 0.85 },
    { ox: w * 0.58, a: 0.2, wd: 0.07, s: 0.7 }, { ox: w * 0.45, a: 0.5, wd: 0.05, s: 0.5 },
    { ox: w * 0.68, a: -0.25, wd: 0.04, s: 0.55 },
  ];
  c.addBox(0, 0, w, h * 0.8, (x, y, i) => {
    const haze = 0.55 + 0.45 * fbm(x / 190, y / 190, 3);
    let r = 0, g = 0, b = 0;
    for (const bm of beams) {
      const dx = x - bm.ox, dy = y - h * 0.62;
      const ang = Math.atan2(dx, -dy);
      const d = (ang - bm.a) / bm.wd;
      if (Math.abs(d) > 3) continue;
      const k = Math.exp(-d * d) * Math.exp(-Math.hypot(dx, dy) / (w * 0.55)) * bm.s * haze;
      r += 255 * k; g += 110 * k; b += 125 * k;
    }
    c.px[i] += r * 0.55; c.px[i + 1] += g * 0.45; c.px[i + 2] += b * 0.45;
  });
  // haze rising
  c.addBox(0, h * 0.4, w, h * 0.9, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - h * 0.62) / 90, 2)) * (0.3 + 0.7 * Math.exp(-Math.pow((x - w * 0.5) / (w * 0.26), 2))) * 0.42;
    c.px[i] += 255 * k; c.px[i + 1] += 74 * k; c.px[i + 2] += 90 * k;
  });

  // crowd silhouettes, three depth rows
  const rows = [
    { y: h * 0.70, r: 20, col: [22, 10, 14], step: 58, jitter: 18, alpha: 0.96 },
    { y: h * 0.79, r: 29, col: [12, 6, 9], step: 78, jitter: 22, alpha: 0.98 },
    { y: h * 0.92, r: 42, col: [5, 4, 6], step: 112, jitter: 34, alpha: 1 },
  ];
  for (const row of rows) {
    const people = [];
    for (let x = -40 + rnd() * row.step; x < w + 60; x += row.step * (0.78 + rnd() * 0.45)) {
      people.push({ x, y: row.y + (rnd() - 0.5) * row.r * 0.75, r: row.r * (0.82 + rnd() * 0.38), arm: rnd() > 0.72, armSide: rnd() > 0.5 ? 1 : -1 });
    }
    for (const p of people) {
      // rim glow behind head/shoulders
      c.bokeh(p.x + p.r * 0.25, p.y - p.r * 0.3, p.r * 1.22, CRIMSON, 0.3, 0.5);
    }
    for (const p of people) {
      const { x, y, r } = p;
      // shoulders
      c.sdfOver([x - r * 2.2, y, x + r * 2.2, y + r * 3], (xx, yy) => {
        const ex = (xx - x) / (r * 1.72), ey = (yy - (y + r * 1.3)) / (r * 1.25);
        return (Math.hypot(ex, ey) - 1) * (r * 1.1);
      }, row.col, row.alpha, 1.6);
      // head
      c.sdfOver([x - r, y - r, x + r, y + r], (xx, yy) => Math.hypot(xx - x, yy - y) - r, row.col, row.alpha, 1.4);
      // raised arm + hand
      if (p.arm && row.r >= 29) {
        const hx = x + p.armSide * r * (0.7 + rnd() * 0.5), hy = y - r * (2.1 + rnd() * 0.8);
        c.lineOver(x + p.armSide * r * 0.7, y + r * 0.4, hx, hy, r * 0.42, row.col, row.alpha, 1.6);
        c.sdfOver([hx - r * 0.6, hy - r * 0.6, hx + r * 0.6, hy + r * 0.6], (xx, yy) => Math.hypot(xx - hx, yy - hy) - r * 0.36, row.col, row.alpha, 1.4);
      }
    }
  }
  // floating haze sparkles / phone lights
  for (let n = 0; n < 40; n++) {
    const sx = w * (0.08 + rnd() * 0.84), sy = h * (0.42 + rnd() * 0.26);
    c.bokeh(sx, sy, 1.5 + rnd() * 3.5, n % 3 === 0 ? OFFWHITE : [255, 170, 130], 0.25 + rnd() * 0.5, 0.5);
  }
  c.save("crowd-live.png", { grain: 5, vignette: 0.55, contrast: 1.08, seed: 29 });
}

/* ========================================================================== */
/* 5. CULTURE TEXTURE — domain-warped crimson smoke / silk                     */
/* ========================================================================== */
function cultureTexture() {
  const w = 1600, h = 900, c = new Canvas(w, h);
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const nx = u * 2.6, ny = v * 1.5;
    const q1 = fbm(nx + 1.1, ny + 3.4, 4);
    const q2 = fbm(nx + 7.2, ny + 0.6, 4);
    const wx = nx + 1.9 * q1, wy = ny + 1.6 * q2;
    const f = fbm(wx, wy, 5);
    const ridgeSrc = fbm(wx * 1.7 + 11.0, wy * 1.7 + 4.0, 4);
    const fold = Math.pow(1 - Math.abs(2 * ridgeSrc - 1), 5.5);
    const t = smoothstep(0.38, 0.74, f);
    const edgeFade = smoothstep(0.0, 0.16, u) * (1 - smoothstep(0.84, 1.0, u)) * smoothstep(0.0, 0.2, v) * (1 - smoothstep(0.8, 1.0, v));
    const k = (0.18 + 0.82 * edgeFade);
    c.px[i] = (4 + 214 * t * 0.95 + 255 * fold * 0.55) * k;
    c.px[i + 1] = (3 + 22 * t + 118 * fold * 0.55 + 20 * t * fold) * k;
    c.px[i + 2] = (6 + 46 * t + 128 * fold * 0.5) * k;
  });
  c.save("culture-texture.png", { grain: 5, vignette: 0.5, contrast: 1.08, exposure: 1.02, seed: 37 });
}

/* ========================================================================== */
/* 6. STUDIO DETAIL — microphone silhouette & bokeh                           */
/* ========================================================================== */
function studioDetail() {
  const w = 1200, h = 800, c = new Canvas(w, h);
  const rnd = mulberry32(303);
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const gl = Math.exp(-(Math.pow((u - 0.72) / 0.42, 2) + Math.pow((v - 0.42) / 0.5, 2)));
    c.px[i] = 6 + 62 * gl; c.px[i + 1] = 6 + 8 * gl; c.px[i + 2] = 9 + 22 * gl;
  });
  // bokeh field right side
  for (let n = 0; n < 26; n++) {
    const bx = w * (0.42 + rnd() * 0.6), by = h * (0.06 + rnd() * 0.88), br = 16 + rnd() * 74;
    const col = n % 5 === 0 ? OFFWHITE : n % 3 === 0 ? AMBER : n % 2 === 0 ? CRIMSON : HOT;
    c.bokeh(bx, by, br, col, 0.07 + rnd() * 0.13, 0.4, 0.85);
  }
  // microphone stand & body (left-centre)
  const mx = 390;
  // rim light behind mic
  c.bokeh(mx - 10, 330, 190, CRIMSON, 0.22, 0.65);
  // stand
  c.sdfOver([mx - 8, 480, mx + 8, 800], (x, y) => Math.abs(x - mx) - 6, [7, 7, 10], 1, 1.2);
  // body
  const bodySdf = (x, y) => {
    const qx = Math.abs(x - mx) - 26, qy = Math.abs(y - 560) - 150;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 8;
  };
  c.sdfOver([mx - 40, 400, mx + 40, 720], bodySdf, [10, 10, 13], 1, 1.3);
  // capsule (head)
  const capSdf = (x, y) => {
    const qx = Math.abs(x - mx) - 52, qy = Math.abs(y - 235) - 96;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 46;
  };
  c.sdfOver([mx - 110, 80, mx + 110, 390], capSdf, [14, 14, 18], 1, 1.4);
  // grille lines (clipped to capsule)
  for (let gy = 128; gy < 348; gy += 13) {
    c.addBox(mx - 100, gy - 1, mx + 100, gy + 2, (x, y, i) => {
      const d = capSdf(x, y);
      if (d > -2) return;
      const k = 0.32 * smoothstep(-1, -14, d);
      c.px[i] += 120 * k; c.px[i + 1] += 120 * k; c.px[i + 2] += 132 * k;
    });
  }
  // crimson rim light along left edge of capsule & body
  c.addBox(mx - 110, 80, mx + 110, 390, (x, y, i) => {
    const d = capSdf(x, y);
    if (Math.abs(d) > 7) return;
    const side = smoothstep(mx + 20, mx - 95, x); // left side stronger
    const k = Math.exp(-Math.pow(Math.abs(d + 1) / 3.2, 2)) * (0.25 + 0.75 * side) * 0.95;
    c.px[i] += 255 * k; c.px[i + 1] += 78 * k; c.px[i + 2] += 96 * k;
  });
  c.addBox(mx - 34, 400, mx + 34, 720, (x, y, i) => {
    const d = bodySdf(x, y);
    if (Math.abs(d) > 6) return;
    const k = Math.exp(-Math.pow(Math.abs(d + 1) / 2.8, 2)) * smoothstep(mx + 10, mx - 30, x) * 0.6;
    c.px[i] += 255 * k; c.px[i + 1] += 78 * k; c.px[i + 2] += 96 * k;
  });
  // small clip / ring near top
  c.sdfOver([mx - 18, 58, mx + 18, 100], (x, y) => Math.hypot(x - mx, y - 84) - 12, [20, 20, 25], 1, 1.1);
  c.sdfOver([mx - 12, 84, mx + 12, 104], (x, y) => Math.hypot(x - mx, y - 84) - 7, [6, 6, 9], 1, 1.1);
  c.save("studio-detail.png", { grain: 5, vignette: 0.55, contrast: 1.08, seed: 41 });
}

/* ========================================================================== */
/* 7. STUDIO SESSION — speaker wall & LED strip illustration                  */
/* ========================================================================== */
function studioSession() {
  const w = 1600, h = 1200, c = new Canvas(w, h);
  // wall & floor
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const wallTop = 20 * Math.exp(-Math.pow((v - 0.38) / 0.26, 2)) * (0.35 + 0.65 * Math.exp(-Math.pow((u - 0.5) / 0.38, 2)));
    const floorGlow = Math.exp(-Math.pow((v - 0.9) / 0.12, 2)) * Math.exp(-Math.pow((u - 0.5) / 0.4, 2));
    c.px[i] = 7 + 16 * wallTop + 15 * floorGlow;
    c.px[i + 1] = 7 + 2.2 * wallTop + 2.4 * floorGlow;
    c.px[i + 2] = 10 + 4.5 * wallTop + 5 * floorGlow;
  });
  // LED strip
  const stripY = 430;
  c.addBox(0, stripY - 70, w, stripY + 70, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - stripY) / 24, 2)) * 0.3;
    c.px[i] += 255 * k; c.px[i + 1] += 66 * k; c.px[i + 2] += 84 * k;
  });
  c.line(120, stripY, w - 120, stripY, 5, [255, 190, 190], 0.95, 1.6);
  // vinyl records on wall
  const vinyls = [{ x: 400, y: 250, r: 105 }, { x: 1200, y: 250, r: 105 }, { x: 800, y: 235, r: 78 }];
  for (const v of vinyls) {
    c.sdfOver([v.x - v.r, v.y - v.r, v.x + v.r, v.y + v.r], (x, y) => Math.hypot(x - v.x, y - v.y) - v.r, [9, 9, 12], 1, 1.3);
    for (let rr = v.r - 12; rr > v.r * 0.36; rr -= 9) {
      c.sdf([v.x - rr, v.y - rr, v.x + rr, v.y + rr], (x, y) => Math.abs(Math.hypot(x - v.x, y - v.y) - rr) - 0.9, [255, 255, 255], 0.06, 0.8);
    }
    c.sdfOver([v.x - v.r * 0.34, v.y - v.r * 0.34, v.x + v.r * 0.34, v.y + v.r * 0.34], (x, y) => Math.hypot(x - v.x, y - v.y) - v.r * 0.32, v.r > 90 ? CRIMSON : AMBER, 0.85, 1.2);
    c.sdfOver([v.x - 6, v.y - 6, v.x + 6, v.y + 6], (x, y) => Math.hypot(x - v.x, y - v.y) - 5, [8, 8, 10], 1, 1);
  }
  // speaker cabinets
  const speakers = [{ x: 300, y: 600, w: 300, h: 540 }, { x: 1300, y: 600, w: 300, h: 540 }];
  for (const s of speakers) {
    const x0 = s.x - s.w / 2, y0 = s.y - s.h / 2, x1 = s.x + s.w / 2, y1 = s.y + s.h / 2, rr = 18;
    const cab = (x, y) => {
      const qx = Math.abs(x - s.x) - (s.w / 2 - rr), qy = Math.abs(y - s.y) - (s.h / 2 - rr);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
    };
    c.sdfOver([x0, y0, x1, y1], cab, [12, 12, 16], 1, 1.4);
    c.sdf([x0, y0, x1, y1], (x, y) => Math.abs(cab(x, y) + 4) - 1.2, [255, 255, 255], 0.1, 1);
    const cones = [{ cy: y0 + 180, r: 96 }, { cy: y0 + 400, r: 62 }];
    for (const cone of cones) {
      c.sdfOver([s.x - cone.r, cone.cy - cone.r, s.x + cone.r, cone.cy + cone.r], (x, y) => Math.hypot(x - s.x, y - cone.cy) - cone.r, [7, 7, 10], 1, 1.3);
      c.sdf([s.x - cone.r, cone.cy - cone.r, s.x + cone.r, cone.cy + cone.r], (x, y) => Math.abs(Math.hypot(x - s.x, y - cone.cy) - cone.r + 3) - 2.6, CRIMSON, 0.8, 1.2);
      c.sdfOver([s.x - cone.r * 0.42, cone.cy - cone.r * 0.42, s.x + cone.r * 0.42, cone.cy + cone.r * 0.42], (x, y) => Math.hypot(x - s.x, y - cone.cy) - cone.r * 0.36, [16, 16, 21], 1, 1.2);
      c.sdf([s.x - 18, cone.cy - 18, s.x + 18, cone.cy + 18], (x, y) => Math.hypot(x - s.x, y - cone.cy) - cone.r * 0.2, [40, 40, 48], 1, 1.2);
    }
    c.bokeh(s.x, y0 + 180, 150, CRIMSON, 0.12, 0.6);
  }
  // foreground desk silhouette
  c.sdfOver([0, 1040, w, h], (x, y) => 1040 - y, [5, 5, 8], 1, 1.5);
  c.addBox(0, 1036, w, 1046, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - 1040) / 3, 2)) * 0.3 * (0.4 + 0.6 * Math.exp(-Math.pow((x - w / 2) / (w * 0.5), 2)));
    c.px[i] += 255 * k; c.px[i + 1] += 70 * k; c.px[i + 2] += 88 * k;
  });
  // console lights
  for (let n = 0; n < 16; n++) {
    const lx = 250 + n * 74;
    c.bokeh(lx, 1105 + (n % 3) * 22, 14, n % 4 === 0 ? AMBER : CRIMSON, 0.42, 0.55);
    c.bokeh(lx, 1105 + (n % 3) * 22, 3.4, n % 4 === 0 ? AMBER : HOT, 0.9, 0.4);
  }
  c.save("studio-session.png", { grain: 5, vignette: 0.5, contrast: 1.08, seed: 43 });
}

/* ========================================================================== */
/* 8. POSTER ABSTRACT — brutalist arcs + waveform bars (portrait)             */
/* ========================================================================== */
function posterAbstract() {
  const w = 1000, h = 1500, c = new Canvas(w, h);
  const rnd = mulberry32(808);
  c.addBox(0, 0, w, h, (x, y, i) => {
    const u = x / w, v = y / h;
    const gl = Math.exp(-(Math.pow((u - 0.2) / 0.7, 2) + Math.pow((v - 0.9) / 0.5, 2)));
    c.px[i] = 8 + 26 * gl; c.px[i + 1] = 8 + 3 * gl; c.px[i + 2] = 9 + 8 * gl;
  });
  // concentric arcs anchored off-canvas lower-left
  const cx = 250, cy = 1330;
  const rings = [{ r: 280, t: 36, col: CRIMSON }, { r: 420, t: 10, col: [245, 245, 245] }, { r: 520, t: 48, col: CRIMSON }, { r: 680, t: 12, col: [245, 245, 245] }, { r: 800, t: 60, col: [150, 12, 34] }, { r: 930, t: 6, col: [245, 245, 245] }];
  for (const ring of rings) {
    c.sdfOver([cx - ring.r - ring.t, cy - ring.r - ring.t, cx + ring.r + ring.t, cy + ring.r + ring.t], (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      return Math.abs(d - ring.r) - ring.t / 2;
    }, ring.col, 1, 1.3);
  }
  // crimson top-right solid quarter-disc accent
  c.sdfOver([w - 300, 0, w, 300], (x, y) => {
    const d = Math.hypot(x - w, y - 0) - 240;
    return Math.max(d, -(y + 40));
  }, CRIMSON, 1, 1.4);
  // waveform bars
  let y = 300;
  for (let r = 0; r < 22; r++) {
    const len = 240 + rnd() * 520;
    const x0 = 110;
    c.sdfOver([x0, y, x0 + len, y + 9], (xx, yy) => Math.max(x0 - xx, xx - (x0 + len), y - yy, yy - (y + 9)), [245, 245, 245], 0.86, 1.1);
    y += 21;
  }
  // small dot grid
  for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 5; gy++) {
    const px = 760 + gx * 34, py = 360 + gy * 34;
    const on = (gx + gy * 2) % 5 !== 0;
    c.sdfOver([px, py, px + 14, py + 14], (xx, yy) => Math.max(px - xx, xx - (px + 14), py - yy, yy - (py + 14)), on ? [245, 245, 245] : CRIMSON, on ? 0.75 : 0.95, 1);
  }
  // off-white diagonal line & crimson small block
  c.line(110, 1370, 790, 1140, 5, [245, 245, 245], 0.9, 1.4);
  c.sdfOver([700, 1240, 900, 1420], (xx, yy) => Math.max(700 - xx, xx - 900, 1240 - yy, yy - 1420), CRIMSON, 1, 1.3);
  c.sdfOver([790, 1330, 900, 1420], (xx, yy) => Math.max(790 - xx, xx - 900, 1330 - yy, yy - 1420), [245, 245, 245], 0.95, 1.3);
  c.save("poster-abstract.png", { grain: 6.5, vignette: 0.42, contrast: 1.06, seed: 53 });
}

/* ========================================================================== */
/* 9. ABOUT AMBIENT — lone figure in a crimson spotlight                      */
/* ========================================================================== */
function aboutAmbient() {
  const w = 1200, h = 1500, c = new Canvas(w, h);
  const rnd = mulberry32(77);
  const sx = w * 0.54, sy = -60;
  c.addBox(0, 0, w, h, (x, y, i) => {
    const dx = x - sx, dy = y - sy;
    const spread = 0.20 + 0.045 * Math.min(1, y / h) * 1.4;
    const beamHalf = 40 + dy * spread;
    const inBeam = 1 - smoothstep(beamHalf * 0.55, beamHalf, Math.abs(dx));
    const fall = Math.exp(-dy / (h * 0.82));
    const haze = 0.6 + 0.4 * fbm(x / 230, y / 230, 3);
    const k = inBeam * fall * haze;
    c.px[i] = 5 + 225 * k * 0.82;
    c.px[i + 1] = 5 + 96 * k * 0.62;
    c.px[i + 2] = 8 + 112 * k * 0.66;
  });
  // dust particles
  for (let n = 0; n < 130; n++) {
    const py = 120 + rnd() * 1050;
    const spread = 50 + py * 0.2;
    const px = sx + (rnd() - 0.5) * 2 * spread;
    c.bokeh(px, py, 1 + rnd() * 2.2, [255, 214, 200], 0.2 + rnd() * 0.55, 0.5);
  }
  // floor glow
  c.addBox(0, 1230, w, 1420, (x, y, i) => {
    const k = Math.exp(-Math.pow((y - 1330) / 46, 2)) * Math.exp(-Math.pow((x - sx) / 300, 2)) * 0.55;
    c.px[i] += 255 * k * 0.85; c.px[i + 1] += 86 * k; c.px[i + 2] += 100 * k;
  });
  // figure silhouette (abstract, seen from behind)
  const fx = sx + 8, footY = 1360, headY = 690, headR = 62;
  const col = [4, 4, 6];
  // rim glow behind figure
  c.bokeh(fx - 8, headY - 6, headR * 1.7, CRIMSON, 0.34, 0.55);
  // legs
  c.sdfOver([fx - 130, 1010, fx - 4, footY], (x, y) => {
    const t = clamp((y - 1010) / (footY - 1010));
    const cx = fx - 62 + t * 10, half = mix(54, 34, t);
    return Math.abs(x - cx) - half + Math.max(0, y - footY + 16) * 2;
  }, col, 1, 1.5);
  c.sdfOver([fx + 4, 1010, fx + 130, footY], (x, y) => {
    const t = clamp((y - 1010) / (footY - 1010));
    const cx = fx + 62 - t * 10, half = mix(54, 34, t);
    return Math.abs(x - cx) - half + Math.max(0, y - footY + 16) * 2;
  }, col, 1, 1.5);
  // torso / jacket silhouette
  c.sdfOver([fx - 190, 760, fx + 190, 1100], (x, y) => {
    const t = clamp((y - 800) / 280);
    const half = mix(168, 106, t);
    const shoulder = smoothstep(0, 1, clamp((y - 760) / 70));
    const rounded = Math.max(Math.abs(x - fx) - half * (0.55 + 0.45 * shoulder), 760 - y);
    return Math.max(rounded, y - 1070);
  }, col, 1, 1.6);
  // head
  c.sdfOver([fx - headR, headY - headR, fx + headR, headY + headR], (x, y) => Math.hypot(x - fx, y - headY) - headR, col, 1, 1.5);
  // neck
  c.sdfOver([fx - 32, headY + headR - 12, fx + 32, 790], (x, y) => Math.max(Math.abs(x - fx) - 30, headY + headR - 16 - y), col, 1, 1.4);
  // crimson rim light strokes on left side of silhouette
  c.addBox(fx - 190, 640, fx + 40, 1380, (x, y, i) => {
    const rim = Math.exp(-Math.pow((x - (fx - 96)) / 8, 2)) * smoothstep(660, 760, y) * (1 - smoothstep(1040, 1100, y)) * 0.34;
    const headRim = Math.exp(-Math.pow((x - (fx - headR * 0.72)) / 7, 2)) * Math.abs(y - headY) < 70 ? 0.45 : 0;
    const k = rim + (Math.abs(y - headY) < 64 && Math.abs(x - (fx - headR * 0.7)) < 16 ? headRim * Math.exp(-Math.pow(Math.abs(y - headY) / 46, 2)) : 0);
    c.px[i] += 255 * k; c.px[i + 1] += 78 * k; c.px[i + 2] += 96 * k;
  });
  c.save("about-ambient.png", { grain: 5.5, vignette: 0.58, contrast: 1.08, seed: 61 });
}

/* ========================================================================== */
/* 10. OG / SOCIAL SHARE IMAGE — 1200x630                                      */
/* ========================================================================== */
function ogImage() {
  const w = 1200, h = 630, c = new Canvas(w, h);
  const ox = w * 0.84, oy = -60;
  const beams = [{ a: 0.42, wd: 0.05, s: 0.75 }, { a: 0.1, wd: 0.06, s: 1.0 }, { a: -0.2, wd: 0.045, s: 0.7 }, { a: -0.5, wd: 0.035, s: 0.45 }];
  c.addBox(0, 0, w, h, (x, y, i) => {
    const dx = x - ox, dy = y - oy;
    const ang = Math.atan2(dx, dy), dist = Math.hypot(dx, dy);
    const haze = 0.6 + 0.4 * fbm(x / 170, y / 170, 3);
    const side = 0.3 + 0.7 * smoothstep(0.1, 0.6, x / w);
    let r = 0, g = 0, b = 0;
    for (const bm of beams) {
      const d = (ang - bm.a) / bm.wd;
      const k = Math.exp(-d * d) * Math.exp(-dist / (w * 0.8)) * bm.s * haze * side;
      r += CRIMSON[0] * k * 1.1 + HOT[0] * k * 0.15; g += CRIMSON[1] * k + HOT[1] * k * 0.15; b += CRIMSON[2] * k + HOT[2] * k * 0.15;
    }
    const base = 6 + 16 * Math.exp(-Math.pow((y / h - 0.9) / 0.18, 2));
    c.px[i] = base * 1.6 + r; c.px[i + 1] = base * 0.6 + g; c.px[i + 2] = base * 0.7 + b;
  });
  // concentric off-white rings, small, upper-right
  for (let n = 0; n < 4; n++) {
    const rr = 70 + n * 36;
    c.sdf([w - 170 - rr, 110 - rr, w - 170 + rr, 110 + rr], (x, y) => Math.abs(Math.hypot(x - (w - 170), y - 110) - rr) - 1.6, OFFWHITE, 0.34 - n * 0.05, 1);
  }
  c.save("og-image.png", { grain: 4.5, vignette: 0.5, contrast: 1.1, seed: 67 });
}

/* --------------------------------- run ----------------------------------- */
console.log("Generating procedural Hitboss SA brand artwork…");
const t0 = Date.now();
heroAtmosphere();
studioConsole();
balconyNight();
crowdLive();
cultureTexture();
studioDetail();
studioSession();
posterAbstract();
aboutAmbient();
ogImage();
console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${path.relative(ROOT, OUT)}`);
