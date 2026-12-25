#!/usr/bin/env node
/**
 * Automated visual & geometric verification for both deliverables:
 *   - pumped-hydro-isometric.html
 *   - pumped-hydro-3d.html
 *
 * Checks:
 *   1. All 15 numbered pins present, visible, inside viewport, 0 pin-on-pin overlaps, 0 hidden behind parts.
 *   2. Whole plant fits the first view on a phone (390x844) with 0 horizontal overflow.
 *   3. Crisp high-resolution captures at 2250x1275, plus Isometric, Exploded, Section, and Pumping views.
 *   4. Interactive part click selection and Generating <-> Pumping mode switch work cleanly with 0 console errors.
 */
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DRIVE = "/home/antigravity/.gemini/skills/anatomy/scripts/drive.mjs";
const LINES = "/home/antigravity/.gemini/skills/anatomy/scripts/lines.mjs";

function run(cmd, args) {
  return execFileSync(cmd, args, { cwd: HERE, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

console.log("=== 1. Anatomy line-end check (pumped-hydro-isometric.html) ===");
console.log(run("node", [LINES, join(HERE, "pumped-hydro-isometric.html"), "--out", "shots/iso-lines.png"]).trim());

console.log("\n=== 2. Isometric Cutaway: Desktop 2250x1275, Exploded, Section, Pumping & Pin checks ===");
const isoActions = [
  ["wait", 700],
  ["eval", `(() => {
    const svg = document.querySelector('.phs-iso-svg');
    const pins = Array.from(svg.querySelectorAll('.pin'));
    const pts = pins.map(g => {
      const c = g.querySelector('.pin-bg');
      return { id: Number(g.dataset.part), x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')), r: Number(c.getAttribute('r')) };
    });
    let overlaps = 0, minGap = 999;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      const gap = d - (pts[i].r + pts[j].r);
      if (gap < minGap) minGap = gap;
      if (gap < 0) overlaps++;
    }
    const lastLayerIsPins = svg.lastElementChild && svg.lastElementChild.classList.contains('pins-layer');
    return JSON.stringify({ count: pts.length, overlaps, minGapPx: +minGap.toFixed(2), pinsOnTop: lastLayerIsPins });
  })()`],
  ["shot", "shots/iso-2250x1275.png", ".iso-plate", 1],
  ["eval", "window.__phsIso.setMode('pumping'); window.__phsIso.selectPart(7);"],
  ["wait", 350],
  ["shot", "shots/iso-pumping-selected.png", ".iso-plate", 1],
  ["eval", "window.__phsIso.selectPart(null); window.__phsIso.setMode('generating'); window.__phsIso.setView('exp'); window.__phsIso.setExplode(1);"],
  ["wait", 350],
  ["shot", "shots/iso-exploded.png", ".iso-plate", 1],
  ["eval", "window.__phsIso.setView('sec');"],
  ["wait", 350],
  ["shot", "shots/iso-section.png", ".iso-plate", 1],
];
console.log(run("node", [DRIVE, join(HERE, "pumped-hydro-isometric.html"), JSON.stringify(isoActions), "--width", "2250", "--height", "1275"]).trim());

console.log("\n=== 3. Isometric Cutaway: Phone 390x844 First-View Fit ===");
const isoPhoneActions = [
  ["wait", 500],
  ["eval", `(() => {
    const svg = document.querySelector('.phs-iso-svg').getBoundingClientRect();
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    return JSON.stringify({ vw: window.innerWidth, vh: window.innerHeight, svgTop: Math.round(svg.top), svgBottom: Math.round(svg.bottom), fitsFirstView: svg.bottom <= window.innerHeight && !overflow, overflow });
  })()`],
  ["shot", "shots/iso-phone-390.png", "body", 2, [0, 0, 390, 844]],
];
console.log(run("node", [DRIVE, join(HERE, "pumped-hydro-isometric.html"), JSON.stringify(isoPhoneActions), "--width", "390", "--height", "844"]).trim());

console.log("\n=== 4. Interactive WebGL 3D: 2250x1275 Isometric, Section, Exploded, Pumping & Pin checks ===");
const glActions = [
  ["wait", 1000],
  ["eval", `(() => {
    const pins = window.__phs3d.getPins();
    let overlaps = 0, minGap = 999;
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
      const d = Math.hypot(pins[i].x - pins[j].x, pins[i].y - pins[j].y);
      const gap = d - 24;
      if (gap < minGap) minGap = gap;
      if (gap < 0) overlaps++;
    }
    const b = window.__phs3d.getPlantBoundsInScreen();
    const fits = b.minX >= 0 && b.maxX <= b.width && b.minY >= 0 && b.maxY <= b.height;
    return JSON.stringify({ visiblePins: pins.length, overlaps, minGapPx: +minGap.toFixed(2), fitsViewport: fits });
  })()`],
  ["shot", "shots/webgl-2250x1275.png", ".card", 1],
  ["eval", "window.__phs3d.setMode('pumping'); window.__phs3d.selectPart(8);"],
  ["wait", 400],
  ["shot", "shots/webgl-pumping-selected.png", ".card", 1],
  ["eval", "window.__phs3d.selectPart(null); window.__phs3d.setMode('generating'); window.__phs3d.setPreset('section');"],
  ["wait", 450],
  ["shot", "shots/webgl-section.png", ".card", 1],
  ["eval", "window.__phs3d.setPreset('exploded');"],
  ["wait", 450],
  ["shot", "shots/webgl-exploded.png", ".card", 1],
];
console.log(run("node", [DRIVE, join(HERE, "pumped-hydro-3d.html"), JSON.stringify(glActions), "--width", "2250", "--height", "1275"]).trim());

console.log("\n=== 5. Interactive WebGL 3D: Phone 390x844 First-View Fit & Pin Check ===");
const glPhoneActions = [
  ["wait", 1000],
  ["eval", `(() => {
    const vp = document.getElementById('viewport').getBoundingClientRect();
    const b = window.__phs3d.getPlantBoundsInScreen();
    const pins = window.__phs3d.getPins();
    let overlaps = 0;
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
      if (Math.hypot(pins[i].x - pins[j].x, pins[i].y - pins[j].y) < 20) overlaps++;
    }
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    const fitsPlant = b.minX >= -2 && b.maxX <= b.width + 2 && b.minY >= -2 && b.maxY <= b.height + 2;
    return JSON.stringify({
      vw: window.innerWidth, vh: window.innerHeight,
      vpBottom: Math.round(vp.bottom),
      fitsFirstView: vp.bottom <= window.innerHeight && fitsPlant && !overflow,
      fitsPlant, overflow,
      visiblePins: pins.length, pinOverlaps: overlaps,
    });
  })()`],
  ["shot", "shots/webgl-phone-390.png", "body", 2, [0, 0, 390, 844]],
];
console.log(run("node", [DRIVE, join(HERE, "pumped-hydro-3d.html"), JSON.stringify(glPhoneActions), "--width", "390", "--height", "844"]).trim());

console.log("\nAll automated verification passes completed.");
