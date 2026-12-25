/**
 * Builds the Anatomy isometric cutaway, exploded pump-turbine/motor-generator,
 * and longitudinal elevation section views using kit/iso-kit.mjs, kit/lathe.mjs,
 * kit/tube.mjs, and kit/audit.mjs.
 */
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { tubePieces, tubeSvg } from "./kit/tube.mjs";
import * as A from "./kit/audit.mjs";
import {
  PARTS,
  WORLD,
  WATERWAY_MAIN,
  WATERWAY_TAIL,
  POWER_PATH,
  EXPLODED_ASSEMBLIES,
  terrainZ,
} from "./model.mjs";

const DEG = Math.PI / 180;
const r1 = (v) => Math.round(v * 10) / 10;

const path3 = (pts, P, closed = false) => k.pathOf(pts.map((p) => k.iso(p, P)), closed);

function signed2(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return a;
}
const orient2 = (pts) => (signed2(pts) < 0 ? [...pts].reverse() : pts);

function runsOf(flags, want) {
  const n = flags.length;
  const out = [];
  const start = flags.findIndex((f, i) => f !== flags[(i + n - 1) % n]);
  if (start < 0) return flags[0] === want ? [Array.from({ length: n + 1 }, (_, i) => i % n)] : [];
  let run = null;
  for (let step = 0; step < n; step++) {
    const idx = (start + step) % n;
    if (flags[idx] === want) {
      if (!run) run = [idx];
      run.push((idx + 1) % n);
    } else if (run) {
      out.push(run);
      run = null;
    }
  }
  if (run) out.push(run);
  return out;
}

function prismAlong(F, poly, s0, s1, P) {
  const V = G.viewOf(P);
  const ring = signed2(poly) > 0 ? poly : [...poly].reverse();
  const n = ring.length;
  const W3 = (s, [x, y]) => [
    F.o[0] + F.a[0] * s + F.u[0] * x + F.v[0] * y,
    F.o[1] + F.a[1] * s + F.u[1] * x + F.v[1] * y,
    F.o[2] + F.a[2] * s + F.u[2] * x + F.v[2] * y,
  ];
  const capNear = G.dot3(F.a, V) > 0;
  const [nearS, farS] = capNear ? [s1, s0] : [s0, s1];
  const near = ring.map((p) => k.iso(W3(nearS, p), P));
  const far = ring.map((p) => k.iso(W3(farS, p), P));
  const normals = ring.map(([x0, y0], i) => {
    const [x1, y1] = ring[(i + 1) % n];
    return G.unit3(G.add3(G.mul3(F.u, y1 - y0), G.mul3(F.v, -(x1 - x0))));
  });
  const facing = normals.map((m) => G.dot3(m, V) > 1e-9);
  const outline = [];
  const crease = [];
  for (const run of runsOf(facing, false)) outline.push(k.pathOf(run.map((i) => near[i])));
  for (const run of runsOf(facing, true)) {
    crease.push(k.pathOf(run.map((i) => near[i])));
    outline.push(k.pathOf(run.map((i) => far[i])));
  }
  for (let i = 0; i < n; i++) {
    if (facing[(i + n - 1) % n] !== facing[i]) outline.push(k.pathOf([near[i], far[i]]));
  }
  const parts = [k.pathOf(orient2(near), true), k.pathOf(orient2(far), true)];
  const buckets = [[], [], [], [], []];
  for (let i = 0; i < n; i++) {
    if (!facing[i]) continue;
    const quad = orient2([near[i], near[(i + 1) % n], far[(i + 1) % n], far[i]]);
    parts.push(k.pathOf(quad, true));
    buckets[G.toneOf(normals[i], P)].push(k.pathOf(quad, true));
  }
  const capNormal = capNear ? F.a : G.mul3(F.a, -1);
  buckets[G.toneOf(capNormal, P)].push(k.pathOf(orient2(near), true));
  return {
    fill: parts.join(""),
    outline: outline.join(""),
    crease: crease.join(""),
    top: buckets[4].join(""),
    shades: buckets.slice(0, 4).map((b) => b.join("")),
  };
}

function resolvePins(rawPins, W, H, minDist = 28, pad = 22) {
  const pins = rawPins.map((p) => ({
    ...p,
    x: p.sx + (p.ox || 0),
    y: p.sy + (p.oy || 0),
  }));
  for (let iter = 0; iter < 60; iter++) {
    let moved = false;
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const dx = pins[j].x - pins[i].x;
        const dy = pins[j].y - pins[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          const ux = dist > 1e-3 ? dx / dist : 1;
          const uy = dist > 1e-3 ? dy / dist : 0;
          const push = (minDist - dist) * 0.52;
          pins[i].x -= ux * push;
          pins[i].y -= uy * push;
          pins[j].x += ux * push;
          pins[j].y += uy * push;
          moved = true;
        }
      }
      pins[i].x = Math.max(pad, Math.min(W - pad, pins[i].x));
      pins[i].y = Math.max(pad, Math.min(H - pad, pins[i].y));
    }
    if (!moved) break;
  }
  return pins;
}

/**
 * ============================================================================
 * VIEW 1: ISOMETRIC CUTAWAY OF THE FULL PUMPED HYDRO STORAGE PLANT
 * ============================================================================
 */
export function buildIsometricCutaway({ runAudit = false } = {}) {
  const W = 1125;
  const H = 638;
  const AZIMUTH = 72;
  const ELEVATION = 23;

  const P = k.fitProjection(
    [
      ...k.boxCorners(WORLD.plinth, WORLD.plinth.z0 - WORLD.plinth.footH, 0),
      [-200, -58, 178],
      [200, -58, 152],
      [-200, 44, 178],
      [200, 44, 138],
      [200, -34, 142],
    ],
    W,
    H,
    { pad: 34, azimuth: AZIMUTH, elevation: ELEVATION }
  );

  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const Ln = (d, style) => k.lineSvg(d, style);
  const Dots = (pts, style) => k.dotsSvg(pts, style);
  const YF = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);

  const R = A.recorder(P);
  const layers = [];
  const addItem = (partId, zOrder, svg) => {
    layers.push({ partId, zOrder, svg });
  };

  // --- 0. MACHINED BENCH PLINTH & SOFT GROUND HALO ---
  const pl = WORLD.plinth;
  let plinthBack = `<path class="iso-halo" d="${k.haloOf(pl, pl.z0 - pl.footH, 12, P)}"/>`;

  const footCorners = [...k.corners(pl, 24)].sort(
    (a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P)
  );
  for (const [fx, fy] of footCorners) {
    plinthBack += S(k.cylinder(fx, fy, 8.5, pl.z0 - pl.footH, 2.2, P, 24), { tone: "lo" });
    plinthBack += S(k.cylinder(fx, fy, 6.2, pl.z0 - pl.footH + 2.2, pl.footH - 2.2, P, 24), { tone: "mid" });
  }
  const plinthSeam = k.sideSeam(pl, pl.z0 + 4, P, 6);
  plinthBack += S(k.slabOf(pl, pl.z0, pl.h, P, 6, 1.4), {
    tone: "mid",
    inner: Ln(plinthSeam, { tone: "faint" }),
  });
  plinthBack += Ln(k.planOutline(k.insetPlan(pl, 4), 0, P, 6), { tone: "faint" });

  const boltPts = k.corners(pl, 9);
  for (const [bx, by] of boltPts) {
    plinthBack += Ln(k.ring(bx, by, 2.2, 0, P, 16), { tone: "lo" });
  }
  plinthBack += Dots(k.pointsAt(boltPts.map(([bx, by]) => [bx, by, 0]), P), { size: 0.6, tone: "mid" });

  const ruler = { x: -175, y: pl.y + pl.d - 11, w: 350, d: 6.5, r: 1 };
  plinthBack += S(k.slabOf(ruler, 0, 0.7, P, 3), { tone: "lo", crease: "none" });
  const ticks = k.topTicks(ruler.x + 5, ruler.x + ruler.w - 5, 10, 5, ruler.y + 0.6, 0.7, [2.0, 4.0], P);
  plinthBack += Ln(ticks.minor, { tone: "lo" }) + Ln(ticks.major, { tone: "mid" });

  const tagPlan = { x: -198, y: pl.y + pl.d - 11, w: 18, d: 6.5, r: 1 };
  plinthBack += S(k.slabOf(tagPlan, 0, 0.8, P, 3), { tone: "lo", crease: "none" });
  plinthBack += Ln(k.lineOnTop([tagPlan.x + 3, tagPlan.y + 2.2], [tagPlan.x + 15, tagPlan.y + 2.2], 0.8, P), { tone: "lo", free: true });
  plinthBack += Ln(k.lineOnTop([tagPlan.x + 3, tagPlan.y + 4.3], [tagPlan.x + 12, tagPlan.y + 4.3], 0.8, P), { tone: "lo", free: true });

  addItem(0, -1000, `<g class="phs-plinth">${plinthBack}</g>`);

  // --- 1. REAR GEOLOGICAL MASSIF (y = -58 to y = 24) ---
  const xSamples = [-200, -194, -104, -100, -94, -62, -38, -24, 10, 54, 116, 136, 194, 200];
  const massifPoly = [
    [-200, 0],
    [200, 0],
    ...xSamples.slice().reverse().map((x) => [x, terrainZ(x)]),
  ];
  let rearMassifSvg = S(prismAlong(YF, massifPoly, -58, -46, P), { tone: "lo", className: "mat-rock" });

  const midProfile = [
    [-200, 0], [200, 0], [200, 54], [194, 54], [194, 28], [136, 28], [136, 54],
    [116, 102], [54, 102], [-24, 138], [-62, 148], [-94, 154], [-104, 154],
    [-104, 126], [-194, 126], [-194, 156], [-200, 156],
  ];
  const midRockPaths = prismAlong(YF, midProfile, -46, 24, P);
  let strataInner = "";
  for (const sz of [36, 68, 100, 122]) {
    const xL = -200;
    let xR = 200;
    if (sz > 54) xR = sz > 102 ? (sz > 138 ? -24 - ((sz - 138) / 10) * 38 : 54 - ((sz - 102) / 36) * 78) : 136 - ((sz - 54) / 48) * 20;
    strataInner += Ln(k.segment([xL, 24, sz], [xR, 24, sz], P), { tone: "faint" });
  }
  rearMassifSvg += S(midRockPaths, { tone: "mid", className: "mat-rock", inner: strataInner });
  addItem(0, -400, `<g class="phs-rock">${rearMassifSvg}</g>`);

  // --- 2. PART 1: UPPER RESERVOIR AND DAM ---
  let part1 = "";
  const upperWaterPlan = { x: -194, y: -46, w: 90, d: 86, r: 0 };
  part1 += S(k.slabOf(upperWaterPlan, WORLD.zUpperBed, WORLD.zUpperWater - WORLD.zUpperBed, P, 1), {
    tone: "mid",
    className: "mat-water",
  });
  const uSurf = [
    [-194, -46, WORLD.zUpperWater], [-104, -46, WORLD.zUpperWater],
    [-104, 40, WORLD.zUpperWater], [-194, 40, WORLD.zUpperWater],
  ];
  part1 += `<clipPath id="clip-upper-res"><path d="${path3(uSurf, P, true)}"/></clipPath>`;
  part1 += `<g clip-path="url(#clip-upper-res)" class="water-anim-upper">`;
  for (let wi = 0; wi < 4; wi++) {
    const wy = -32 + wi * 20;
    part1 += `<path class="water-ripple" d="${k.lineOnTop([-192, wy], [-106, wy], WORLD.zUpperWater + 0.1, P)}" data-free="true"/>`;
  }
  part1 += `</g>`;

  const damPoly = [[-104, 126], [-86, 126], [-93, 158], [-104, 158]];
  part1 += S(prismAlong(YF, damPoly, -46, 40, P), { tone: "hi", className: "mat-concrete" });
  for (const py of [-32, -8, 16]) {
    part1 += S(k.slabOf({ x: -103, y: py, w: 10, d: 5, r: 0.6 }, 158, 5, P, 2), { tone: "hi", className: "mat-concrete" });
  }
  part1 += S(k.slabOf({ x: -103.5, y: -45, w: 2.2, d: 84, r: 0.4 }, 158, 2.6, P, 2), { tone: "mid", className: "mat-concrete" });

  const upperFrontBase = [[-200, 0], [-86, 0], [-86, 126], [-200, 126]];
  part1 += S(prismAlong(YF, upperFrontBase, 24, 40, P), { tone: "lo", className: "mat-rock" });
  addItem(1, -180, `<g class="it" data-part="1">${part1}</g>`);

  // --- 3. PART 9: UNDERGROUND POWERHOUSE CAVERN ---
  let part9 = "";
  const archPts = [];
  const archCx = (WORLD.xCavernLeft + WORLD.xCavernRight) / 2;
  const archRx = (WORLD.xCavernRight - WORLD.xCavernLeft) / 2;
  const archRz = WORLD.zCavernCrown - WORLD.zCavernSpring;
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    archPts.push([archCx + archRx * Math.cos(a), WORLD.zCavernSpring + archRz * Math.sin(a)]);
  }
  const cavernBackWall = [[WORLD.xCavernLeft, WORLD.zCavernFloor], [WORLD.xCavernRight, WORLD.zCavernFloor], ...archPts];
  part9 += `<path class="cavern-void" d="${k.pathOf(cavernBackWall.map(([x, z]) => at([x, -32, z])), true)}"/>`;
  part9 += S(k.slabOf({ x: 10, y: -32, w: 86, d: 56, r: 0 }, 12, 3, P, 1), { tone: "lo", className: "mat-concrete" });
  part9 += S(k.slabOf({ x: 10, y: -32, w: 58, d: 56, r: 0 }, 49, 4, P, 1), { tone: "mid", className: "mat-concrete" });
  part9 += S(k.slabOf({ x: 68, y: -32, w: 28, d: 56, r: 0 }, 44, 4, P, 1), { tone: "mid", className: "mat-concrete" });
  // Closed concrete arch rib frames (each rib closes down to the floor so zero floating line ends!)
  for (const ry of [-26, -10, 6]) {
    const ribLoop = [[WORLD.xCavernLeft, 15], [WORLD.xCavernRight, 15], ...archPts];
    part9 += Ln(k.pathOf(ribLoop.map(([x, z]) => at([x, ry, z])), true), { tone: "lo" });
  }
  // Overhead bridge crane girders & amber crane bridge
  part9 += S(k.slabOf({ x: 12, y: -28, w: 82, d: 4, r: 0.6 }, 78, 3.6, P, 2), { tone: "mid", className: "mat-steel" });
  part9 += S(k.slabOf({ x: 12, y: 16, w: 82, d: 4, r: 0.6 }, 78, 3.6, P, 2), { tone: "mid", className: "mat-steel" });
  part9 += S(k.slabOf({ x: 35, y: -26, w: 8, d: 44, r: 0.8 }, 81.6, 3.4, P, 2), { tone: "hi", className: "mat-crane" });
  part9 += S(k.slabOf({ x: 36.5, y: 8, w: 5, d: 8, r: 0.6 }, 85, 2.8, P, 2), { tone: "hi", className: "mat-steel" });
  part9 += Ln(k.pathOf(cavernBackWall.map(([x, z]) => at([x, 24, z])), true), { tone: "mid" });
  addItem(9, -120, `<g class="it" data-part="9">${part9}</g>`);

  // --- 4. PART 15: ACCESS TUNNEL AND CONTROL ROOM ---
  let part15 = "";
  part15 += S(k.slabOf({ x: 68, y: -22, w: 26, d: 42, r: 0.6 }, 66, 2.5, P, 2), { tone: "mid", className: "mat-concrete" });
  part15 += S(k.slabOf({ x: 70, y: -20, w: 23, d: 38, r: 0.6 }, 68.5, 9.5, P, 2), { tone: "hi", className: "mat-control" });
  const ctrlWin = [[69.8, -10, 71], [69.8, 12, 71], [69.8, 12, 76], [69.8, -10, 76]];
  part15 += `<path class="control-glass" d="${path3(ctrlWin, P, true)}"/>`;
  part15 += S(k.slabOf({ x: 74, y: -4, w: 6, d: 14, r: 0.6 }, 68.5, 3, P, 2), { tone: "mid", className: "mat-steel" });

  const accessRoute = G.fillet([[94, -18, 70], [112, -18, 73], [126, -18, 76]], 6);
  for (const piece of tubePieces(accessRoute, 4.4, P, { maxLength: 24 })) {
    part15 += tubeSvg(piece, { tone: "mid" });
  }
  const portalF = G.frameOf([126, -18, 76], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  part15 += S(G.disc(-2, 2.5, 6.2, portalF, P, { steps: 28 }), { tone: "hi", className: "mat-concrete" });
  part15 += `<path class="portal-void" d="${G.circleOf(portalF, 2.6, 4.0, P, 24)}"/>`;
  part15 += S(k.slabOf({ x: 126, y: -26, w: 12, d: 16, r: 1 }, 69.5, 2.2, P, 2), { tone: "mid", className: "mat-concrete" });
  addItem(15, -40, `<g class="it" data-part="15">${part15}</g>`);

  // --- 5. PART 14: SWITCHYARD AND GRID LINE ---
  let part14 = "";
  part14 += S(k.slabOf({ x: 60, y: -44, w: 56, d: 56, r: 2 }, 101.5, 2.2, P, 4), { tone: "hi", className: "mat-concrete" });
  part14 += Ln(k.planOutline({ x: 62, y: -42, w: 52, d: 52, r: 1.5 }, 103.7, P, 4), { tone: "faint" });

  for (const dy of [-5, 0, 5]) {
    part14 += S(k.cylinder(79, -10 + dy, 1.3, 103.7, 7.5, P, 16), { tone: "hi", className: "mat-ceramic" });
  }
  for (const dy of [-10, -2, 6]) {
    part14 += S(k.slabOf({ x: 86, y: -14 + dy - 1.5, w: 6, d: 3, r: 0.4 }, 103.7, 2.2, P, 2), { tone: "mid", className: "mat-steel" });
    part14 += S(k.cylinder(89, -14 + dy, 1.1, 105.9, 6.2, P, 14), { tone: "hi", className: "mat-ceramic" });
  }
  for (const gy of [-28, -14, 0]) {
    part14 += S(k.slabOf({ x: 94, y: gy - 1, w: 2, d: 2, r: 0.3 }, 103.7, 15, P, 2), { tone: "mid", className: "mat-steel" });
  }
  part14 += S(k.slabOf({ x: 93.8, y: -29, w: 2.4, d: 31, r: 0.4 }, 118.7, 2, P, 2), { tone: "hi", className: "mat-steel" });

  const px = 106, py = -22, pz0 = 103.7, pzTop = 142;
  const baseLegs = [[px - 6, py - 6, pz0], [px + 6, py - 6, pz0], [px + 6, py + 6, pz0], [px - 6, py + 6, pz0]];
  const waist = [[px - 2.6, py - 2.6, pz0 + 24], [px + 2.6, py - 2.6, pz0 + 24], [px + 2.6, py + 2.6, pz0 + 24], [px - 2.6, py + 2.6, pz0 + 24]];
  const peak = [px, py, pzTop];
  for (const leg of baseLegs) {
    part14 += S(k.slabOf({ x: leg[0] - 1.4, y: leg[1] - 1.4, w: 2.8, d: 2.8, r: 0.3 }, pz0, 2, P, 2), { tone: "mid", className: "mat-concrete" });
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    part14 += Ln(k.segment(baseLegs[i], waist[i], P), { tone: "hi" });
    part14 += Ln(k.segment(waist[i], peak, P), { tone: "hi" });
    part14 += Ln(k.segment(waist[i], waist[j], P), { tone: "mid" });
    const m1 = G.lerp3(baseLegs[i], waist[i], 0.5);
    const m2 = G.lerp3(baseLegs[j], waist[j], 0.5);
    part14 += Ln(k.segment(baseLegs[i], m2, P), { tone: "lo" });
    part14 += Ln(k.segment(baseLegs[j], m1, P), { tone: "lo" });
    part14 += Ln(k.segment(m1, waist[j], P), { tone: "lo" });
    part14 += Ln(k.segment(m2, waist[i], P), { tone: "lo" });
  }
  const arm1L = [px, py - 12, pz0 + 26], arm1R = [px, py + 12, pz0 + 26];
  const arm2L = [px, py - 9, pz0 + 34], arm2R = [px, py + 9, pz0 + 34];
  part14 += Ln(k.segment(arm1L, arm1R, P), { tone: "hi" });
  part14 += Ln(k.segment(arm2L, arm2R, P), { tone: "hi" });
  part14 += Ln(k.segment(arm1L, [px, py - 2.4, pz0 + 30], P), { tone: "mid" });
  part14 += Ln(k.segment(arm1R, [px, py + 2.4, pz0 + 30], P), { tone: "mid" });
  part14 += Ln(k.segment(arm2L, peak, P), { tone: "mid" });
  part14 += Ln(k.segment(arm2R, peak, P), { tone: "mid" });

  // Three-phase outgoing catenary overhead grid conductors (power flow animates right along conductor #2!)
  const gridConductors = [
    [arm1L, [148, -38, 126], [192, -40, 134]],
    [arm1R, [148, -16, 126], [192, -22, 134]],
    [arm2R, [148, -22, 134], [192, -28, 141]],
  ];
  for (const [c0, c1, c2] of gridConductors) {
    const p0 = at(c0), p1 = at(c1), p2 = at(c2);
    part14 += `<path class="grid-wire" d="M${r1(p0[0])} ${r1(p0[1])}Q${r1(p1[0])} ${r1(p1[1])} ${r1(p2[0])} ${r1(p2[1])}" data-free="end"/>`;
    part14 += Dots([p0, p2], { size: 1.4, tone: "mid" });
  }
  addItem(14, -20, `<g class="it" data-part="14">${part14}</g>`);

  // --- 6. COMPANION REAR UNIT ---
  const rearF = G.frameOf([WORLD.xUnit, WORLD.yUnitRear, WORLD.zRunner], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const rearUnit = S(
    G.solidOf([[0, 10.5], [10, 10.5], [12, 8.2], [20, 8.2], [22, 11.5], [40, 11.5], [42, 7.5], [45, 7.5]], rearF, P),
    { tone: "lo", className: "mat-steel" }
  );
  addItem(9, -15, `<g class="it-companion" opacity="0.62">${rearUnit}</g>`);

  // --- 7. PART 13: MAIN TRANSFORMER ---
  let part13 = "";
  part13 += S(k.slabOf({ x: 72, y: 2, w: 16, d: 18, r: 1 }, 48, 2.2, P, 3), { tone: "mid", className: "mat-concrete" });
  const txPlan = { x: 73.5, y: 4, w: 13, d: 14, r: 1.2 };
  part13 += S(k.slabOf(txPlan, 50.2, 12.5, P, 4, 0.7), {
    tone: "hi",
    className: "mat-power",
    inner: Ln(k.sideSeam(txPlan, 56.5, P, 4), { tone: "faint" }),
  });
  for (let fi = 0; fi < 4; fi++) {
    part13 += S(k.slabOf({ x: 75 + fi * 2.8, y: 18, w: 1.4, d: 2.2, r: 0.3 }, 51.4, 9.8, P, 2), { tone: "mid", className: "mat-steel" });
  }
  const consF = G.frameOf([75.5, 8, 65.5], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  part13 += S(G.solidOf([[0, 2.2], [9, 2.2]], consF, P), { tone: "hi", className: "mat-steel" });
  for (const bx of [76, 80, 84]) {
    part13 += S(k.cylinder(bx, 13.5, 1.0, 62.7, 5.2, P, 14), { tone: "hi", className: "mat-ceramic" });
  }
  const busRoute = G.fillet([[54, 18, 66], [68, 18, 66], [74, 13.5, 62]], 3);
  for (const piece of tubePieces(busRoute, 2.0, P, { maxLength: 18 })) {
    part13 += tubeSvg(piece, { tone: "hi" });
  }
  const cableRoute = G.fillet([[80, 13.5, 68], [80, -10, 74], [80, -10, 104]], 4);
  for (const piece of tubePieces(cableRoute, 1.9, P, { maxLength: 22 })) {
    part13 += tubeSvg(piece, { tone: "hi" });
  }
  addItem(13, 10, `<g class="it" data-part="13">${part13}</g>`);

  // --- 8. PART 6: MAIN INLET VALVE ---
  let part6 = "";
  const valveF = G.frameOf([22, 20, 34], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  part6 += S(G.disc(-6.2, -4.4, 6.8, valveF, P, { steps: 28 }), { tone: "mid", className: "mat-steel" });
  part6 += S(G.disc(4.4, 6.2, 6.8, valveF, P, { steps: 28 }), { tone: "mid", className: "mat-steel" });
  part6 += S(G.sphereOf([22, 20, 34], 6.4, P, { steps: 40 }), { tone: "hi", className: "mat-steel" });
  part6 += S(k.slabOf({ x: 18, y: 15, w: 8, d: 10, r: 1 }, 15, 13, P, 3), { tone: "lo", className: "mat-concrete" });
  part6 += S(k.cylinder(22, 20, 2.2, 40, 7.5, P, 20), { tone: "hi", className: "mat-steel" });
  addItem(6, 22, `<g class="it" data-part="6">${part6}</g>`);

  // --- 9. PART 7: REVERSIBLE PUMP-TURBINE ---
  let part7 = "";
  const turbF = G.frameOf([WORLD.xUnit, WORLD.yUnitFront, WORLD.zRunner], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const volutePts = G.spiral(turbF, 0, 10.5, 13.5, -Math.PI * 0.75, Math.PI * 1.05, 28);
  for (const piece of tubePieces(volutePts, (t) => 2.6 + 2.4 * t, P, { maxLength: 14 })) {
    part7 += tubeSvg(piece, { tone: "hi" });
  }
  part7 += S(
    G.solidOf(
      [[-5, 8.2], [-3.5, 10.5], [4.5, 10.5], [6, 9.2], [9.5, 9.2], [10.5, 5.4], [15, 5.4]],
      turbF,
      P,
      { smooth: false }
    ),
    {
      tone: "hi",
      className: "mat-steel",
      inner: Ln(G.arcOf(turbF, 4.5, 10.5, P), { tone: "faint" }),
    }
  );
  part7 += S(k.cylinder(WORLD.xUnit, WORLD.yUnitFront, 3.0, 46, 10, P, 24), { tone: "hi", className: "mat-steel" });
  const hubPt = at([WORLD.xUnit, WORLD.yUnitFront, WORLD.zRunner + 1]);
  part7 += `<g class="iso-runner-spin" data-cx="${r1(hubPt[0])}" data-cy="${r1(hubPt[1])}">`;
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const pOut = at([WORLD.xUnit + 6.5 * Math.cos(a), WORLD.yUnitFront + 6.5 * Math.sin(a), WORLD.zRunner + 1]);
    part7 += `<line class="runner-blade" x1="${r1(hubPt[0])}" y1="${r1(hubPt[1])}" x2="${r1(pOut[0])}" y2="${r1(pOut[1])}" stroke-width="1.6"/>`;
  }
  part7 += `</g>`;
  addItem(7, 28, `<g class="it" data-part="7">${part7}</g>`);

  // --- 10. PART 8: MOTOR-GENERATOR ---
  let part8 = "";
  const genF = G.frameOf([WORLD.xUnit, WORLD.yUnitFront, 53], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const genProfile = [
    [0, 13.8], [2.5, 13.8], [3.0, 12.6], [17.5, 12.6],
    [18.2, 13.4], [20.2, 13.4], [20.8, 9.2], [23.5, 9.2], [24.2, 5.2], [27.0, 5.2],
  ];
  const genRibs = G.ribsOf(genF, 2.5, 18.2, 12.6, 20, P, { fade: [0.1, 0.55], seams: true });
  part8 += S(G.solidOf(genProfile, genF, P, { smooth: false }), {
    tone: "hi",
    className: "mat-power",
    inner: Ln(G.arcOf(genF, 2.5, 12.6, P), { tone: "lo" }) + Ln(G.arcOf(genF, 18.2, 12.6, P), { tone: "lo" }) + k.fadedSvg(genRibs, { tone: "lo" }),
  });
  const windPts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (20 + i * 7) * DEG;
    windPts.push(at(G.pointOf(genF, 5.5, 12.8, a)));
  }
  for (let i = 10; i >= 0; i--) {
    const a = (20 + i * 7) * DEG;
    windPts.push(at(G.pointOf(genF, 15.0, 12.8, a)));
  }
  part8 += `<path class="copper-window" d="${k.pathOf(windPts, true)}"/>`;
  part8 += Dots(G.dotsOf(genF, 20.2, 11.4, 12, P, { all: true }), { size: 0.5, tone: "mid" });
  addItem(8, 34, `<g class="it" data-part="8">${part8}</g>`);

  // --- 11. WATERWAY CONDUITS: PARTS 2, 3, 4, 5, 10, 11, 12 ---
  // PART 2: Upper intake and gate (solid trash-rack bars -> zero floating lines!)
  let part2 = "";
  part2 += S(k.slabOf({ x: -107, y: 17, w: 10, d: 14, r: 1.2 }, 124, 34, P, 3, 0.5), { tone: "hi", className: "mat-concrete" });
  part2 += S(k.slabOf({ x: -106, y: 18, w: 8, d: 12, r: 0.8 }, 158, 6.5, P, 2, 0.4), { tone: "mid", className: "mat-steel" });
  // Closed trash-rack grille slot frames on intake face
  for (let ti = 0; ti < 3; ti++) {
    const tz = 127 + ti * 3.8;
    const slot = [[-107, 19.5, tz], [-107, 28.5, tz], [-107, 28.5, tz + 1.6], [-107, 19.5, tz + 1.6]];
    part2 += Ln(path3(slot, P, true), { tone: "mid" });
  }
  addItem(2, 42, `<g class="it" data-part="2">${part2}</g>`);

  // PART 3: Headrace tunnel
  let part3 = "";
  const headracePts = [[-98, 24, 128], [-38, 24, 128]];
  for (const piece of tubePieces(headracePts, WORLD.rHeadrace, P, { maxLength: 24 })) {
    part3 += tubeSvg(piece, { tone: "hi" });
  }
  for (const hx of [-86, -68, -50]) {
    const hf = G.frameOf([hx, 24, 128], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    part3 += S(G.disc(-1.1, 1.1, WORLD.rHeadrace + 1.2, hf, P, { steps: 24 }), { tone: "mid", className: "mat-concrete" });
  }
  addItem(3, 46, `<g class="it" data-part="3">${part3}</g>`);

  // PART 4: Surge tank (clean light cutaway sight-slot with animated water column!)
  let part4 = "";
  const surgeF = G.frameOf([WORLD.xSurge, 24, 124], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  part4 += S(
    G.solidOf(
      [[0, 6.2], [28, 6.2], [30, 9.6], [48, 9.6], [50, 10.4], [52, 10.4], [53, 6.5], [54, 0]],
      surgeF,
      P,
      { smooth: false }
    ),
    {
      tone: "hi",
      className: "mat-concrete",
      inner: Ln(G.arcOf(surgeF, 38, 9.6, P), { tone: "faint" }),
    }
  );
  const surgeWinPts = [
    [WORLD.xSurge - 3.6, 33.4, 134],
    [WORLD.xSurge + 3.6, 33.4, 134],
    [WORLD.xSurge + 3.6, 33.4, 168],
    [WORLD.xSurge - 3.6, 33.4, 168],
  ];
  part4 += `<clipPath id="clip-surge-col"><path d="${path3(surgeWinPts, P, true)}"/></clipPath>`;
  part4 += `<path class="water-cut-bg" d="${path3(surgeWinPts, P, true)}"/>`;
  const surgeWaterPoly = [
    [WORLD.xSurge - 3.6, 33.4, 126],
    [WORLD.xSurge + 3.6, 33.4, 126],
    [WORLD.xSurge + 3.6, 33.4, 152],
    [WORLD.xSurge - 3.6, 33.4, 152],
  ];
  part4 += `<g clip-path="url(#clip-surge-col)"><path class="water-fill-solid surge-water-bar" d="${path3(surgeWaterPoly, P, true)}"/></g>`;
  part4 += Ln(path3(surgeWinPts, P, true), { tone: "mid" });
  addItem(4, 50, `<g class="it" data-part="4">${part4}</g>`);

  // PART 5: Penstock
  let part5 = "";
  const penPts = G.fillet([[-38, 24, 128], [-30, 24, 125], [8, 24, 38], [16, 20, 34]], 7);
  for (const piece of tubePieces(penPts, WORLD.rPenstock, P, { maxLength: 16 })) {
    part5 += tubeSvg(piece, { tone: "hi" });
  }
  const penDir = G.unit3([38, 0, -87]);
  for (const frac of [0.22, 0.45, 0.68, 0.88]) {
    const pt = G.lerp3([-30, 24, 125], [8, 24, 38], frac);
    const pf = G.frameAlong(pt, penDir);
    part5 += S(G.disc(-1.0, 1.0, WORLD.rPenstock + 1.3, pf, P, { steps: 24 }), { tone: "mid", className: "mat-steel" });
  }
  part5 += S(k.slabOf({ x: 3, y: 17, w: 11, d: 13, r: 1.2 }, 26, 13, P, 3), { tone: "mid", className: "mat-concrete" });
  addItem(5, 54, `<g class="it" data-part="5">${part5}</g>`);

  // PART 10: Draft tube and tailrace tunnel
  let part10 = "";
  const tailPts = G.fillet([[46, 18, 29], [46, 18, 18], [56, 20, 17], [78, 24, 21], [128, 24, 36]], 6);
  for (const piece of tubePieces(tailPts, WORLD.rTailrace * 0.9, P, { maxLength: 18 })) {
    part10 += tubeSvg(piece, { tone: "hi" });
  }
  for (const frac of [0.3, 0.6, 0.85]) {
    const pt = G.lerp3([78, 24, 21], [128, 24, 36], frac);
    const tf = G.frameAlong(pt, G.unit3([50, 0, 15]));
    part10 += S(G.disc(-1.0, 1.0, WORLD.rTailrace + 0.9, tf, P, { steps: 24 }), { tone: "mid", className: "mat-concrete" });
  }
  addItem(10, 58, `<g class="it" data-part="10">${part10}</g>`);

  // PART 11: Lower intake and gate (closed grille slots -> zero floating line ends!)
  let part11 = "";
  part11 += S(k.slabOf({ x: 129, y: 17, w: 10, d: 14, r: 1.2 }, 28, 27, P, 3, 0.5), { tone: "hi", className: "mat-concrete" });
  part11 += S(k.slabOf({ x: 130, y: 18, w: 8, d: 12, r: 0.8 }, 55, 5.5, P, 2, 0.4), { tone: "mid", className: "mat-steel" });
  for (let ti = 0; ti < 3; ti++) {
    const tz = 32 + ti * 3.8;
    const slot = [[139, 19.5, tz], [139, 28.5, tz], [139, 28.5, tz + 1.6], [139, 19.5, tz + 1.6]];
    part11 += Ln(path3(slot, P, true), { tone: "mid" });
  }
  addItem(11, 62, `<g class="it" data-part="11">${part11}</g>`);

  // PART 12: Lower reservoir
  let part12 = "";
  const lowerWaterPlan = { x: 139, y: -46, w: 55, d: 86, r: 0 };
  part12 += S(k.slabOf(lowerWaterPlan, WORLD.zLowerBed, WORLD.zLowerWater - WORLD.zLowerBed, P, 1), {
    tone: "mid",
    className: "mat-water",
  });
  const lSurf = [
    [139, -46, WORLD.zLowerWater], [194, -46, WORLD.zLowerWater],
    [194, 40, WORLD.zLowerWater], [139, 40, WORLD.zLowerWater],
  ];
  part12 += `<clipPath id="clip-lower-res"><path d="${path3(lSurf, P, true)}"/></clipPath>`;
  part12 += `<g clip-path="url(#clip-lower-res)" class="water-anim-lower">`;
  for (let wi = 0; wi < 4; wi++) {
    const wy = -32 + wi * 20;
    part12 += `<path class="water-ripple" d="${k.lineOnTop([141, wy], [192, wy], WORLD.zLowerWater + 0.1, P)}" data-free="true"/>`;
  }
  part12 += `</g>`;
  part12 += S(k.slabOf({ x: 194, y: -46, w: 6, d: 86, r: 0.4 }, 28, 26, P, 2), { tone: "hi", className: "mat-concrete" });
  const lowerFrontBase = [[129, 0], [200, 0], [200, 28], [129, 28]];
  part12 += S(prismAlong(YF, lowerFrontBase, 24, 40, P), { tone: "lo", className: "mat-rock" });
  addItem(12, 66, `<g class="it" data-part="12">${part12}</g>`);

  // --- 12. ANIMATED WATER & ELECTRICAL FLOW OVERLAYS (STRICTLY INSIDE CONDUITS & WIRES) ---
  // Notice: water flow starts at x=-98 (inside upper intake) and ends at x=+38 (inside spiral case),
  // and tailrace starts at [46,18,28] (inside draft tube) and ends at [129,24,36] (inside lower intake).
  const mainConduitPts = G.fillet([[-98, 24, 128], [-38, 24, 128], [-30, 24, 125], [8, 24, 38], [16, 20, 34], [38, 18, 34]], 6);
  const tailConduitPts = G.fillet([[46, 18, 28], [46, 18, 18], [56, 20, 17], [78, 24, 21], [128, 24, 36]], 6);
  const mainFlowD = path3(mainConduitPts, P);
  const tailFlowD = path3(tailConduitPts, P);

  // Power flow follows busbar -> transformer -> cable shaft -> switchyard -> EXACT center conductor curve!
  const busCablePts = G.fillet([[54, 18, 66], [68, 18, 66], [74, 13.5, 62], [80, 13.5, 68], [80, -10, 74], [80, -10, 108], [89, -14, 112], [95, -14, 119], arm1R], 3);
  const cMid0 = at(arm1R), cMid1 = at([148, -16, 126]), cMid2 = at([192, -22, 134]);
  const powerFlowD = path3(busCablePts, P) + `Q${r1(cMid1[0])} ${r1(cMid1[1])} ${r1(cMid2[0])} ${r1(cMid2[1])}`;

  let animOverlay = `<g class="flow-layer">`;
  animOverlay += `<path class="water-bore-bg" d="${mainFlowD}" data-free="true"/>`;
  animOverlay += `<path class="water-bore-bg" d="${tailFlowD}" data-free="true"/>`;
  animOverlay += `<path id="iso-water-main" class="flow-water" d="${mainFlowD}" data-free="true"/>`;
  animOverlay += `<path id="iso-water-tail" class="flow-water" d="${tailFlowD}" data-free="true"/>`;
  animOverlay += `<path id="iso-power-flow" class="flow-power" d="${powerFlowD}" data-free="true"/>`;
  animOverlay += `</g>`;
  addItem(0, 80, animOverlay);

  // --- 13. CLICKABLE NUMBERED PINS 1–15 (TOP LAYER, ZERO OCCLUSION, ZERO OVERLAP) ---
  const rawPins = PARTS.map((part) => {
    const [sx, sy] = at(part.anchor3d);
    return { ...part, sx, sy, ox: part.pinOffsetIso[0], oy: part.pinOffsetIso[1] };
  });
  const pins = resolvePins(rawPins, W, H, 28, 22);

  let pinsSvg = `<g class="pins-layer" aria-label="Numbered plant parts">`;
  for (const p of pins) {
    pinsSvg += `<g class="pin" data-part="${p.id}" tabindex="0" role="button" aria-label="${p.id}. ${p.name}: ${p.fn}">`;
    const dx = p.sx - p.x, dy = p.sy - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 11) {
      const ex = p.x + (dx / dist) * 10.5, ey = p.y + (dy / dist) * 10.5;
      pinsSvg += `<line class="pin-stem" x1="${r1(ex)}" y1="${r1(ey)}" x2="${r1(p.sx)}" y2="${r1(p.sy)}"/>`;
      pinsSvg += `<circle class="pin-anchor" cx="${r1(p.sx)}" cy="${r1(p.sy)}" r="2.2"/>`;
    }
    pinsSvg += `<circle class="pin-bg" cx="${r1(p.x)}" cy="${r1(p.y)}" r="10.5"/>`;
    pinsSvg += `<text class="pin-num" x="${r1(p.x)}" y="${r1(p.y + 3.6)}" text-anchor="middle">${p.id}</text>`;
    pinsSvg += `</g>`;
  }
  pinsSvg += `</g>`;
  addItem(0, 999, pinsSvg);

  layers.sort((a, b) => a.zOrder - b.zOrder);
  const body = layers.map((l) => l.svg).join("\n");

  if (runAudit) {
    A.settle(R, P);
    console.log(`iso-cutaway: ${layers.length} layers, ${pins.length} pins settled`);
  }

  return {
    width: W,
    height: H,
    svg: k.figureSvg({
      width: W,
      height: H,
      label: "Isometric cutaway drawing of a generic underground pumped hydro storage plant with 15 numbered parts.",
      body,
      className: "phs-svg phs-iso-svg",
    }),
    pins,
  };
}

/**
 * ============================================================================
 * VIEW 2: EXPLODED VIEW OF PUMP-TURBINE & MOTOR-GENERATOR (PARTS 6, 7, 8 + 10)
 * ============================================================================
 */
export function buildExplodedUnit() {
  const W = 1125;
  const H = 638;
  const AZIMUTH = 44;
  const ELEVATION = 24;

  const P = k.fitProjection(
    [[-125, -55, -112], [95, 55, -112], [-125, -55, 182], [95, 55, 182]],
    W,
    H,
    { pad: 30, azimuth: AZIMUTH, elevation: ELEVATION }
  );

  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const Ln = (d, style) => k.lineSvg(d, style);
  const Dots = (pts, style) => k.dotsSvg(pts, style);
  const UF = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const VF = G.frameOf([-56, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);

  const groups = [];
  const addAsm = (id, partId, move, svg, callout3d, side = "right", tagOffset = [54, 0]) => {
    const [dx, dy] = k.iso(move, P).map((v, i) => v - k.iso([0, 0, 0], P)[i]);
    const [cx, cy] = at(callout3d);
    groups.push({ id, partId, move, screenMove: [r1(dx), r1(dy)], svg, cx: r1(cx), cy: r1(cy), side, tagOffset });
  };

  const axisTop = at([0, 0, 174]);
  const axisBot = at([0, 0, -104]);
  const axisSvg = `<line class="exp-axis" x1="${r1(axisBot[0])}" y1="${r1(axisBot[1])}" x2="${r1(axisTop[0])}" y2="${r1(axisTop[1])}" data-free="true"/>`;

  // 1. Draft tube cone & diffuser liner (Part 10)
  {
    const f = G.frameOf([0, 0, -36], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 26], [4, 26], [5, 22, 1], [18, 17, 1], [25, 16], [28, 19.5], [30, 19.5]];
    let svg = S(G.solidOf(prof, f, P, { smooth: true }), { tone: "mid", className: "mat-steel" });
    svg += Dots(G.dotsOf(f, 30, 17.5, 14, P, { all: true }), { size: 0.6, tone: "mid" });
    addAsm("draft-cone", 10, [0, 0, -64], svg, [24, 0, -22], "right", [56, 0]);
  }

  // 2. Reversible Francis runner (Part 7)
  {
    const f = G.frameOf([0, 0, -8], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 15.5], [2.2, 15.5], [4, 18.2, 1], [11, 19.5, 1], [14, 17.2], [16, 11.5], [18, 11.5]];
    let svg = S(G.solidOf(prof, f, P, { smooth: true }), {
      tone: "hi",
      className: "mat-water",
      inner: k.fadedSvg(G.ribsOf(f, 2.2, 14.0, 18.4, 15, P, { twist: 0.45, fade: [0.1, 0.5], seams: true }), { tone: "hi" }),
    });
    svg += Dots(G.dotsOf(f, 18, 8.8, 8, P, { all: true }), { size: 0.6, tone: "mid" });
    addAsm("runner", 7, [0, 0, -38], svg, [20, 0, 2], "right", [62, 4]);
  }

  // 3. Spiral case (volute), stay ring & wicket gates (Part 7)
  {
    let svg = "";
    const volPts = G.spiral(UF, 4, 24, 34, -Math.PI * 0.72, Math.PI * 1.12, 34);
    for (const piece of tubePieces(volPts, (t) => 5.2 + 6.4 * t, P, { maxLength: 16 })) {
      svg += tubeSvg(piece, { tone: "hi" });
    }
    const stayProf = [[-4, 22], [12, 22], [14, 25], [17, 25], [18, 19], [21, 19]];
    svg += S(G.solidOf(stayProf, UF, P, { smooth: false }), {
      tone: "hi",
      className: "mat-steel",
      inner: Ln(G.arcOf(UF, 14, 25, P), { tone: "faint" }),
    });
    svg += Dots(G.dotsOf(UF, 17, 22.5, 16, P, { all: true }), { size: 0.65, tone: "mid" });
    addAsm("spiral-case", 7, [0, 0, -14], svg, [34, 0, 8], "right", [50, 0]);
  }

  // 4. Main inlet spherical valve (Part 6) — explodes cleanly left with label below-left!
  {
    let svg = "";
    svg += S(G.disc(-18, -14, 15.5, VF, P, { steps: 36 }), { tone: "mid", className: "mat-steel" });
    svg += S(G.disc(14, 18, 15.5, VF, P, { steps: 36 }), { tone: "mid", className: "mat-steel" });
    svg += S(G.sphereOf([-56, 0, 0], 16.5, P, { steps: 48 }), { tone: "hi", className: "mat-steel" });
    svg += Dots(G.dotsOf(VF, 18, 13.0, 10, P, { all: true }), { size: 0.65, tone: "mid" });
    const actF = G.frameOf([-56, 0, 16], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    svg += S(G.solidOf([[0, 4.5], [3, 4.5], [4, 6.2], [18, 6.2], [19.5, 4.2], [22, 4.2]], actF, P), { tone: "hi", className: "mat-steel" });
    addAsm("inlet-valve", 6, [-44, 0, -14], svg, [-72, 0, -2], "left", [-46, 20]);
  }

  // 5. Forged vertical main shaft & guide bearing (Part 7) — label placed cleanly on RIGHT!
  {
    const f = G.frameOf([0, 0, 18], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 10.5], [3.5, 10.5], [4, 6.2], [26, 6.2], [27, 11.2], [31, 11.2]];
    let svg = S(G.solidOf(prof, f, P), { tone: "hi", className: "mat-steel" });
    svg += Dots(G.dotsOf(f, 31, 9.0, 8, P, { all: true }), { size: 0.6, tone: "mid" });
    addAsm("shaft", 7, [0, 0, 10], svg, [10, 0, 34], "right", [76, 0]);
  }

  // 6. Salient-pole rotor & thrust bearing spider (Part 8) — clearly separated below stator!
  {
    const f = G.frameOf([0, 0, 50], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 14], [4, 14], [5, 22.5], [23, 22.5], [24, 15], [27, 15]];
    const poleRibs = G.ribsOf(f, 5.0, 23.0, 22.5, 24, P, { fade: [0.08, 0.5], seams: true });
    let svg = S(G.solidOf(prof, f, P), {
      tone: "hi",
      className: "mat-power",
      inner: k.fadedSvg(poleRibs, { tone: "hi" }),
    });
    svg += Dots(G.dotsOf(f, 24, 19.2, 12, P, { all: true }), { size: 0.6, tone: "mid" });
    addAsm("rotor", 8, [0, 0, 24], svg, [-24, 0, 64], "left", [-52, 0]);
  }

  // 7. Motor-generator stator core & housing (Part 8) — rises higher so rotor is 100% clear!
  {
    const f = G.frameOf([0, 0, 52], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 31], [3.5, 31], [4.2, 28.5], [25.5, 28.5], [26.2, 31.5], [29.5, 31.5]];
    const coolingRibs = G.ribsOf(f, 4.2, 25.5, 28.5, 28, P, { fade: [0.08, 0.52], seams: true });
    let svg = S(G.solidOf(prof, f, P), {
      tone: "hi",
      className: "mat-steel",
      inner: k.fadedSvg(coolingRibs, { tone: "lo" }),
    });
    svg += S(G.ringBand(26, 29.8, 22.2, 26.8, f, P, { steps: 48 }), { tone: "hi", className: "mat-power" });
    svg += Dots(G.dotsOf(f, 29.5, 29.4, 16, P, { all: true }), { size: 0.65, tone: "mid" });
    addAsm("stator", 8, [0, 0, 62], svg, [32, 0, 68], "right", [52, 0]);
  }

  // 8. Upper guide bridge & exciter housing cap (Part 8)
  {
    const f = G.frameOf([0, 0, 82], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const prof = [[0, 24], [3.5, 24], [4.5, 16], [11, 16], [12.5, 11.5], [20, 11.5], [22, 8.5, 1], [24, 0, 1]];
    let svg = S(G.solidOf(prof, f, P, { smooth: true }), {
      tone: "hi",
      className: "mat-steel",
      inner: Ln(G.arcOf(f, 12.5, 11.5, P), { tone: "faint" }),
    });
    svg += Dots(G.dotsOf(f, 3.5, 21.2, 12, P, { all: true }), { size: 0.6, tone: "mid" });
    addAsm("exciter", 8, [0, 0, 84], svg, [22, 0, 94], "right", [54, 0]);
  }

  let body = axisSvg;
  for (const g of groups) {
    const asmMeta = EXPLODED_ASSEMBLIES.find((a) => a.id === g.id);
    body += `<g class="exp-asm it" data-asm="${g.id}" data-part="${g.partId}" data-dx="${g.screenMove[0]}" data-dy="${g.screenMove[1]}">`;
    body += g.svg;
    const bx = g.cx + g.tagOffset[0];
    const by = g.cy + g.tagOffset[1];
    body += `<g class="exp-tag" data-part="${g.partId}">`;
    body += `<line class="pin-stem" x1="${r1(g.cx)}" y1="${r1(g.cy)}" x2="${r1(bx)}" y2="${r1(by)}"/>`;
    body += `<circle class="pin-anchor" cx="${r1(g.cx)}" cy="${r1(g.cy)}" r="2.2"/>`;
    body += `<circle class="pin-bg" cx="${r1(bx)}" cy="${r1(by)}" r="10.5"/>`;
    body += `<text class="pin-num" x="${r1(bx)}" y="${r1(by + 3.6)}" text-anchor="middle">${g.partId}</text>`;
    const lx = g.side === "left" ? bx - 16 : bx + 16;
    const anchor = g.side === "left" ? "end" : "start";
    body += `<text class="exp-label" x="${r1(lx)}" y="${r1(by + 3.5)}" text-anchor="${anchor}">${asmMeta ? asmMeta.label : g.id}</text>`;
    body += `</g></g>`;
  }

  return {
    width: W,
    height: H,
    svg: k.figureSvg({
      width: W,
      height: H,
      label: "Exploded isometric anatomy of the main inlet valve (6), reversible pump-turbine (7), and motor-generator (8).",
      body,
      className: "phs-svg phs-exp-svg",
    }),
  };
}

/**
 * ============================================================================
 * VIEW 3: LONGITUDINAL ELEVATION SECTION VIEW SHOWING HEAD ΔH
 * ============================================================================
 */
export function buildSectionView() {
  const W = 1125;
  const H = 638;

  const padL = 88;
  const padR = 54;
  const padT = 46;
  const padB = 56;
  const sx = (x) => padL + ((x - -205) / 410) * (W - padL - padR);
  const sz = (z) => H - padB - ((z - -5) / 190) * (H - padT - padB);
  const poly = (arr, closed = true) =>
    arr.map(([x, z], i) => `${i ? "L" : "M"}${r1(sx(x))} ${r1(sz(z))}`).join("") + (closed ? "Z" : "");

  let body = "";

  for (const dz of [0, 34, 48, 102, 148]) {
    body += `<line class="sec-grid" x1="${r1(sx(-205))}" y1="${r1(sz(dz))}" x2="${r1(sx(205))}" y2="${r1(sz(dz))}" data-free="true"/>`;
  }

  const rockPts = [
    [-200, 0], [200, 0], [200, 54], [194, 54], [194, 28], [136, 28], [136, 54],
    [116, 102], [54, 102], [-24, 138], [-62, 148], [-94, 154], [-104, 154],
    [-104, 126], [-194, 126], [-194, 156], [-200, 156],
  ];
  body += `<path class="sec-rock" d="${poly(rockPts)}"/>`;

  // Upper Reservoir (1) & Dam
  body += `<g class="it" data-part="1">`;
  body += `<path class="sec-water" d="${poly([[-194, 126], [-104, 126], [-104, 148], [-194, 148]])}"/>`;
  body += `<line class="sec-water-top" x1="${r1(sx(-194))}" y1="${r1(sz(148))}" x2="${r1(sx(-104))}" y2="${r1(sz(148))}"/>`;
  body += `<path class="sec-concrete" d="${poly([[-104, 126], [-86, 126], [-93, 158], [-104, 158]])}"/>`;
  body += `</g>`;

  // Lower Reservoir (12) & Weir
  body += `<g class="it" data-part="12">`;
  body += `<path class="sec-water" d="${poly([[136, 28], [194, 28], [194, 48], [136, 48]])}"/>`;
  body += `<line class="sec-water-top" x1="${r1(sx(136))}" y1="${r1(sz(48))}" x2="${r1(sx(194))}" y2="${r1(sz(48))}"/>`;
  body += `<path class="sec-concrete" d="${poly([[194, 28], [200, 28], [200, 54], [194, 54]])}"/>`;
  body += `</g>`;

  // Underground Powerhouse Cavern (9)
  const archPts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    archPts.push([53 + 43 * Math.cos(a), 76 + 18 * Math.sin(a)]);
  }
  body += `<g class="it" data-part="9">`;
  body += `<path class="sec-cavern" d="${poly([[10, 14], [96, 14], ...archPts])}"/>`;
  body += `<rect class="sec-concrete" x="${r1(sx(10))}" y="${r1(sz(53))}" width="${r1(sx(68) - sx(10))}" height="${r1(sz(49) - sz(53))}"/>`;
  body += `<rect class="sec-concrete" x="${r1(sx(68))}" y="${r1(sz(48))}" width="${r1(sx(96) - sx(68))}" height="${r1(sz(44) - sz(48))}"/>`;
  body += `<rect class="sec-crane" x="${r1(sx(14))}" y="${r1(sz(84))}" width="${r1(sx(92) - sx(14))}" height="${r1(sz(80) - sz(84))}"/>`;
  body += `</g>`;

  // Surge tank (4)
  body += `<g class="it" data-part="4">`;
  body += `<rect class="sec-concrete" x="${r1(sx(-44))}" y="${r1(sz(154))}" width="${r1(sx(-32) - sx(-44))}" height="${r1(sz(126) - sz(154))}"/>`;
  body += `<rect class="sec-concrete" x="${r1(sx(-48))}" y="${r1(sz(174))}" width="${r1(sx(-28) - sx(-48))}" height="${r1(sz(154) - sz(174))}"/>`;
  body += `<rect class="sec-water" x="${r1(sx(-42))}" y="${r1(sz(150))}" width="${r1(sx(-34) - sx(-42))}" height="${r1(sz(126) - sz(150))}"/>`;
  body += `</g>`;

  // Conduits strictly between intake gates and turbine!
  const mainSec = [[-98, 128], [-38, 128], [-30, 125], [8, 38], [16, 34], [38, 34]];
  const tailSec = [[46, 28], [46, 19], [54, 17], [76, 21], [129, 36]];
  const mainSecD = poly(mainSec, false);
  const tailSecD = poly(tailSec, false);

  body += `<g class="it" data-part="3"><path class="sec-conduit-wall" d="${poly([[-98, 128], [-38, 128]], false)}"/><path class="sec-conduit-water" d="${poly([[-98, 128], [-38, 128]], false)}"/></g>`;
  body += `<g class="it" data-part="5"><path class="sec-conduit-wall" d="${poly([[-38, 128], [-30, 125], [8, 38], [16, 34]], false)}"/><path class="sec-conduit-water" d="${poly([[-38, 128], [-30, 125], [8, 38], [16, 34]], false)}"/></g>`;
  body += `<g class="it" data-part="10"><path class="sec-conduit-wall" d="${tailSecD}"/><path class="sec-conduit-water" d="${tailSecD}"/></g>`;

  // Upper & lower intake towers (2, 11)
  body += `<g class="it" data-part="2"><rect class="sec-concrete" x="${r1(sx(-107))}" y="${r1(sz(160))}" width="${r1(sx(-97) - sx(-107))}" height="${r1(sz(124) - sz(160))}"/></g>`;
  body += `<g class="it" data-part="11"><rect class="sec-concrete" x="${r1(sx(129))}" y="${r1(sz(58))}" width="${r1(sx(139) - sx(129))}" height="${r1(sz(28) - sz(58))}"/></g>`;

  // Machinery inside cavern
  body += `<g class="it" data-part="6"><circle class="sec-steel" cx="${r1(sx(22))}" cy="${r1(sz(34))}" r="12"/><rect class="sec-steel" x="${r1(sx(20))}" y="${r1(sz(46))}" width="${r1(sx(24) - sx(20))}" height="${r1(sz(38) - sz(46))}"/></g>`;
  body += `<g class="it" data-part="7"><rect class="sec-steel" x="${r1(sx(35))}" y="${r1(sz(42))}" width="${r1(sx(57) - sx(35))}" height="${r1(sz(26) - sz(42))}" rx="4"/><rect class="sec-steel" x="${r1(sx(43))}" y="${r1(sz(56))}" width="${r1(sx(49) - sx(43))}" height="${r1(sz(42) - sz(56))}"/></g>`;
  body += `<g class="it" data-part="8"><rect class="sec-power" x="${r1(sx(34))}" y="${r1(sz(76))}" width="${r1(sx(58) - sx(34))}" height="${r1(sz(54) - sz(76))}" rx="3"/><rect class="sec-steel" x="${r1(sx(40))}" y="${r1(sz(81))}" width="${r1(sx(52) - sx(40))}" height="${r1(sz(76) - sz(81))}" rx="2"/></g>`;
  body += `<g class="it" data-part="13"><rect class="sec-power" x="${r1(sx(73))}" y="${r1(sz(63))}" width="${r1(sx(87) - sx(73))}" height="${r1(sz(48) - sz(63))}" rx="2"/></g>`;
  body += `<g class="it" data-part="15"><rect class="sec-control" x="${r1(sx(70))}" y="${r1(sz(77))}" width="${r1(sx(93) - sx(70))}" height="${r1(sz(68) - sz(77))}" rx="1.5"/><path class="sec-access" d="${poly([[93, 72], [126, 76]], false)}"/></g>`;

  // Switchyard & transmission pylon (14)
  body += `<g class="it" data-part="14">`;
  body += `<rect class="sec-concrete" x="${r1(sx(64))}" y="${r1(sz(104))}" width="${r1(sx(114) - sx(64))}" height="${r1(sz(101) - sz(104))}"/>`;
  body += `<path class="sec-pylon" d="${poly([[98, 104], [105, 142], [112, 104]], false)}"/>`;
  body += `<line class="sec-pylon" x1="${r1(sx(96))}" y1="${r1(sz(128))}" x2="${r1(sx(114))}" y2="${r1(sz(128))}"/>`;
  body += `<line class="sec-pylon" x1="${r1(sx(98))}" y1="${r1(sz(135))}" x2="${r1(sx(112))}" y2="${r1(sz(135))}"/>`;
  body += `</g>`;

  // Animated flow overlays strictly inside conduits & power path
  const powSecD = poly(POWER_PATH.map(([x, , z]) => [x, z]), false);
  body += `<g class="flow-layer">`;
  body += `<path id="sec-water-main" class="flow-water" d="${mainSecD}" data-free="true"/>`;
  body += `<path id="sec-water-tail" class="flow-water" d="${tailSecD}" data-free="true"/>`;
  body += `<path id="sec-power-flow" class="flow-power" d="${powSecD}" data-free="true"/>`;
  body += `</g>`;

  // --- GROSS HEAD ΔH & SUBMERGENCE DIMENSIONS (clean, zero overlap with pins!) ---
  const yTop = sz(148);
  const yBot = sz(48);
  const yRun = sz(34);
  body += `<g class="sec-dims">`;
  body += `<line class="dim-proj" x1="${r1(sx(-204))}" y1="${r1(yTop)}" x2="${r1(sx(-194))}" y2="${r1(yTop)}" data-free="true"/>`;
  body += `<line class="dim-proj" x1="${r1(sx(-204))}" y1="${r1(yBot)}" x2="${r1(sx(136))}" y2="${r1(yBot)}" data-free="true"/>`;
  const xBar = r1(sx(-200) - 28);
  body += `<line class="dim-bar" x1="${xBar}" y1="${r1(yTop)}" x2="${xBar}" y2="${r1(yBot)}"/>`;
  body += `<line class="dim-tick" x1="${xBar - 6}" y1="${r1(yTop)}" x2="${xBar + 6}" y2="${r1(yTop)}"/>`;
  body += `<line class="dim-tick" x1="${xBar - 6}" y1="${r1(yBot)}" x2="${xBar + 6}" y2="${r1(yBot)}"/>`;
  body += `<rect class="dim-pill" x="${xBar - 39}" y="${r1((yTop + yBot) / 2 - 22)}" width="78" height="44" rx="6"/>`;
  body += `<text class="dim-head-big" x="${xBar}" y="${r1((yTop + yBot) / 2 - 2)}" text-anchor="middle">ΔH = 100 u</text>`;
  body += `<text class="dim-head-sub" x="${xBar}" y="${r1((yTop + yBot) / 2 + 13)}" text-anchor="middle">Gross Head</text>`;

  // Clean elevation labels placed above the waterlines, clear of pins 1 & 12 (which sit inside the basins!)
  body += `<text class="dim-elev" x="${r1(sx(-192))}" y="${r1(yTop - 10)}">Upper water surface (z = 148 u)</text>`;
  body += `<text class="dim-elev" x="${r1(sx(142))}" y="${r1(yBot - 10)}">Lower water (z = 48 u)</text>`;

  // High-contrast Submergence pill inside cavern right of runner
  const xSubBar = r1(sx(60));
  body += `<line class="dim-sub-bar" x1="${xSubBar}" y1="${r1(yBot)}" x2="${xSubBar}" y2="${r1(yRun)}"/>`;
  body += `<line class="dim-tick" x1="${xSubBar - 4}" y1="${r1(yRun)}" x2="${xSubBar + 4}" y2="${r1(yRun)}"/>`;
  body += `<rect class="dim-pill" x="${xSubBar + 6}" y="${r1((yBot + yRun) / 2 - 10)}" width="112" height="20" rx="4"/>`;
  body += `<text class="dim-sub-lbl" x="${xSubBar + 62}" y="${r1((yBot + yRun) / 2 + 3.5)}" text-anchor="middle">Submergence (14 u)</text>`;
  body += `</g>`;

  // Numbered clickable pins 1–15 on Section View (pins 1 & 12 sit cleanly inside their water basins!)
  const rawSecPins = PARTS.map((p) => {
    let ax = p.sectionAnchor[0], az = p.sectionAnchor[1];
    let ox = p.pinOffsetSec[0], oy = p.pinOffsetSec[1];
    if (p.id === 1) { ax = -150; az = 137; ox = 0; oy = 0; }
    if (p.id === 12) { ax = 166; az = 38; ox = 0; oy = 0; }
    return { ...p, sx: sx(ax), sy: sz(az), ox, oy };
  });
  const secPins = resolvePins(rawSecPins, W, H, 26, 22);
  body += `<g class="pins-layer">`;
  for (const p of secPins) {
    body += `<g class="pin" data-part="${p.id}" tabindex="0" role="button" aria-label="${p.id}. ${p.name}: ${p.fn}">`;
    const dx = p.sx - p.x, dy = p.sy - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 11) {
      const ex = p.x + (dx / dist) * 10, ey = p.y + (dy / dist) * 10;
      body += `<line class="pin-stem" x1="${r1(ex)}" y1="${r1(ey)}" x2="${r1(p.sx)}" y2="${r1(p.sy)}"/>`;
      body += `<circle class="pin-anchor" cx="${r1(p.sx)}" cy="${r1(p.sy)}" r="2"/>`;
    }
    body += `<circle class="pin-bg" cx="${r1(p.x)}" cy="${r1(p.y)}" r="10"/>`;
    body += `<text class="pin-num" x="${r1(p.x)}" y="${r1(p.y + 3.5)}" text-anchor="middle">${p.id}</text>`;
    body += `</g>`;
  }
  body += `</g>`;

  return {
    width: W,
    height: H,
    svg: k.figureSvg({
      width: W,
      height: H,
      label: "Longitudinal section view of the pumped hydro plant showing gross vertical head ΔH from upper reservoir to lower reservoir.",
      body,
      className: "phs-svg phs-sec-svg",
    }),
    pins: secPins,
  };
}
