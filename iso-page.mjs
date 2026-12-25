/**
 * Assembles the self-contained HTML file for the Anatomy Isometric Cutaway page
 * (including Isometric Cutaway, Exploded Unit View, and Elevation Section View).
 */
import { ISO_CSS } from "./kit/iso-kit.mjs";
import { PARTS, ASSUMPTIONS } from "./model.mjs";
import { buildIsometricCutaway, buildExplodedUnit, buildSectionView } from "./iso-scene.mjs";

export function buildIsometricHtml({ runAudit = false } = {}) {
  const iso = buildIsometricCutaway({ runAudit });
  const exp = buildExplodedUnit();
  const sec = buildSectionView();

  const legendHtml = PARTS.map(
    (p) =>
      `<button type="button" class="part-btn" data-part="${p.id}" aria-pressed="false">` +
      `<span class="part-num">${p.id}</span>` +
      `<span class="part-body"><span class="part-name">${p.name}</span><span class="part-fn">${p.fn}</span></span>` +
      `</button>`
  ).join("\n");

  const sizesHtml = ASSUMPTIONS.sizes.map((s) => `<li>${s}</li>`).join("");
  const scaleHtml = ASSUMPTIONS.notToScale.map((s) => `<li>${s}</li>`).join("");

  const partsJson = JSON.stringify(PARTS.map(({ id, name, fn, category }) => ({ id, name, fn, category })));

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Pumped Hydro Storage Plant — Anatomy Isometric Cutaway</title>
<style>
${ISO_CSS}
:root {
  --bg: #f4f5f2;
  --surface: #fbfcfa;
  --surface-2: #f0f2ee;
  --ink: #1e2326;
  --muted: #5a646b;
  --border: #dce0da;
  --water: #2c7da0;
  --water-light: #89c2d9;
  --water-deep: #1e5f7c;
  --power: #c97a20;
  --power-bright: #ef9d2e;
  --concrete: #e6e7e3;
  --rock: #d7d4cb;
  --steel: #cfd6dc;
  --crane: #d8a24a;
  --control: #dbe6ea;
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
  max-width: 1220px;
  margin: 0 auto;
  padding: 18px 18px 36px;
}
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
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
.seg button.mode-gen[aria-pressed="true"] {
  color: var(--water-deep);
}
.seg button.mode-pump[aria-pressed="true"] {
  color: var(--power);
}

/* Main Plate Card */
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
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid #ecefe9;
  font-size: 11.5px;
  color: var(--muted);
}
.card-head .fig-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.03em;
}
.card-head .readout {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--ink);
  font-weight: 500;
}
.stage-wrap {
  position: relative;
  width: 100%;
  background: radial-gradient(circle at 46% 36%, #ffffff 0%, #f6f7f4 76%, #eff1ec 100%);
}
.view-pane {
  display: none;
  width: 100%;
}
.view-pane.active {
  display: block;
}
.phs-svg {
  display: block;
  width: 100%;
  height: auto;
}
.exp-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 14px;
  background: var(--surface-2);
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--muted);
}
.exp-bar button {
  appearance: none;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink);
  font: 500 12px/1 inherit;
  padding: 6px 12px;
  border-radius: 7px;
  cursor: pointer;
}
.exp-bar input[type="range"] {
  width: 150px;
  accent-color: var(--water-deep);
}

/* Selected Part One-Line Inspector Bar */
.inspector {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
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
.insp-text {
  font-size: 13px;
  line-height: 1.35;
}
.insp-text strong {
  font-weight: 650;
  margin-right: 6px;
}
.insp-text span {
  color: var(--muted);
}

/* Anatomy SVG Material Tones (Light Architectural Theme) */
.iso[data-theme="light"] {
  --anatomy-paper: #fafaf8;
  --anatomy-ink: #242a2e;
  --anatomy-hi: #272e33;
  --anatomy-mid: #6b747a;
  --anatomy-lo: #adb4b9;
  --anatomy-faint: #d5dad6;
  --anatomy-lit: #111518;
  --anatomy-shade-0: #dfe2dc;
  --anatomy-shade-1: #e7eae5;
  --anatomy-shade-2: #eff1ed;
  --anatomy-shade-3: #f6f7f4;
  --anatomy-top: #fbfcfa;
  --anatomy-halo: rgba(34, 42, 48, 0.14);
}
.mat-rock .iso-top { fill: #e6e3da; }
.mat-rock .iso-s0 { fill: #c8c4b8; }
.mat-rock .iso-s1 { fill: #d2cec3; }
.mat-rock .iso-s2 { fill: #dcd9cf; }
.mat-rock .iso-s3 { fill: #e4e1d8; }

.mat-concrete .iso-top { fill: #f1f2ee; }
.mat-concrete .iso-s0 { fill: #d0d3cd; }
.mat-concrete .iso-s1 { fill: #dadcd7; }
.mat-concrete .iso-s2 { fill: #e4e6e1; }
.mat-concrete .iso-s3 { fill: #eceee9; }

.mat-steel .iso-top { fill: #e6ecf0; }
.mat-steel .iso-s0 { fill: #b4c0ca; }
.mat-steel .iso-s1 { fill: #c4ced6; }
.mat-steel .iso-s2 { fill: #d4dce2; }
.mat-steel .iso-s3 { fill: #e0e6eb; }

.mat-water .iso-top { fill: #9fd0e3; fill-opacity: 0.86; }
.mat-water .iso-s0 { fill: #3f87a8; fill-opacity: 0.88; }
.mat-water .iso-s1 { fill: #539bbb; fill-opacity: 0.88; }
.mat-water .iso-s2 { fill: #6cb1ce; fill-opacity: 0.88; }
.mat-water .iso-s3 { fill: #84c1db; fill-opacity: 0.88; }
.mat-water .iso-edge { stroke: #2b6782; }

.mat-power .iso-top { fill: #f2dec3; }
.mat-power .iso-s0 { fill: #c68d4a; }
.mat-power .iso-s1 { fill: #d49f60; }
.mat-power .iso-s2 { fill: #e2b57e; }
.mat-power .iso-s3 { fill: #eccaa0; }

.mat-crane .iso-top { fill: #f1dca3; }
.mat-crane .iso-s0 { fill: #cca247; }
.mat-crane .iso-s1 { fill: #d9b25c; }
.mat-crane .iso-s2 { fill: #e5c476; }
.mat-crane .iso-s3 { fill: #eed492; }

.mat-control .iso-top { fill: #e5eff2; }
.mat-control .iso-s0 { fill: #b7cbd2; }
.mat-control .iso-s1 { fill: #c7d8de; }
.mat-control .iso-s2 { fill: #d6e4e9; }
.mat-control .iso-s3 { fill: #e1ecef; }

.mat-ceramic .iso-top { fill: #f5f2ed; }
.mat-ceramic .iso-s0 { fill: #b9a492; }
.mat-ceramic .iso-s1 { fill: #cab8a8; }
.mat-ceramic .iso-s2 { fill: #dad0c5; }
.mat-ceramic .iso-s3 { fill: #e8e1da; }

.cavern-void { fill: #374047; stroke: #272e33; stroke-width: 0.8; }
.portal-void { fill: #2b3237; stroke: #22282d; stroke-width: 0.7; }
.control-glass { fill: #a6d4e6; fill-opacity: 0.75; stroke: #356378; stroke-width: 0.7; }
.copper-window { fill: #d68536; fill-opacity: 0.85; stroke: #7d4714; stroke-width: 0.7; }
.water-cut-bg { fill: #dde8ed; }
.water-fill-solid { fill: #539bbb; fill-opacity: 0.85; }
.water-ripple { stroke: #ffffff; stroke-opacity: 0.65; stroke-width: 1.1; stroke-dasharray: 8 10; fill: none; }
.grid-wire { fill: none; stroke: #8d6839; stroke-width: 1.15; }
.runner-blade { stroke: #1e5f7c; stroke-linecap: round; }

/* Animated Water & Power Flow Paths (strictly inside conduits & bus lines) */
.water-bore-bg {
  fill: none;
  stroke: #569fbe;
  stroke-opacity: 0.42;
  stroke-width: 5.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.flow-water {
  fill: none;
  stroke: #1b6d91;
  stroke-width: 3.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 8 12;
}
.flow-power {
  fill: none;
  stroke: #d97a16;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 6 12;
}

/* Interactive Part Selection & Focus Dimming */
.stage-wrap[data-has-selection="1"] .it {
  opacity: 0.42;
  transition: opacity 220ms ease;
}
.stage-wrap[data-has-selection="1"] .it[data-on="1"] {
  opacity: 1;
}
.it[data-on="1"] .iso-edge,
.it[data-on="1"] .tb-edge {
  stroke: #111518 !important;
  stroke-width: 1.25px !important;
}

/* Numbered Pins 1–15 (always crisp, above parts, zero overlap) */
.pin {
  cursor: pointer;
  outline: none;
}
.pin-stem {
  stroke: #303940;
  stroke-width: 0.9;
  stroke-opacity: 0.72;
}
.pin-anchor {
  fill: #303940;
  stroke: #ffffff;
  stroke-width: 0.8;
}
.pin-bg {
  fill: #ffffff;
  stroke: #242a2e;
  stroke-width: 1.35;
  filter: drop-shadow(0 1.5px 2.5px rgba(20, 28, 34, 0.16));
  transition: fill 160ms ease, stroke 160ms ease;
}
.pin-num {
  fill: #1e2326;
  font-size: 10.5px;
  font-weight: 700;
  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
  pointer-events: none;
}
.pin:hover .pin-bg,
.pin:focus-visible .pin-bg,
.pin[data-on="1"] .pin-bg {
  fill: #1e2326;
  stroke: #1e2326;
}
.pin:hover .pin-num,
.pin:focus-visible .pin-num,
.pin[data-on="1"] .pin-num {
  fill: #ffffff;
}
.exp-axis {
  stroke: #9aa4ac;
  stroke-width: 0.9;
  stroke-dasharray: 4 5;
}
.exp-label {
  fill: #272e33;
  font-size: 11.5px;
  font-weight: 600;
  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
}

/* Section View Styles */
.sec-grid { stroke: #e6eae5; stroke-width: 0.8; stroke-dasharray: 4 4; }
.sec-rock { fill: #dfdCD3; stroke: #6a6e6a; stroke-width: 1.0; }
.sec-water { fill: #7cbcd6; fill-opacity: 0.82; stroke: #2c7da0; stroke-width: 0.9; }
.sec-water-top { stroke: #1e5f7c; stroke-width: 1.6; }
.sec-concrete { fill: #eef0ec; stroke: #3d454b; stroke-width: 1.0; }
.sec-cavern { fill: #434d55; stroke: #242a2e; stroke-width: 1.1; }
.sec-crane { fill: #e3b95d; stroke: #6d5318; stroke-width: 0.9; }
.sec-conduit-wall { fill: none; stroke: #546068; stroke-width: 13; stroke-linecap: round; stroke-linejoin: round; }
.sec-conduit-water { fill: none; stroke: #8cc4db; stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
.sec-steel { fill: #cfd8df; stroke: #273036; stroke-width: 1.0; }
.sec-power { fill: #e8b77e; stroke: #7d4714; stroke-width: 1.0; }
.sec-control { fill: #cfe2e8; stroke: #2d5566; stroke-width: 1.0; }
.sec-access { fill: none; stroke: #8d979e; stroke-width: 9; stroke-linecap: round; }
.sec-pylon { fill: none; stroke: #3b454d; stroke-width: 1.4; stroke-linejoin: round; }
.dim-proj { stroke: #2c7da0; stroke-width: 0.9; stroke-dasharray: 4 4; stroke-opacity: 0.7; }
.dim-bar { stroke: #1e5f7c; stroke-width: 1.8; }
.dim-sub-bar { stroke: #2c7da0; stroke-width: 1.4; }
.dim-tick { stroke: #1e5f7c; stroke-width: 1.5; }
.dim-pill { fill: #ffffff; stroke: #1e5f7c; stroke-width: 1.2; }
.dim-head-big { fill: #144962; font-size: 11.5px; font-weight: 700; }
.dim-head-sub { fill: #4d6a78; font-size: 9.5px; font-weight: 600; }
.dim-elev { fill: #24576e; font-size: 10.5px; font-weight: 600; }
.dim-sub-lbl { fill: #1e5f7c; font-size: 10px; font-weight: 600; }

/* 15-Part Numbered Legend Grid */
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
  transition: border-color 160ms ease, background 160ms ease, box-shadow 160ms ease;
}
.part-btn:hover {
  border-color: #9ba5ad;
}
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
.part-btn[aria-pressed="true"] .part-num {
  background: var(--ink);
  color: #fff;
}
.part-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.part-name {
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.25;
}
.part-fn {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.32;
}

/* Assumptions & Not-to-Scale Disclosure */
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
  font-size: 12.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
}
.note-card ul {
  margin: 0;
  padding-left: 17px;
  font-size: 12px;
  line-height: 1.48;
  color: var(--ink);
}
.note-card li + li { margin-top: 4px; }

/* Mobile First-View Fit (390px phone) */
@media (max-width: 900px) {
  .legend-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .notes-grid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .page { padding: 10px 10px 24px; }
  .topbar { gap: 6px; margin-bottom: 8px; }
  .title-block h1 { font-size: 15px; }
  .title-block p { font-size: 11px; }
  .seg button { font-size: 11px; padding: 5px 7px; }
  .card-head { padding: 7px 10px; font-size: 10.5px; }
  .inspector { padding: 8px 10px; min-height: 38px; }
  .insp-text { font-size: 11.5px; }
  .legend-grid { grid-template-columns: 1fr; gap: 6px; }
}
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
</style>
</head>
<body class="iso" data-theme="light">
<main class="page">
  <header class="topbar">
    <div class="title-block">
      <h1>Generic Pumped Hydro Storage Plant</h1>
      <p>Anatomy isometric cutaway · exploded reversible unit · elevation head section (schematic, no invented ratings)</p>
    </div>
    <div class="controls">
      <div class="seg" role="group" aria-label="View mode">
        <button type="button" data-view="iso" aria-pressed="true">Isometric Cutaway</button>
        <button type="button" data-view="exp" aria-pressed="false">Exploded Unit (6–8)</button>
        <button type="button" data-view="sec" aria-pressed="false">Section View (ΔH)</button>
      </div>
      <div class="seg" role="group" aria-label="Operating mode">
        <button type="button" class="mode-gen" data-mode="generating" aria-pressed="true">Generating (1 → 12)</button>
        <button type="button" class="mode-pump" data-mode="pumping" aria-pressed="false">Pumping (12 → 1)</button>
      </div>
    </div>
  </header>

  <section class="card iso-plate" aria-label="Interactive pumped hydro storage diagram">
    <div class="card-head">
      <span class="fig-tag" id="fig-tag">FIG 01 · ISOMETRIC CUTAWAY</span>
      <span class="readout" data-readout id="readout">GENERATING · water 1 → 12 · power 8 → 14 · ΔH = 100 u</span>
    </div>

    <div class="stage-wrap" id="stage" data-has-selection="0">
      <div class="view-pane active" data-pane="iso">
        ${iso.svg}
      </div>
      <div class="view-pane" data-pane="exp">
        ${exp.svg}
        <div class="exp-bar">
          <button type="button" id="exp-toggle">Assemble Unit</button>
          <label for="exp-range">Separation</label>
          <input id="exp-range" type="range" min="0" max="100" value="100"/>
          <span id="exp-pct">100%</span>
        </div>
      </div>
      <div class="view-pane" data-pane="sec">
        ${sec.svg}
      </div>
    </div>

    <div class="inspector" aria-live="polite">
      <span class="insp-badge" id="insp-num">—</span>
      <div class="insp-text" id="insp-text">
        <strong>Click any numbered pin (1–15) or part below</strong>
        <span>Switch between Generating and Pumping to reverse water flow, runner rotation, and grid power direction.</span>
      </div>
    </div>
  </section>

  <section aria-label="Numbered parts list">
    <div class="legend-grid" id="legend">
      ${legendHtml}
    </div>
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
const PARTS = ${partsJson};
const byId = new Map(PARTS.map((p) => [p.id, p]));
const stage = document.getElementById("stage");
const readout = document.getElementById("readout");
const figTag = document.getElementById("fig-tag");
const inspNum = document.getElementById("insp-num");
const inspText = document.getElementById("insp-text");
const expToggle = document.getElementById("exp-toggle");
const expRange = document.getElementById("exp-range");
const expPct = document.getElementById("exp-pct");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let state = {
  view: "iso",
  mode: "generating", // "generating" | "pumping"
  selected: null,
  expTarget: 1,
  expValue: 1,
  expVel: 0,
  flowSpeed: 1,       // +1 generating, -1 pumping (eased)
  waterOffset: 0,
  powerOffset: 0,
  runnerAngle: 0,
  surgePhase: 0,
};

const FIG_TITLES = {
  iso: "FIG 01 · ISOMETRIC CUTAWAY",
  exp: "FIG 02 · EXPLODED PUMP-TURBINE & MOTOR-GENERATOR",
  sec: "FIG 03 · LONGITUDINAL SECTION (HEAD ΔH)",
};

function updateReadout() {
  figTag.textContent = FIG_TITLES[state.view];
  const modeStr = state.mode === "generating"
    ? "GENERATING · water 1 → 12 · power 8 → 14"
    : "PUMPING · power 14 → 8 · water 12 → 1";
  const part = state.selected ? byId.get(state.selected) : null;
  readout.textContent = part
    ? modeStr + " · [" + part.id + "] " + part.name
    : modeStr + " · ΔH = 100 u";
}

function selectPart(id) {
  state.selected = state.selected === id ? null : id;
  stage.dataset.hasSelection = state.selected ? "1" : "0";
  document.querySelectorAll(".it, .pin").forEach((el) => {
    const pid = Number(el.dataset.part);
    el.dataset.on = state.selected && pid === state.selected ? "1" : "0";
  });
  document.querySelectorAll(".part-btn").forEach((btn) => {
    const pid = Number(btn.dataset.part);
    btn.setAttribute("aria-pressed", state.selected === pid ? "true" : "false");
  });
  if (state.selected) {
    const p = byId.get(state.selected);
    inspNum.textContent = String(p.id);
    inspText.innerHTML = "<strong>" + p.name + "</strong><span>" + p.fn + "</span>";
  } else {
    inspNum.textContent = "—";
    inspText.innerHTML = "<strong>Click any numbered pin (1–15) or part below</strong><span>Switch between Generating and Pumping to reverse water flow, runner rotation, and grid power direction.</span>";
  }
  updateReadout();
}

function setView(v) {
  state.view = v;
  document.querySelectorAll("[data-view]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.view === v ? "true" : "false");
  });
  document.querySelectorAll("[data-pane]").forEach((p) => {
    p.classList.toggle("active", p.dataset.pane === v);
  });
  updateReadout();
}

function setMode(m) {
  state.mode = m;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.mode === m ? "true" : "false");
  });
  updateReadout();
}

document.querySelectorAll("[data-view]").forEach((btn) =>
  btn.addEventListener("click", () => setView(btn.dataset.view))
);
document.querySelectorAll("[data-mode]").forEach((btn) =>
  btn.addEventListener("click", () => setMode(btn.dataset.mode))
);
document.querySelectorAll(".pin, .part-btn, .exp-tag").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    selectPart(Number(el.dataset.part));
  });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectPart(Number(el.dataset.part));
    }
  });
});

expToggle.addEventListener("click", () => {
  state.expTarget = state.expTarget > 0.5 ? 0 : 1;
  expRange.value = String(Math.round(state.expTarget * 100));
  expPct.textContent = expRange.value + "%";
  expToggle.textContent = state.expTarget > 0.5 ? "Assemble Unit" : "Explode Unit";
});
expRange.addEventListener("input", () => {
  state.expTarget = Number(expRange.value) / 100;
  expPct.textContent = expRange.value + "%";
  expToggle.textContent = state.expTarget > 0.5 ? "Assemble Unit" : "Explode Unit";
});

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === "Escape") selectPart(null);
  else if (e.key === "m" || e.key === "M") setMode(state.mode === "generating" ? "pumping" : "generating");
  else if (e.key === "1") setView("iso");
  else if (e.key === "2") setView("exp");
  else if (e.key === "3") setView("sec");
});

// Animation elements
const waterPaths = [
  document.getElementById("iso-water-main"),
  document.getElementById("iso-water-tail"),
  document.getElementById("sec-water-main"),
  document.getElementById("sec-water-tail"),
].filter(Boolean);
const powerPaths = [
  document.getElementById("iso-power-flow"),
  document.getElementById("sec-power-flow"),
].filter(Boolean);
const ripples = Array.from(document.querySelectorAll(".water-ripple"));
const runnerSpin = document.querySelector(".iso-runner-spin");
const surgeBar = document.querySelector(".surge-water-bar");
const expAsms = Array.from(document.querySelectorAll(".exp-asm"));

function applyExplode(t) {
  for (const el of expAsms) {
    const dx = Number(el.dataset.dx) * t;
    const dy = Number(el.dataset.dy) * t;
    if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) el.removeAttribute("transform");
    else el.setAttribute("transform", "translate(" + dx.toFixed(1) + " " + dy.toFixed(1) + ")");
  }
}
applyExplode(state.expValue);

let lastNow = 0;
function tick(now) {
  const dt = lastNow ? Math.min((now - lastNow) / 1000, 1 / 30) : 1 / 60;
  lastNow = now;

  // Smooth spring for exploded separation
  if (reducedMotion) {
    state.expValue = state.expTarget;
    state.expVel = 0;
  } else {
    const k = 72, d = 15;
    for (let s = 0; s < 4; s++) {
      const h = dt / 4;
      const a = k * (state.expTarget - state.expValue) - d * state.expVel;
      state.expVel += a * h;
      state.expValue += state.expVel * h;
    }
  }
  applyExplode(state.expValue);

  if (!reducedMotion) {
    const targetSpeed = state.mode === "generating" ? 1 : -1;
    state.flowSpeed += (targetSpeed - state.flowSpeed) * (1 - Math.exp(-dt / 0.25));
    state.waterOffset -= state.flowSpeed * dt * 28;
    state.powerOffset -= state.flowSpeed * dt * 38;
    state.runnerAngle = (state.runnerAngle + state.flowSpeed * dt * 110) % 360;
    state.surgePhase += dt * 1.4;

    for (const p of waterPaths) p.style.strokeDashoffset = state.waterOffset.toFixed(1);
    for (const p of powerPaths) p.style.strokeDashoffset = state.powerOffset.toFixed(1);
    for (const r of ripples) r.style.strokeDashoffset = (state.waterOffset * 0.5).toFixed(1);

    if (runnerSpin) {
      const cx = runnerSpin.dataset.cx;
      const cy = runnerSpin.dataset.cy;
      runnerSpin.setAttribute("transform", "rotate(" + state.runnerAngle.toFixed(1) + " " + cx + " " + cy + ")");
    }
    if (surgeBar) {
      // Gentle bounded vertical oscillation inside surge tank clip path
      const shift = (state.mode === "generating" ? 2.5 : -2.5) + Math.sin(state.surgePhase) * 2.2;
      surgeBar.setAttribute("transform", "translate(0 " + shift.toFixed(1) + ")");
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// Expose deterministic inspection API for automated verification
window.__phsIso = {
  setView,
  setMode,
  selectPart,
  setExplode(v) {
    state.expTarget = v;
    state.expValue = v;
    applyExplode(v);
    expRange.value = String(Math.round(v * 100));
    expPct.textContent = expRange.value + "%";
  },
  getState: () => ({ ...state }),
};
</script>
</body>
</html>`;
}
