/**
 * Builds the self-contained interactive WebGL 3D HTML page (`pumped-hydro-3d.html`)
 * from the exact same shared 3D coordinates and 15-part taxonomy in `model.mjs`.
 *
 * Left-to-right orientation matches `pumped-hydro-isometric.html`:
 *   Upper reservoir (1) on LEFT (-x), Lower reservoir (12) on RIGHT (+x),
 *   cutaway face (+y_world -> -y_gl) facing directly toward the viewer.
 */
import {
  PARTS,
  ASSUMPTIONS,
  WORLD,
  WATERWAY_MAIN,
  WATERWAY_TAIL,
  SURGE_LINE,
  POWER_PATH,
  EXPLODED_ASSEMBLIES,
} from "./model.mjs";

export function buildWebglHtml() {
  const legendHtml = PARTS.map(
    (p) =>
      `<button type="button" class="part-btn" data-part="${p.id}" aria-pressed="false">` +
      `<span class="part-num">${p.id}</span>` +
      `<span class="part-body"><span class="part-name">${p.name}</span><span class="part-fn">${p.fn}</span></span>` +
      `</button>`
  ).join("\n");

  const sizesHtml = ASSUMPTIONS.sizes.map((s) => `<li>${s}</li>`).join("");
  const scaleHtml = ASSUMPTIONS.notToScale.map((s) => `<li>${s}</li>`).join("");

  const sceneData = JSON.stringify({
    PARTS,
    WORLD,
    WATERWAY_MAIN,
    WATERWAY_TAIL,
    SURGE_LINE,
    POWER_PATH,
    EXPLODED_ASSEMBLIES,
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Pumped Hydro Storage Plant — Interactive WebGL 3D Model</title>
<style>
:root {
  --bg: #f4f5f2;
  --surface: #fbfcfa;
  --surface-2: #eff1ed;
  --ink: #1e2326;
  --muted: #5a646b;
  --border: #dce0da;
  --water-deep: #1e5f7c;
  --power: #c97a20;
  --shadow: 0 12px 34px rgba(24, 32, 38, 0.08), 0 2px 6px rgba(24, 32, 38, 0.04);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
.page {
  max-width: 1240px;
  margin: 0 auto;
  padding: 16px 18px 34px;
}
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  margin-bottom: 12px;
}
.title-block h1 {
  font-size: clamp(16px, 2.2vw, 22px);
  font-weight: 650;
  letter-spacing: -0.02em;
  margin: 0;
}
.title-block p {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--muted);
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.seg {
  display: inline-flex;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 2px;
  gap: 2px;
}
.seg button {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--muted);
  font: 500 12px/1.2 inherit;
  padding: 6px 10px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 180ms ease, color 180ms ease, box-shadow 180ms ease;
  white-space: nowrap;
}
.seg button[aria-pressed="true"] {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.seg button.mode-gen[aria-pressed="true"] { color: var(--water-deep); }
.seg button.mode-pump[aria-pressed="true"] { color: var(--power); }

.card {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow);
  overflow: hidden;
}
.card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 9px 15px;
  border-bottom: 1px solid #ecefe9;
  font-size: 11.5px;
  color: var(--muted);
}
.fig-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 600;
  color: var(--ink);
}
.readout {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--ink);
  font-weight: 500;
}

.viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  min-height: 360px;
  max-height: 74vh;
  background: radial-gradient(circle at 48% 36%, #fcfcfa 0%, #f3f5f1 75%, #ebeee8 100%);
  user-select: none;
  touch-action: none;
}
#gl-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}
#gl-canvas:active { cursor: grabbing; }

.section-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 260ms ease;
}
.section-overlay.show { opacity: 1; }
.section-overlay svg { width: 100%; height: 100%; display: block; }

.pin-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.pin-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.pin-btn {
  position: absolute;
  left: 0;
  top: 0;
  width: 24px;
  height: 24px;
  margin-left: -12px;
  margin-top: -12px;
  border-radius: 999px;
  border: 1.5px solid #22282d;
  background: rgba(255, 255, 255, 0.96);
  color: #1c2226;
  font: 700 11px/1 ui-sans-serif, system-ui, sans-serif;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 2px 6px rgba(20, 28, 34, 0.16);
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
  padding: 0;
}
.pin-btn:hover,
.pin-btn:focus-visible,
.pin-btn[aria-pressed="true"] {
  background: #1c2226;
  color: #ffffff;
  border-color: #1c2226;
  z-index: 20;
}
.pin-btn.dimmed { opacity: 0.48; }

.hud-hint {
  position: absolute;
  left: 12px;
  bottom: 10px;
  font-size: 11px;
  color: #546068;
  background: rgba(251, 252, 250, 0.88);
  border: 1px solid rgba(212, 218, 212, 0.9);
  border-radius: 7px;
  padding: 4px 8px;
  pointer-events: none;
  backdrop-filter: blur(4px);
}

.exp-pill {
  position: absolute;
  right: 12px;
  bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ink);
  background: rgba(251, 252, 250, 0.92);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 5px 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
.exp-pill input[type="range"] { width: 92px; accent-color: var(--water-deep); }

.inspector {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 15px;
  border-top: 1px solid #ecefe9;
  background: #f9faf8;
  min-height: 44px;
}
.insp-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--ink);
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
}
.insp-text { font-size: 13px; line-height: 1.35; }
.insp-text strong { font-weight: 650; margin-right: 6px; }
.insp-text span { color: var(--muted); }

.legend-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}
.part-btn {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  text-align: left;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
}
.part-btn:hover { border-color: #9ba5ad; }
.part-btn[aria-pressed="true"] {
  border-color: var(--ink);
  background: #f1f5f7;
  box-shadow: 0 2px 8px rgba(24, 34, 40, 0.08);
}
.part-num {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1.3px solid var(--ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  margin-top: 1px;
}
.part-btn[aria-pressed="true"] .part-num { background: var(--ink); color: #fff; }
.part-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.part-name { font-size: 12.5px; font-weight: 650; line-height: 1.25; }
.part-fn { font-size: 11.5px; color: var(--muted); line-height: 1.32; }

.notes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.note-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 12px 14px;
}
.note-card h2 {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
}
.note-card ul { margin: 0; padding-left: 17px; font-size: 12px; line-height: 1.48; }
.note-card li + li { margin-top: 4px; }

@media (max-width: 900px) {
  .legend-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .notes-grid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .page { padding: 10px 10px 24px; }
  .topbar { gap: 6px; margin-bottom: 8px; }
  .title-block h1 { font-size: 15px; }
  .title-block p { font-size: 11px; }
  .seg button { font-size: 10.5px; padding: 5px 7px; }
  .card-head { padding: 7px 10px; font-size: 10.5px; }
  .viewport { aspect-ratio: 4 / 3.4; min-height: 310px; max-height: 54vh; }
  .pin-btn { width: 20px; height: 20px; margin-left: -10px; margin-top: -10px; font-size: 9.5px; }
  .hud-hint { display: none; }
  .exp-pill { right: 6px; bottom: 6px; padding: 4px 7px; font-size: 10.5px; }
  .exp-pill input[type="range"] { width: 64px; }
  .inspector { padding: 8px 10px; min-height: 38px; }
  .insp-text { font-size: 11.5px; }
  .legend-grid { grid-template-columns: 1fr; gap: 6px; }
}
</style>
</head>
<body>
<main class="page">
  <header class="topbar">
    <div class="title-block">
      <h1>Generic Pumped Hydro Storage Plant — Interactive 3D</h1>
      <p>WebGL 3D cutaway with soft shadows · orbit, zoom, explode unit (6–8) &amp; section head view</p>
    </div>
    <div class="controls">
      <div class="seg" role="group" aria-label="Camera preset">
        <button type="button" data-preset="iso" aria-pressed="true">Isometric</button>
        <button type="button" data-preset="section" aria-pressed="false">Section (ΔH)</button>
        <button type="button" data-preset="exploded" aria-pressed="false">Exploded (6–8)</button>
        <button type="button" data-preset="powerhouse" aria-pressed="false">Cavern</button>
      </div>
      <div class="seg" role="group" aria-label="Operating mode">
        <button type="button" class="mode-gen" data-mode="generating" aria-pressed="true">Generating</button>
        <button type="button" class="mode-pump" data-mode="pumping" aria-pressed="false">Pumping</button>
      </div>
    </div>
  </header>

  <section class="card" aria-label="Interactive WebGL 3D pumped hydro storage plant">
    <div class="card-head">
      <span class="fig-tag" id="fig-tag">WEBGL 3D · ISOMETRIC CUTAWAY</span>
      <span class="readout" id="readout">GENERATING · water 1 → 12 · power 8 → 14 · ΔH = 100 u</span>
    </div>

    <div class="viewport" id="viewport">
      <canvas id="gl-canvas" aria-label="Interactive 3D WebGL model of a generic pumped hydro storage plant"></canvas>
      <div class="section-overlay" id="section-overlay" aria-hidden="true">
        <svg id="section-svg" viewBox="0 0 1000 562" preserveAspectRatio="none"></svg>
      </div>
      <div class="pin-overlay" id="pin-overlay">
        <svg class="pin-lines" id="pin-lines"></svg>
      </div>
      <div class="hud-hint">Drag to orbit · Scroll to zoom · Shift-drag to pan · Click pin 1–15</div>
      <div class="exp-pill">
        <label for="exp-slider">Explode 6–8</label>
        <input id="exp-slider" type="range" min="0" max="100" value="0"/>
        <span id="exp-val">0%</span>
      </div>
    </div>

    <div class="inspector" aria-live="polite">
      <span class="insp-badge" id="insp-num">—</span>
      <div class="insp-text" id="insp-text">
        <strong>Click any numbered pin (1–15) or part below</strong>
        <span>Switch Generating / Pumping to reverse water flow, runner spin, and grid power flow.</span>
      </div>
    </div>
  </section>

  <section aria-label="Numbered parts list">
    <div class="legend-grid" id="legend">${legendHtml}</div>
  </section>

  <section class="notes-grid" aria-label="Assumed schematic dimensions and scale notes">
    <div class="note-card">
      <h2>Assumed Schematic Sizes</h2>
      <ul>${sizesHtml}</ul>
    </div>
    <div class="note-card">
      <h2>What Is Not to Scale</h2>
      <ul>${scaleHtml}</ul>
    </div>
  </section>
</main>

<script type="module">
const DATA = ${sceneData};
const { PARTS, WORLD } = DATA;
const byId = new Map(PARTS.map((p) => [p.id, p]));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Map world coordinates (where +y is cutaway front, +x is right) into right-handed GL
// where camera sits on -Y looking toward +Y so +X is SCREEN RIGHT (Upper Reservoir LEFT, Lower RIGHT)!
const toGL = ([x, y, z]) => [x, -y, z];

const m4 = {
  ident: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
      }
    }
    return o;
  },
  translate(x, y, z) {
    const o = m4.ident(); o[12] = x; o[13] = y; o[14] = z; return o;
  },
  scale(x, y, z) {
    const o = m4.ident(); o[0] = x; o[5] = y; o[10] = z; return o;
  },
  rotZ(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
  },
  basis(pos, dir, sx, sy, sz) {
    const d = v3.norm(dir);
    const up = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    const u = v3.norm(v3.cross(up, d));
    const v = v3.cross(d, u);
    return new Float32Array([
      d[0]*sx, d[1]*sx, d[2]*sx, 0,
      u[0]*sy, u[1]*sy, u[2]*sy, 0,
      v[0]*sz, v[1]*sz, v[2]*sz, 0,
      pos[0],  pos[1],  pos[2],  1,
    ]);
  },
  perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  },
  ortho(l, r, b, t, n, f) {
    const lr = 1 / (l - r), bt = 1 / (b - t), nf = 1 / (n - f);
    return new Float32Array([
      -2 * lr, 0, 0, 0,
      0, -2 * bt, 0, 0,
      0, 0, 2 * nf, 0,
      (l + r) * lr, (t + b) * bt, (f + n) * nf, 1,
    ]);
  },
  lookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
    let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
      -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
      -(zx*eye[0]+zy*eye[1]+zz*eye[2]),
      1,
    ]);
  },
  project(p, mvp) {
    const x = mvp[0]*p[0] + mvp[4]*p[1] + mvp[8]*p[2] + mvp[12];
    const y = mvp[1]*p[0] + mvp[5]*p[1] + mvp[9]*p[2] + mvp[13];
    const z = mvp[2]*p[0] + mvp[6]*p[1] + mvp[10]*p[2] + mvp[14];
    const w = mvp[3]*p[0] + mvp[7]*p[1] + mvp[11]*p[2] + mvp[15];
    return [x / w, y / w, z / w, w];
  },
};

const v3 = {
  sub: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]],
  add: (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]],
  mul: (a, s) => [a[0]*s, a[1]*s, a[2]*s],
  cross: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]],
  norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; },
};

// Procedural 3D mesh builder that automatically maps world (x, y, z) -> right-handed GL (x, -y, z)
class MeshBuilder {
  constructor() { this.pos = []; this.nor = []; }
  tri(a, b, c, n) {
    const ga = toGL(a), gb = toGL(b), gc = toGL(c);
    const nm = n ? [n[0], -n[1], n[2]] : v3.norm(v3.cross(v3.sub(gc, ga), v3.sub(gb, ga)));
    // Swapping gb, gc preserves outward CCW winding after y -> -y mirror
    this.pos.push(...ga, ...gc, ...gb);
    this.nor.push(...nm, ...nm, ...nm);
  }
  triSmooth(a, b, c, na, nb, nc) {
    const ga = toGL(a), gb = toGL(b), gc = toGL(c);
    this.pos.push(...ga, ...gc, ...gb);
    this.nor.push(na[0], -na[1], na[2], nc[0], -nc[1], nc[2], nb[0], -nb[1], nb[2]);
  }
  quad(a, b, c, d, n) {
    this.tri(a, b, c, n);
    this.tri(a, c, d, n);
  }
  box(x0, y0, z0, x1, y1, z1) {
    const p = [
      [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
      [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],
    ];
    this.quad(p[4],p[5],p[6],p[7],[0,0,1]);
    this.quad(p[3],p[2],p[1],p[0],[0,0,-1]);
    this.quad(p[3],p[7],p[6],p[2],[0,1,0]);
    this.quad(p[0],p[1],p[5],p[4],[0,-1,0]);
    this.quad(p[1],p[2],p[6],p[5],[1,0,0]);
    this.quad(p[0],p[4],p[7],p[3],[-1,0,0]);
  }
  extrudeXZ(poly, y0, y1) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, z1] = poly[i], [x2, z2] = poly[(i+1)%poly.length];
      area += x1 * z2 - x2 * z1;
    }
    const pts = area < 0 ? [...poly].reverse() : [...poly];
    const idx = pts.map((_, i) => i);
    const tris = [];
    const cross2 = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
    const inTri = (p, a, b, c) =>
      cross2(a, b, p) >= -1e-5 && cross2(b, c, p) >= -1e-5 && cross2(c, a, p) >= -1e-5;
    let guard = 0;
    while (idx.length > 3 && guard++ < 500) {
      let cut = false;
      for (let i = 0; i < idx.length; i++) {
        const i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length];
        const a = pts[i0], b = pts[i1], c = pts[i2];
        if (cross2(a, b, c) <= 1e-5) continue;
        let ok = true;
        for (let j = 0; j < idx.length; j++) {
          const ij = idx[j];
          if (ij !== i0 && ij !== i1 && ij !== i2 && inTri(pts[ij], a, b, c)) { ok = false; break; }
        }
        if (ok) { tris.push([i0, i1, i2]); idx.splice(i, 1); cut = true; break; }
      }
      if (!cut) break;
    }
    if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
    for (const [i0, i1, i2] of tris) {
      const a = pts[i0], b = pts[i1], c = pts[i2];
      this.tri([a[0], y1, a[1]], [c[0], y1, c[1]], [b[0], y1, b[1]], [0, 1, 0]);
      this.tri([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y0, c[1]], [0, -1, 0]);
    }
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length];
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
      const n = [dz / len, 0, -dx / len];
      this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z1], [x1, y0, z1], n);
    }
  }
  cylinder(cx, cy, z0, z1, r0, r1 = r0, segs = 28, startA = 0, spanA = Math.PI * 2) {
    const closed = Math.abs(spanA - Math.PI * 2) < 1e-3;
    for (let i = 0; i < segs; i++) {
      const a0 = startA + (i / segs) * spanA, a1 = startA + ((i + 1) / segs) * spanA;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + r0*c0, cy + r0*s0, z0], p10 = [cx + r0*c1, cy + r0*s1, z0];
      const p11 = [cx + r1*c1, cy + r1*s1, z1], p01 = [cx + r1*c0, cy + r1*s0, z1];
      const slope = (r0 - r1) / Math.max(0.001, z1 - z0);
      const n0 = v3.norm([c0, s0, slope]), n1 = v3.norm([c1, s1, slope]);
      this.triSmooth(p00, p10, p11, n0, n1, n1);
      this.triSmooth(p00, p11, p01, n0, n1, n0);
      if (closed) {
        if (r1 > 0.01) this.tri([cx, cy, z1], p01, p11, [0, 0, 1]);
        if (r0 > 0.01) this.tri([cx, cy, z0], p10, p00, [0, 0, -1]);
      }
    }
  }
  sphere(cx, cy, cz, r, rings = 14, segs = 22) {
    for (let j = 0; j < rings; j++) {
      const t0 = (j / rings) * Math.PI, t1 = ((j + 1) / rings) * Math.PI;
      for (let i = 0; i < segs; i++) {
        const p0 = (i / segs) * Math.PI * 2, p1 = ((i + 1) / segs) * Math.PI * 2;
        const pt = (t, p) => [Math.sin(t)*Math.cos(p), Math.sin(t)*Math.sin(p), Math.cos(t)];
        const n00 = pt(t0, p0), n10 = pt(t1, p0), n11 = pt(t1, p1), n01 = pt(t0, p1);
        const w = (n) => [cx + n[0]*r, cy + n[1]*r, cz + n[2]*r];
        this.triSmooth(w(n00), w(n10), w(n11), n00, n10, n11);
        this.triSmooth(w(n00), w(n11), w(n01), n00, n11, n01);
      }
    }
  }
  tube(pts, rFn, segs = 14, openFront = false) {
    const radiusAt = typeof rFn === "function" ? rFn : () => rFn;
    const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tang = v3.norm(v3.sub(next, prev));
      // Orient frame so u points roughly toward +y (viewer cutaway side)
      const sideY = [0, 1, 0];
      const v = v3.norm(v3.cross(tang, sideY));
      const u = v3.cross(v, tang); // points toward +y cutaway face!
      const r = radiusAt(i / Math.max(1, pts.length - 1));
      const ring = [];
      // Skip angle 0 (±0.38π around +u/+y) when openFront=true so cutaway faces the camera!
      const a0 = openFront ? Math.PI * 0.36 : 0;
      const span = openFront ? Math.PI * 1.28 : Math.PI * 2;
      for (let k = 0; k <= segs; k++) {
        const a = a0 + (k / segs) * span;
        const n = v3.add(v3.mul(u, Math.cos(a)), v3.mul(v, Math.sin(a)));
        ring.push({ p: v3.add(p, v3.mul(n, r)), n });
      }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) {
      const rA = rings[i], rB = rings[i + 1];
      for (let k = 0; k < segs; k++) {
        const a0 = rA[k], a1 = rA[k + 1], b1 = rB[k + 1], b0 = rB[k];
        this.triSmooth(a0.p, b0.p, b1.p, a0.n, b0.n, b1.n);
        this.triSmooth(a0.p, b1.p, a1.p, a0.n, b1.n, a1.n);
      }
    }
  }
  bar(a, b, r = 0.55) { this.tube([a, b], r, 6, false); }
}

function fillet3(pts, rad = 6, steps = 5) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const ba = v3.sub(a, b), bc = v3.sub(c, b);
    const d = Math.min(rad, Math.hypot(...ba) * 0.42, Math.hypot(...bc) * 0.42);
    const p0 = v3.add(b, v3.mul(v3.norm(ba), d));
    const p1 = v3.add(b, v3.mul(v3.norm(bc), d));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, omt = 1 - t;
      out.push([
        omt*omt*p0[0] + 2*omt*t*b[0] + t*t*p1[0],
        omt*omt*p0[1] + 2*omt*t*b[1] + t*t*p1[1],
        omt*omt*p0[2] + 2*omt*t*b[2] + t*t*p1[2],
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function samplePathWithDir(pts, u) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1], pts[i+1][2]-pts[i][2]);
    segs.push({ a: pts[i], b: pts[i+1], l, s: total });
    total += l;
  }
  const d = Math.max(0, Math.min(1, u)) * total;
  for (const seg of segs) {
    if (d <= seg.s + seg.l + 1e-5) {
      const t = seg.l > 0 ? (d - seg.s) / seg.l : 0;
      const p = [
        seg.a[0] + (seg.b[0] - seg.a[0]) * t,
        seg.a[1] + (seg.b[1] - seg.a[1]) * t,
        seg.a[2] + (seg.b[2] - seg.a[2]) * t,
      ];
      const dir = v3.norm(v3.sub(seg.b, seg.a));
      return { p, dir };
    }
  }
  const last = segs[segs.length - 1];
  return { p: last.b, dir: v3.norm(v3.sub(last.b, last.a)) };
}

// ============================================================================
// WEBGL SETUP + SOFT PCF SHADOW SHADERS
// ============================================================================
const canvas = document.getElementById("gl-canvas");
const gl = canvas.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true });
if (!gl) {
  document.getElementById("viewport").innerHTML = "<p style='padding:24px'>WebGL is unavailable in this browser.</p>";
  throw new Error("WebGL unavailable");
}

function compile(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}
function link(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

const SHADOW_SIZE = 1024;
const shadowProg = link(
  \`attribute vec3 aPos;
   uniform mat4 uLightVP;
   uniform mat4 uModel;
   varying float vDepth;
   void main() {
     vec4 lp = uLightVP * uModel * vec4(aPos, 1.0);
     vDepth = lp.z * 0.5 + 0.5;
     gl_Position = lp;
   }\`,
  \`precision highp float;
   varying float vDepth;
   vec4 packDepth(float v) {
     vec4 enc = vec4(1.0, 255.0, 65025.0, 16581375.0) * v;
     enc = fract(enc);
     enc -= enc.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
     return enc;
   }
   void main() { gl_FragColor = packDepth(clamp(vDepth, 0.0, 1.0)); }\`
);

const mainProg = link(
  \`attribute vec3 aPos;
   attribute vec3 aNor;
   uniform mat4 uVP;
   uniform mat4 uModel;
   uniform mat4 uLightVP;
   varying vec3 vNor;
   varying vec3 vWorld;
   varying vec4 vLightPos;
   void main() {
     vec4 wp = uModel * vec4(aPos, 1.0);
     vWorld = wp.xyz;
     vNor = normalize((uModel * vec4(aNor, 0.0)).xyz);
     vLightPos = uLightVP * wp;
     gl_Position = uVP * wp;
   }\`,
  \`precision highp float;
   varying vec3 vNor;
   varying vec3 vWorld;
   varying vec4 vLightPos;
   uniform vec3 uColor;
   uniform float uAlpha;
   uniform float uSpec;
   uniform float uStrata;
   uniform float uEmissive;
   uniform float uDim;
   uniform float uHighlight;
   uniform vec3 uEye;
   uniform vec3 uLightDir;
   uniform sampler2D uShadowMap;
   uniform float uUseShadow;

   float unpackDepth(vec4 rgba) {
     return dot(rgba, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0));
   }

   float shadowFactor(vec4 lp, float ndl) {
     if (uUseShadow < 0.5) return 1.0;
     vec3 p = lp.xyz / lp.w * 0.5 + 0.5;
     if (p.x < 0.01 || p.x > 0.99 || p.y < 0.01 || p.y > 0.99 || p.z > 1.0) return 1.0;
     float bias = max(0.0026 * (1.0 - ndl), 0.0012);
     float texel = 1.0 / 1024.0;
     float vis = 0.0;
     for (int x = -1; x <= 1; x++) {
       for (int y = -1; y <= 1; y++) {
         float sd = unpackDepth(texture2D(uShadowMap, p.xy + vec2(float(x), float(y)) * texel * 1.6));
         vis += (p.z - bias <= sd) ? 1.0 : 0.0;
       }
     }
     return mix(0.66, 1.0, vis / 9.0);
   }

   void main() {
     vec3 N = normalize(vNor);
     vec3 L = normalize(uLightDir);
     vec3 V = normalize(uEye - vWorld);
     float ndl = max(dot(N, L), 0.0);
     float sh = shadowFactor(vLightPos, ndl);

     vec3 sky = vec3(0.99, 0.995, 1.0);
     vec3 ground = vec3(0.81, 0.82, 0.79);
     vec3 hemi = mix(ground, sky, N.z * 0.5 + 0.5);
     vec3 fillL = normalize(vec3(0.55, -0.55, 0.45));
     float fill = max(dot(N, fillL), 0.0) * 0.22;

     vec3 base = uColor;
     if (uStrata > 0.5) {
       float band = sin(vWorld.z * 0.24 + vWorld.x * 0.012) * 0.5 + 0.5;
       base *= mix(0.955, 1.025, band);
     }

     vec3 H = normalize(L + V);
     float spec = pow(max(dot(N, H), 0.0), 34.0) * uSpec * sh;
     vec3 lit = base * (hemi * 0.62 + ndl * sh * 0.50 + fill) + vec3(spec);
     lit = mix(lit, base * 1.18, uEmissive);

     if (uHighlight > 0.5) {
       float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
       lit = mix(lit, vec3(0.16, 0.52, 0.72), rim * 0.30) * 1.06;
     } else if (uDim > 0.5) {
       lit = mix(lit, vec3(0.92, 0.93, 0.91), 0.48);
     }
     gl_FragColor = vec4(lit, uAlpha);
   }\`
);

const shadowTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, shadowTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
const shadowRb = gl.createRenderbuffer();
gl.bindRenderbuffer(gl.RENDERBUFFER, shadowRb);
gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW_SIZE, SHADOW_SIZE);
const shadowFbo = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadowTex, 0);
gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shadowRb);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

function makeDrawable(mb, opts) {
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.pos), gl.STATIC_DRAW);
  const norBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, norBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.nor), gl.STATIC_DRAW);
  return {
    posBuf,
    norBuf,
    count: mb.pos.length / 3,
    partId: opts.partId ?? 0,
    color: opts.color || [0.82, 0.83, 0.80],
    alpha: opts.alpha ?? 1.0,
    spec: opts.spec ?? 0.08,
    strata: opts.strata ? 1.0 : 0.0,
    emissive: opts.emissive ?? 0.0,
    castShadow: opts.castShadow ?? true,
    useShadow: opts.useShadow ?? true,
    transparent: (opts.alpha ?? 1.0) < 0.99,
    explodeVec: opts.explodeVec || null, // in world coords [dx, dy, dz]
    spinPivot: opts.spinPivot || null,   // in world coords [x, y, z]
    model: m4.ident(),
  };
}

// ============================================================================
// BUILD COMPLETE 15-PART 3D SCENE (UPPER LEFT, LOWER RIGHT, CUTAWAY FRONT!)
// ============================================================================
const drawables = [];
const addMesh = (fn, opts) => {
  const mb = new MeshBuilder();
  fn(mb);
  const d = makeDrawable(mb, opts);
  drawables.push(d);
  return d;
};

// Studio ground plane catching soft shadows
addMesh((m) => m.box(-560, -440, -20.5, 560, 440, -19.5), {
  partId: 0, color: [0.955, 0.96, 0.945], spec: 0.0, castShadow: false,
});

// Machined plinth & feet
addMesh((m) => {
  const pl = WORLD.plinth;
  m.box(pl.x, pl.y, pl.z0, pl.x + pl.w, pl.y + pl.d, 0);
  for (const fx of [pl.x + 24, pl.x + pl.w - 24]) {
    for (const fy of [pl.y + 20, pl.y + pl.d - 20]) {
      m.cylinder(fx, fy, pl.z0 - pl.footH, pl.z0, 8.2, 6.2, 20);
    }
  }
}, { partId: 0, color: [0.85, 0.86, 0.84], spec: 0.12 });

// Mountain geological cutaway rock mass
addMesh((m) => {
  const rearPoly = [[-200,0],[200,0],[200,54],[136,54],[116,102],[54,102],[-24,138],[-62,148],[-94,154],[-200,158]];
  m.extrudeXZ(rearPoly, -58, -46);

  const leftPoly = [[-200,0],[10,0],[10,122],[-24,138],[-62,148],[-94,154],[-104,154],[-104,126],[-194,126],[-194,156],[-200,156]];
  m.extrudeXZ(leftPoly, -46, 20);

  m.box(10, -46, 0, 96, 20, 14);
  const roofPoly = [
    [10, 76],[10, 122],[54, 102],[96, 102],[96, 76],
    ...Array.from({ length: 15 }, (_, i) => {
      const a = (i / 14) * Math.PI;
      return [53 + 43 * Math.cos(a), 76 + 18 * Math.sin(a)];
    }),
  ];
  m.extrudeXZ(roofPoly, -46, 20);
  m.box(10, -46, 14, 96, -32, 94);

  const rightPoly = [[96,0],[200,0],[200,54],[194,54],[194,28],[136,28],[136,54],[116,102],[96,102]];
  m.extrudeXZ(rightPoly, -46, 20);

  m.box(-200, 20, 0, -86, 40, 126);
  m.box(129, 20, 0, 200, 40, 28);
}, { partId: 0, color: [0.855, 0.84, 0.80], spec: 0.04, strata: true });

// PART 1: Upper reservoir & concrete gravity dam
addMesh((m) => {
  m.extrudeXZ([[-104,126],[-86,126],[-93,158],[-104,158]], -46, 40);
  for (const py of [-32, -8, 16]) m.box(-103, py, 158, -93, py + 5, 163);
  m.box(-104, -46, 158, -101.8, 40, 160.8);
}, { partId: 1, color: [0.91, 0.915, 0.895], spec: 0.08 });

addMesh((m) => {
  m.box(-194, -46, 126, -104, 40, WORLD.zUpperWater);
}, { partId: 1, color: [0.33, 0.66, 0.81], alpha: 0.78, spec: 0.35, castShadow: false });

// PART 2: Upper intake and gate
addMesh((m) => {
  m.box(-107, 17, 124, -97, 31, 158);
  m.box(-106, 18, 158, -98, 30, 164.5);
  for (let i = 0; i < 4; i++) m.box(-107.6, 19, 127 + i*3.2, -106.8, 29, 128 + i*3.2);
}, { partId: 2, color: [0.86, 0.88, 0.87], spec: 0.14 });

// PART 3: Headrace tunnel (open cutaway trough facing viewer)
addMesh((m) => {
  m.tube([[-98, 24, 128], [-38, 24, 128]], WORLD.rHeadrace + 1.2, 16, true);
  for (const hx of [-86, -68, -50]) m.tube([[hx-1.2,24,128],[hx+1.2,24,128]], WORLD.rHeadrace + 2.2, 16, true);
}, { partId: 3, color: [0.84, 0.85, 0.83], spec: 0.1 });

// PART 4: Surge tank (cutaway opening toward +y viewer)
addMesh((m) => {
  m.cylinder(WORLD.xSurge, 24, 124, 154, 7.2, 7.2, 24, Math.PI * 0.72, Math.PI * 1.56);
  m.cylinder(WORLD.xSurge, 24, 154, 173, 10.4, 10.4, 24, Math.PI * 0.72, Math.PI * 1.56);
  m.cylinder(WORLD.xSurge, 24, 173, 176, 10.8, 6.2, 24);
}, { partId: 4, color: [0.88, 0.89, 0.87], spec: 0.1 });

const surgeWaterMesh = addMesh((m) => {
  m.cylinder(WORLD.xSurge, 24, 126, 152, 5.1, 5.1, 20);
}, { partId: 4, color: [0.33, 0.66, 0.81], alpha: 0.85, spec: 0.25, castShadow: false });

// PART 5: Penstock (cutaway inclined steel trough + thrust anchor block)
const penRoute = fillet3([[-38,24,128],[-30,24,125],[8,24,38],[16,20,34]], 7, 6);
addMesh((m) => {
  m.tube(penRoute, WORLD.rPenstock + 0.9, 16, true);
  m.box(3, 16, 25, 14, 29, 39);
}, { partId: 5, color: [0.73, 0.78, 0.82], spec: 0.28 });

// PART 9: Underground powerhouse cavern
addMesh((m) => {
  m.box(10, -32, 14, 96, -30.5, 88);
  m.box(10, -31, 12, 96, 22, 15);
  m.box(10, -31, 49, 68, 22, 53);
  m.box(68, -31, 44, 96, 22, 48);
  m.box(12, -28, 78, 94, -24, 81.5);
  m.box(12, 16, 78, 94, 20, 81.5);
  m.cylinder(WORLD.xUnit, WORLD.yUnitRear, 28, 48, 10.5, 10.5, 20);
  m.cylinder(WORLD.xUnit, WORLD.yUnitRear, 53, 76, 12.2, 12.2, 20);
}, { partId: 9, color: [0.56, 0.60, 0.63], spec: 0.08 });

addMesh((m) => {
  m.box(34, -26, 81.5, 43, 18, 85);
  m.box(35.5, 6, 85, 41.5, 14, 88);
}, { partId: 9, color: [0.84, 0.66, 0.30], spec: 0.22 });

// PART 6: Main inlet spherical valve — pulls smoothly forward into clear foreground when exploded!
addMesh((m) => {
  m.sphere(22, 20, 34, 6.4, 14, 22);
  m.tube([[16,20,34],[18,20,34]], 7.2, 18, false);
  m.tube([[26,20,34],[28,20,34]], 7.2, 18, false);
  m.cylinder(22, 20, 39, 47.5, 2.3, 2.3, 16);
  m.box(18, 15, 15, 26, 25, 28);
}, { partId: 6, color: [0.71, 0.77, 0.82], spec: 0.32, explodeVec: [-18, 34, 6] });

// PART 7: Reversible pump-turbine (spiral case + runner + shaft — explodes cleanly forward & vertically!)
addMesh((m) => {
  const sp = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const a = -Math.PI * 0.72 + t * Math.PI * 1.85;
    const rr = 10.5 + 3.2 * t;
    sp.push([WORLD.xUnit + rr * Math.cos(a), WORLD.yUnitFront + rr * Math.sin(a), WORLD.zRunner]);
  }
  m.tube(sp, (t) => 2.5 + 2.4 * t, 14, false);
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 30, 44, 10.2, 9.4, 24);
}, { partId: 7, color: [0.74, 0.80, 0.85], spec: 0.32, explodeVec: [0, 34, 6] });

// Rotating Reversible Francis Runner
addMesh((m) => {
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 28, 36, 7.6, 5.2, 22);
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    m.bar(
      [WORLD.xUnit + Math.cos(a)*3.0, WORLD.yUnitFront + Math.sin(a)*3.0, 34.5],
      [WORLD.xUnit + Math.cos(a)*8.6, WORLD.yUnitFront + Math.sin(a)*8.6, 29.8],
      0.85
    );
  }
}, {
  partId: 7, color: [0.32, 0.65, 0.80], spec: 0.38,
  explodeVec: [0, 34, -8],
  spinPivot: [WORLD.xUnit, WORLD.yUnitFront, 0],
});

// Forged vertical main shaft
addMesh((m) => {
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 36, 56, 3.0, 3.0, 20);
}, { partId: 7, color: [0.80, 0.84, 0.88], spec: 0.42, explodeVec: [0, 34, 18] });

// PART 8: Motor-generator (salient-pole rotor + cutaway stator + exciter cap)
addMesh((m) => {
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 55, 72, 9.2, 9.2, 22);
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    m.bar(
      [WORLD.xUnit + Math.cos(a)*9.4, WORLD.yUnitFront + Math.sin(a)*9.4, 56],
      [WORLD.xUnit + Math.cos(a)*9.4, WORLD.yUnitFront + Math.sin(a)*9.4, 71],
      0.95
    );
  }
}, {
  partId: 8, color: [0.84, 0.56, 0.24], spec: 0.36,
  explodeVec: [0, 34, 24],
  spinPivot: [WORLD.xUnit, WORLD.yUnitFront, 0],
});

addMesh((m) => {
  // Cutaway stator shell open toward viewer (+y)
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 53, 75, 13.4, 13.4, 28, Math.PI * 0.72, Math.PI * 1.56);
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 53, 55.5, 14.0, 14.0, 28);
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 73, 75.5, 14.0, 14.0, 28);
}, { partId: 8, color: [0.76, 0.81, 0.85], spec: 0.28, explodeVec: [0, 34, 46] });

addMesh((m) => {
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 75.5, 79, 9.5, 9.5, 24);
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 79, 83.5, 5.5, 4.8, 20);
}, { partId: 8, color: [0.82, 0.85, 0.88], spec: 0.30, explodeVec: [0, 34, 62] });

// PART 10: Draft tube cone & tailrace tunnel
const tailRoute = fillet3([[46,18,28],[46,18,18],[56,20,17],[78,24,21],[129,24,36]], 6, 6);
addMesh((m) => {
  m.cylinder(WORLD.xUnit, WORLD.yUnitFront, 19, 28, 7.8, 5.8, 22);
}, { partId: 10, color: [0.72, 0.77, 0.81], spec: 0.24, explodeVec: [0, 34, -18] });

addMesh((m) => {
  m.tube(tailRoute, WORLD.rTailrace * 0.92 + 0.8, 16, true);
}, { partId: 10, color: [0.83, 0.84, 0.82], spec: 0.1 });

// PART 11: Lower intake and gate
addMesh((m) => {
  m.box(129, 17, 28, 139, 31, 55);
  m.box(130, 18, 55, 138, 30, 60.5);
  for (let i = 0; i < 4; i++) m.box(138.8, 19, 32 + i*3.4, 139.6, 29, 33 + i*3.4);
}, { partId: 11, color: [0.86, 0.88, 0.87], spec: 0.14 });

// PART 12: Lower reservoir & downstream embankment weir
addMesh((m) => {
  m.box(194, -46, 28, 200, 40, 54);
}, { partId: 12, color: [0.90, 0.91, 0.89], spec: 0.08 });

addMesh((m) => {
  m.box(139, -46, 28, 194, 40, WORLD.zLowerWater);
}, { partId: 12, color: [0.33, 0.66, 0.81], alpha: 0.78, spec: 0.35, castShadow: false });

// PART 13: Main transformer + busbar + HV cable shaft
addMesh((m) => {
  m.box(72, 2, 48, 88, 20, 50.2);
  m.box(73.5, 4, 50.2, 86.5, 18, 63);
  for (let f = 0; f < 4; f++) m.box(75 + f*2.8, 18, 51.4, 76.4 + f*2.8, 20.2, 61.2);
  m.tube([[75.5, 8, 65.5], [84.5, 8, 65.5]], 2.2, 14, false);
  for (const bx of [76, 80, 84]) m.cylinder(bx, 13.5, 63, 68.2, 1.0, 0.8, 12);
  m.tube(fillet3([[54,18,66],[68,18,66],[74,13.5,62]], 3, 4), 1.8, 10, false);
  m.tube(fillet3([[80,13.5,68],[80,-10,74],[80,-10,104]], 4, 4), 1.8, 10, false);
}, { partId: 13, color: [0.83, 0.62, 0.35], spec: 0.28 });

// PART 14: Switchyard & lattice transmission pylon + 3-phase grid line
const wireMid = [[106,-11,130],[148,-16,125],[192,-22,133]];
addMesh((m) => {
  m.box(60, -44, 101.5, 116, 12, 103.8);
  for (const dy of [-10, -2, 6]) {
    m.box(85, -14 + dy - 1.5, 103.8, 91, -14 + dy + 1.5, 106);
    m.cylinder(88, -14 + dy, 106, 112.5, 1.1, 0.9, 12);
  }
  for (const gy of [-28, -14, 0]) m.box(93, gy - 1, 103.8, 95, gy + 1, 119);
  m.box(93, -29, 119, 95.5, 1, 121);
  const px = 106, py = -22, z0 = 103.8, zMid = 128, zTop = 142;
  const B = [[px-6,py-6,z0],[px+6,py-6,z0],[px+6,py+6,z0],[px-6,py+6,z0]];
  const Wp = [[px-2.5,py-2.5,zMid],[px+2.5,py-2.5,zMid],[px+2.5,py+2.5,zMid],[px-2.5,py+2.5,zMid]];
  const Pk = [px, py, zTop];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.bar(B[i], Wp[i], 0.55); m.bar(Wp[i], Pk, 0.45); m.bar(Wp[i], Wp[j], 0.42);
    const m1 = v3.mul(v3.add(B[i], Wp[i]), 0.5), m2 = v3.mul(v3.add(B[j], Wp[j]), 0.5);
    m.bar(B[i], m2, 0.35); m.bar(B[j], m1, 0.35); m.bar(m1, Wp[j], 0.35); m.bar(m2, Wp[i], 0.35);
  }
  m.bar([px, py - 12, zMid + 2], [px, py + 12, zMid + 2], 0.55);
  m.bar([px, py - 9, zTop - 4], [px, py + 9, zTop - 4], 0.5);
  m.tube([[px,py-11,zMid+2],[148,-36,125],[192,-38,133]], 0.45, 6, false);
  m.tube(wireMid, 0.45, 6, false);
  m.tube([[px,py+8,zTop-4],[148,-22,133],[192,-28,140]], 0.45, 6, false);
}, { partId: 14, color: [0.68, 0.72, 0.76], spec: 0.22 });

// PART 15: Underground control room & visible hillside access tunnel portal!
addMesh((m) => {
  m.box(68, -22, 66, 94, 20, 68.5);
  m.box(70, -20, 68.5, 93, 18, 78);
  // Sloping access tunnel to visible front-right escarpment portal at (124, 14, 74)
  m.tube([[93, 4, 72], [112, 10, 73], [126, 14, 74]], 4.8, 14, false);
  m.box(122, 6, 68, 134, 22, 70.5);
}, { partId: 15, color: [0.76, 0.84, 0.87], spec: 0.16 });

addMesh((m) => {
  // Dark arched portal mouth facing outward on the hillside
  m.box(126.2, 10, 70.5, 127.6, 18, 77.2);
}, { partId: 15, color: [0.20, 0.24, 0.27], spec: 0.04 });

// ============================================================================
// TANGENT-ALIGNED FLOW CAPSULES (STRICTLY INSIDE CONDUITS & CENTER GRID WIRE!)
// ============================================================================
const capsuleMb = new MeshBuilder();
capsuleMb.sphere(0, 0, 0, 1.0, 8, 12);
const waterCapsule = makeDrawable(capsuleMb, { partId: 0, color: [0.12, 0.55, 0.78], emissive: 0.45, castShadow: false, useShadow: false });
const powerCapsule = makeDrawable(capsuleMb, { partId: 0, color: [0.95, 0.54, 0.10], emissive: 0.78, castShadow: false, useShadow: false });

const smoothWaterMain = fillet3([[-98,24,128],[-38,24,128],[-30,24,125],[8,24,38],[16,20,34],[38,18,34]], 6, 6);
const smoothWaterTail = fillet3([[46,18,28],[46,18,18],[56,20,17],[78,24,21],[128,24,36]], 6, 6);
const smoothPowerPath = fillet3([
  [54,18,66],[68,18,66],[74,13.5,62],[80,13.5,68],[80,-10,74],[80,-10,108],
  [89,-14,112],[95,-14,119], ...wireMid,
], 3, 5);

// ============================================================================
// CAMERA, PRESETS, PINS & UI STATE
// ============================================================================
const viewport = document.getElementById("viewport");
const pinOverlay = document.getElementById("pin-overlay");
const pinLines = document.getElementById("pin-lines");
const sectionOverlay = document.getElementById("section-overlay");
const sectionSvg = document.getElementById("section-svg");
const readout = document.getElementById("readout");
const figTag = document.getElementById("fig-tag");
const inspNum = document.getElementById("insp-num");
const inspText = document.getElementById("insp-text");
const expSlider = document.getElementById("exp-slider");
const expVal = document.getElementById("exp-val");

const PRESETS = {
  iso:        { yaw: 0.30, pitch: 0.36, target: [0, 0, 74],   zoom: 1.0,  fov: 36, explode: 0, title: "WEBGL 3D · ISOMETRIC CUTAWAY" },
  section:    { yaw: 0.0,  pitch: 0.02, target: [0, 0, 82],   zoom: 0.96, fov: 22, explode: 0, title: "WEBGL 3D · LONGITUDINAL SECTION (ΔH)" },
  exploded:   { yaw: 0.32, pitch: 0.24, target: [38, -44, 72], zoom: 0.56, fov: 34, explode: 1, title: "WEBGL 3D · EXPLODED PUMP-TURBINE & MOTOR-GENERATOR" },
  powerhouse: { yaw: 0.18, pitch: 0.20, target: [52, -16, 56], zoom: 0.46, fov: 34, explode: 0, title: "WEBGL 3D · UNDERGROUND POWERHOUSE CAVERN" },
};

const cam = {
  yaw: PRESETS.iso.yaw, pitch: PRESETS.iso.pitch, target: [...PRESETS.iso.target],
  zoom: PRESETS.iso.zoom, fov: PRESETS.iso.fov,
  tYaw: PRESETS.iso.yaw, tPitch: PRESETS.iso.pitch, tTarget: [...PRESETS.iso.target],
  tZoom: PRESETS.iso.zoom, tFov: PRESETS.iso.fov,
};

const state = {
  preset: "iso",
  mode: "generating",
  selected: null,
  explodeTarget: 0,
  explode: 0,
  flowSpeed: 1,
  waterPhase: 0,
  powerPhase: 0,
  spinAngle: 0,
  surgeClock: 0,
};

const pinEls = PARTS.map((p) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "pin-btn";
  b.dataset.part = String(p.id);
  b.textContent = String(p.id);
  b.setAttribute("aria-pressed", "false");
  b.setAttribute("aria-label", p.id + ". " + p.name + ": " + p.fn);
  b.addEventListener("click", (e) => { e.stopPropagation(); selectPart(p.id); });
  pinOverlay.appendChild(b);
  return b;
});

function updateReadout() {
  figTag.textContent = PRESETS[state.preset]?.title || "WEBGL 3D · FREE ORBIT";
  const m = state.mode === "generating"
    ? "GENERATING · water 1 → 12 · power 8 → 14"
    : "PUMPING · power 14 → 8 · water 12 → 1";
  const p = state.selected ? byId.get(state.selected) : null;
  readout.textContent = p ? m + " · [" + p.id + "] " + p.name : m + " · ΔH = 100 u";
}

function selectPart(id) {
  state.selected = state.selected === id ? null : id;
  pinEls.forEach((b) => {
    const pid = Number(b.dataset.part);
    b.setAttribute("aria-pressed", state.selected === pid ? "true" : "false");
    b.classList.toggle("dimmed", Boolean(state.selected && state.selected !== pid));
  });
  document.querySelectorAll(".part-btn").forEach((b) => {
    b.setAttribute("aria-pressed", Number(b.dataset.part) === state.selected ? "true" : "false");
  });
  if (state.selected) {
    const p = byId.get(state.selected);
    inspNum.textContent = String(p.id);
    inspText.innerHTML = "<strong>" + p.name + "</strong><span>" + p.fn + "</span>";
  } else {
    inspNum.textContent = "—";
    inspText.innerHTML = "<strong>Click any numbered pin (1–15) or part below</strong><span>Switch Generating / Pumping to reverse water flow, runner spin, and grid power flow.</span>";
  }
  updateReadout();
}

function setPreset(name, instant = false) {
  const pr = PRESETS[name];
  if (!pr) return;
  state.preset = name;
  cam.tYaw = pr.yaw; cam.tPitch = pr.pitch; cam.tTarget = [...pr.target];
  cam.tZoom = pr.zoom; cam.tFov = pr.fov;
  state.explodeTarget = pr.explode;
  expSlider.value = String(Math.round(pr.explode * 100));
  expVal.textContent = expSlider.value + "%";
  if (instant || reducedMotion) {
    cam.yaw = cam.tYaw; cam.pitch = cam.tPitch; cam.target = [...cam.tTarget];
    cam.zoom = cam.tZoom; cam.fov = cam.tFov; state.explode = state.explodeTarget;
  }
  document.querySelectorAll("[data-preset]").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.preset === name ? "true" : "false")
  );
  sectionOverlay.classList.toggle("show", name === "section");
  updateReadout();
}

function setMode(m) {
  state.mode = m;
  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.mode === m ? "true" : "false")
  );
  updateReadout();
}

document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => setPreset(b.dataset.preset)));
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
document.querySelectorAll(".part-btn").forEach((b) => b.addEventListener("click", () => selectPart(Number(b.dataset.part))));
expSlider.addEventListener("input", () => {
  state.explodeTarget = Number(expSlider.value) / 100;
  expVal.textContent = expSlider.value + "%";
});

let drag = null;
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2 };
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.pan) {
    cam.tTarget[0] -= dx * 0.45 * cam.tZoom;
    cam.tTarget[2] += dy * 0.45 * cam.tZoom;
  } else {
    cam.tYaw += dx * 0.0065;
    cam.tPitch = Math.max(-0.08, Math.min(1.22, cam.tPitch + dy * 0.006));
  }
  sectionOverlay.classList.remove("show");
});
canvas.addEventListener("pointerup", () => { drag = null; });
canvas.addEventListener("pointercancel", () => { drag = null; });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  cam.tZoom = Math.max(0.28, Math.min(1.9, cam.tZoom * (1 + e.deltaY * 0.0009)));
}, { passive: false });
canvas.addEventListener("dblclick", () => setPreset("iso"));

function baseFitDistance(aspect, fovDeg) {
  const fovRad = (fovDeg * Math.PI) / 180;
  const halfH = Math.tan(fovRad / 2);
  const halfW = halfH * aspect;
  return Math.max(248 / Math.max(0.25, halfW), 126 / Math.max(0.25, halfH)) * 1.05;
}

// Soft architectural key light from upper-front-left in GL space (-X, -Y, +Z)
const lightDir = v3.norm([-0.46, -0.58, 0.82]);
const lightVP = m4.mul(
  m4.ortho(-265, 265, -180, 215, 40, 780),
  m4.lookAt(v3.mul(lightDir, 410), [0, 0, 68], [0, 0, 1])
);

const locShadow = {
  aPos: gl.getAttribLocation(shadowProg, "aPos"),
  uLightVP: gl.getUniformLocation(shadowProg, "uLightVP"),
  uModel: gl.getUniformLocation(shadowProg, "uModel"),
};
const locMain = {
  aPos: gl.getAttribLocation(mainProg, "aPos"),
  aNor: gl.getAttribLocation(mainProg, "aNor"),
  uVP: gl.getUniformLocation(mainProg, "uVP"),
  uModel: gl.getUniformLocation(mainProg, "uModel"),
  uLightVP: gl.getUniformLocation(mainProg, "uLightVP"),
  uColor: gl.getUniformLocation(mainProg, "uColor"),
  uAlpha: gl.getUniformLocation(mainProg, "uAlpha"),
  uSpec: gl.getUniformLocation(mainProg, "uSpec"),
  uStrata: gl.getUniformLocation(mainProg, "uStrata"),
  uEmissive: gl.getUniformLocation(mainProg, "uEmissive"),
  uDim: gl.getUniformLocation(mainProg, "uDim"),
  uHighlight: gl.getUniformLocation(mainProg, "uHighlight"),
  uEye: gl.getUniformLocation(mainProg, "uEye"),
  uLightDir: gl.getUniformLocation(mainProg, "uLightDir"),
  uShadowMap: gl.getUniformLocation(mainProg, "uShadowMap"),
  uUseShadow: gl.getUniformLocation(mainProg, "uUseShadow"),
};

function computeModelMatrix(d) {
  let mat = m4.ident();
  if (d.spinPivot) {
    const [px, py, pz] = toGL(d.spinPivot);
    mat = m4.mul(m4.translate(px, py, pz), m4.mul(m4.rotZ(state.spinAngle), m4.translate(-px, -py, -pz)));
  }
  if (d.explodeVec && state.explode > 0.001) {
    const ev = toGL(d.explodeVec);
    mat = m4.mul(
      m4.translate(ev[0] * state.explode, ev[1] * state.explode, ev[2] * state.explode),
      mat
    );
  }
  return mat;
}

let lastPinCoords = [];
function updatePins(vp, cssW, cssH) {
  const isPhone = cssW < 520;
  const minDist = isPhone ? 23 : 28;
  const pad = isPhone ? 15 : 20;

  const raw = PARTS.map((p) => {
    let ax = p.anchor3d[0], ay = p.anchor3d[1], az = p.anchor3d[2];
    if (p.id === 15) { ax = 124; ay = 14; az = 74; } // visible hillside access portal!
    if (state.explode > 0.01) {
      if (p.id === 6) { ax -= 18 * state.explode; ay += 34 * state.explode; az += 6 * state.explode; }
      else if (p.id === 7) { ay += 34 * state.explode; az += 4 * state.explode; }
      else if (p.id === 8) { ay += 34 * state.explode; az += 46 * state.explode; }
    }
    const pr = m4.project(toGL([ax, ay, az]), vp);
    const sx = (pr[0] * 0.5 + 0.5) * cssW;
    const sy = (0.5 - pr[1] * 0.5) * cssH;
    const visible = pr[3] > 0 && sx >= -40 && sx <= cssW + 40 && sy >= -40 && sy <= cssH + 40;
    const ox = (p.pinOffsetIso[0] || 0) * (isPhone ? 0.55 : 0.85);
    const oy = (p.pinOffsetIso[1] || 0) * (isPhone ? 0.55 : 0.85);
    return {
      id: p.id, sx, sy,
      x: Math.max(pad, Math.min(cssW - pad, sx + ox)),
      y: Math.max(pad, Math.min(cssH - pad, sy + oy)),
      visible,
    };
  });

  for (let it = 0; it < 50; it++) {
    let moved = false;
    for (let i = 0; i < raw.length; i++) {
      for (let j = i + 1; j < raw.length; j++) {
        const dx = raw[j].x - raw[i].x, dy = raw[j].y - raw[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          const ux = dist > 0.01 ? dx / dist : 1, uy = dist > 0.01 ? dy / dist : 0;
          const push = (minDist - dist) * 0.52;
          raw[i].x -= ux * push; raw[i].y -= uy * push;
          raw[j].x += ux * push; raw[j].y += uy * push;
          moved = true;
        }
      }
      raw[i].x = Math.max(pad, Math.min(cssW - pad, raw[i].x));
      raw[i].y = Math.max(pad, Math.min(cssH - pad, raw[i].y));
    }
    if (!moved) break;
  }

  let linesMarkup = "";
  raw.forEach((p, idx) => {
    const el = pinEls[idx];
    const inView = p.sx >= 4 && p.sx <= cssW - 4 && p.sy >= 4 && p.sy <= cssH - 4 && p.visible;
    el.style.display = inView ? "flex" : "none";
    if (!inView) return;
    el.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px)";
    const dist = Math.hypot(p.sx - p.x, p.sy - p.y);
    if (dist > 11) {
      linesMarkup += '<line x1="' + p.x.toFixed(1) + '" y1="' + p.y.toFixed(1) + '" x2="' + p.sx.toFixed(1) + '" y2="' + p.sy.toFixed(1) + '" stroke="#283138" stroke-opacity="0.65" stroke-width="1"/>';
      linesMarkup += '<circle cx="' + p.sx.toFixed(1) + '" cy="' + p.sy.toFixed(1) + '" r="2.2" fill="#283138" stroke="#fff" stroke-width="0.8"/>';
    }
  });
  pinLines.innerHTML = linesMarkup;
  lastPinCoords = raw.filter((p) => p.sx >= 4 && p.sx <= cssW - 4 && p.sy >= 4 && p.sy <= cssH - 4 && p.visible);

  if (state.preset === "section") {
    const pTop = m4.project(toGL([-194, 24, WORLD.zUpperWater]), vp);
    const pBot = m4.project(toGL([136, 24, WORLD.zLowerWater]), vp);
    const pRun = m4.project(toGL([62, 24, WORLD.zRunner]), vp);
    const yT = (0.5 - pTop[1] * 0.5) * 562;
    const yB = (0.5 - pBot[1] * 0.5) * 562;
    const yR = (0.5 - pRun[1] * 0.5) * 562;
    const xL = Math.max(52, (pTop[0] * 0.5 + 0.5) * 1000 - 38);
    const xSub = (pRun[0] * 0.5 + 0.5) * 1000;
    sectionSvg.innerHTML =
      '<line x1="' + xL.toFixed(1) + '" y1="' + yT.toFixed(1) + '" x2="940" y2="' + yT.toFixed(1) + '" stroke="#1e5f7c" stroke-width="1.1" stroke-dasharray="5 5" stroke-opacity="0.55"/>' +
      '<line x1="' + xL.toFixed(1) + '" y1="' + yB.toFixed(1) + '" x2="940" y2="' + yB.toFixed(1) + '" stroke="#1e5f7c" stroke-width="1.1" stroke-dasharray="5 5" stroke-opacity="0.55"/>' +
      '<line x1="' + xL.toFixed(1) + '" y1="' + yT.toFixed(1) + '" x2="' + xL.toFixed(1) + '" y2="' + yB.toFixed(1) + '" stroke="#1e5f7c" stroke-width="2.2"/>' +
      '<rect x="' + (xL - 42).toFixed(1) + '" y="' + ((yT + yB) / 2 - 20).toFixed(1) + '" width="84" height="40" rx="6" fill="rgba(255,255,255,0.95)" stroke="#1e5f7c" stroke-width="1.2"/>' +
      '<text x="' + xL.toFixed(1) + '" y="' + ((yT + yB) / 2 - 2).toFixed(1) + '" text-anchor="middle" fill="#144962" font-size="12" font-weight="700">ΔH = 100 u</text>' +
      '<text x="' + xL.toFixed(1) + '" y="' + ((yT + yB) / 2 + 12).toFixed(1) + '" text-anchor="middle" fill="#476675" font-size="9.5" font-weight="600">Gross Head</text>' +
      '<line x1="' + xSub.toFixed(1) + '" y1="' + yB.toFixed(1) + '" x2="' + xSub.toFixed(1) + '" y2="' + yR.toFixed(1) + '" stroke="#1e5f7c" stroke-width="1.6"/>' +
      '<rect x="' + (xSub + 6).toFixed(1) + '" y="' + ((yB + yR) / 2 - 10).toFixed(1) + '" width="106" height="20" rx="4" fill="rgba(255,255,255,0.94)" stroke="#1e5f7c" stroke-width="1"/>' +
      '<text x="' + (xSub + 59).toFixed(1) + '" y="' + ((yB + yR) / 2 + 4).toFixed(1) + '" text-anchor="middle" fill="#144962" font-size="10" font-weight="700">Submergence 14 u</text>';
  }
}

function drawCapsuleList(geom, samples, lenScale, radScale) {
  gl.bindBuffer(gl.ARRAY_BUFFER, geom.posBuf);
  gl.vertexAttribPointer(locMain.aPos, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, geom.norBuf);
  gl.vertexAttribPointer(locMain.aNor, 3, gl.FLOAT, false, 0, 0);
  gl.uniform3fv(locMain.uColor, geom.color);
  gl.uniform1f(locMain.uAlpha, 0.96);
  gl.uniform1f(locMain.uSpec, 0.35);
  gl.uniform1f(locMain.uStrata, 0.0);
  gl.uniform1f(locMain.uEmissive, geom.emissive);
  gl.uniform1f(locMain.uDim, 0.0);
  gl.uniform1f(locMain.uHighlight, 0.0);
  gl.uniform1f(locMain.uUseShadow, 0.0);
  for (const s of samples) {
    const model = m4.basis(toGL(s.p), toGL(s.dir), lenScale, radScale, radScale);
    gl.uniformMatrix4fv(locMain.uModel, false, model);
    gl.drawArrays(gl.TRIANGLES, 0, geom.count);
  }
}

let lastNow = 0;
function render(now) {
  const dt = lastNow ? Math.min((now - lastNow) / 1000, 1 / 30) : 1 / 60;
  lastNow = now;

  const ease = reducedMotion ? 1 : 1 - Math.exp(-dt / 0.14);
  cam.yaw += (cam.tYaw - cam.yaw) * ease;
  cam.pitch += (cam.tPitch - cam.pitch) * ease;
  cam.zoom += (cam.tZoom - cam.zoom) * ease;
  cam.fov += (cam.tFov - cam.fov) * ease;
  for (let i = 0; i < 3; i++) cam.target[i] += (cam.tTarget[i] - cam.target[i]) * ease;
  state.explode += (state.explodeTarget - state.explode) * (reducedMotion ? 1 : 1 - Math.exp(-dt / 0.16));

  if (!reducedMotion) {
    const dirTarget = state.mode === "generating" ? 1 : -1;
    state.flowSpeed += (dirTarget - state.flowSpeed) * (1 - Math.exp(-dt / 0.25));
    state.waterPhase = (state.waterPhase + state.flowSpeed * dt * 0.16 + 10) % 1;
    state.powerPhase = (state.powerPhase + state.flowSpeed * dt * 0.24 + 10) % 1;
    state.spinAngle += state.flowSpeed * dt * 2.2;
    state.surgeClock += dt * 1.6;
  }

  const rect = viewport.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const cw = Math.max(1, Math.round(rect.width * dpr));
  const ch = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  const surgeShift = (state.mode === "generating" ? -2.2 : 2.2) + Math.sin(state.surgeClock) * 2.0;
  surgeWaterMesh.model = m4.translate(0, 0, surgeShift);
  for (const d of drawables) if (d !== surgeWaterMesh) d.model = computeModelMatrix(d);

  // PASS 1: Soft Shadow Depth Map
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  gl.clearColor(1, 1, 1, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.useProgram(shadowProg);
  gl.uniformMatrix4fv(locShadow.uLightVP, false, lightVP);
  gl.enableVertexAttribArray(locShadow.aPos);
  for (const d of drawables) {
    if (!d.castShadow) continue;
    gl.uniformMatrix4fv(locShadow.uModel, false, d.model);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.posBuf);
    gl.vertexAttribPointer(locShadow.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, d.count);
  }

  // PASS 2: Main Lit Scene
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cw, ch);
  gl.clearColor(0.96, 0.965, 0.95, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  const aspect = cw / ch;
  const dist = baseFitDistance(aspect, cam.fov) * cam.zoom;
  // Camera sits on -Y side looking toward +Y so +X (lower reservoir) is SCREEN RIGHT!
  const eye = [
    cam.target[0] + dist * Math.sin(cam.yaw) * Math.cos(cam.pitch),
    cam.target[1] - dist * Math.cos(cam.yaw) * Math.cos(cam.pitch),
    cam.target[2] + dist * Math.sin(cam.pitch),
  ];
  const proj = m4.perspective((cam.fov * Math.PI) / 180, aspect, 10, 3200);
  const view = m4.lookAt(eye, cam.target, [0, 0, 1]);
  const vp = m4.mul(proj, view);

  gl.useProgram(mainProg);
  gl.uniformMatrix4fv(locMain.uVP, false, vp);
  gl.uniformMatrix4fv(locMain.uLightVP, false, lightVP);
  gl.uniform3fv(locMain.uEye, eye);
  gl.uniform3fv(locMain.uLightDir, lightDir);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.uniform1i(locMain.uShadowMap, 0);
  gl.enableVertexAttribArray(locMain.aPos);
  gl.enableVertexAttribArray(locMain.aNor);

  const drawOne = (d) => {
    gl.uniformMatrix4fv(locMain.uModel, false, d.model);
    gl.uniform3fv(locMain.uColor, d.color);
    gl.uniform1f(locMain.uAlpha, d.alpha);
    gl.uniform1f(locMain.uSpec, d.spec);
    gl.uniform1f(locMain.uStrata, d.strata);
    gl.uniform1f(locMain.uEmissive, d.emissive);
    gl.uniform1f(locMain.uUseShadow, d.useShadow ? 1.0 : 0.0);
    const hl = state.selected && d.partId === state.selected ? 1.0 : 0.0;
    const dm = state.selected && d.partId !== 0 && d.partId !== state.selected ? 1.0 : 0.0;
    gl.uniform1f(locMain.uHighlight, hl);
    gl.uniform1f(locMain.uDim, dm);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.posBuf);
    gl.vertexAttribPointer(locMain.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.norBuf);
    gl.vertexAttribPointer(locMain.aNor, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, d.count);
  };

  gl.depthMask(true);
  gl.disable(gl.BLEND);
  for (const d of drawables) if (!d.transparent) drawOne(d);

  // Tangent-aligned hydro flow capsules strictly inside headrace, penstock, draft tube & tailrace
  const waterSamples = [];
  for (let i = 0; i < 12; i++) {
    const u = 0.03 + ((state.waterPhase + i / 12) % 1) * 0.94;
    waterSamples.push(samplePathWithDir(smoothWaterMain, u));
  }
  for (let i = 0; i < 8; i++) {
    const u = 0.04 + ((state.waterPhase + i / 8) % 1) * 0.92;
    waterSamples.push(samplePathWithDir(smoothWaterTail, u));
  }
  drawCapsuleList(waterCapsule, waterSamples, 3.6, 1.55);

  // Tangent-aligned amber electrical pulses strictly along busbar, cable shaft & center HV conductor
  const powerSamples = [];
  for (let i = 0; i < 10; i++) {
    const u = 0.02 + ((state.powerPhase + i / 10) % 1) * 0.96;
    powerSamples.push(samplePathWithDir(smoothPowerPath, u));
  }
  drawCapsuleList(powerCapsule, powerSamples, 2.8, 1.15);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  for (const d of drawables) if (d.transparent) drawOne(d);
  gl.depthMask(true);

  updatePins(vp, rect.width, rect.height);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

window.__phs3d = {
  setPreset: (p) => setPreset(p, true),
  setMode,
  selectPart,
  getPins: () => lastPinCoords,
  getPlantBoundsInScreen() {
    const rect = viewport.getBoundingClientRect();
    const aspect = rect.width / rect.height;
    const dist = baseFitDistance(aspect, cam.fov) * cam.zoom;
    const eye = [
      cam.target[0] + dist * Math.sin(cam.yaw) * Math.cos(cam.pitch),
      cam.target[1] - dist * Math.cos(cam.yaw) * Math.cos(cam.pitch),
      cam.target[2] + dist * Math.sin(cam.pitch),
    ];
    const vp = m4.mul(m4.perspective((cam.fov * Math.PI) / 180, aspect, 10, 3200), m4.lookAt(eye, cam.target, [0, 0, 1]));
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const x of [-200, 200]) for (const y of [-58, 44]) for (const z of [-12, 174]) {
      const p = m4.project(toGL([x, y, z]), vp);
      const sx = (p[0] * 0.5 + 0.5) * rect.width;
      const sy = (0.5 - p[1] * 0.5) * rect.height;
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    }
    return { minX, maxX, minY, maxY, width: rect.width, height: rect.height };
  },
};
</script>
</body>
</html>`;
}
