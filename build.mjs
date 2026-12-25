#!/usr/bin/env node
/**
 * Build script for the Generic Pumped Hydro Storage Plant (Anatomy skill).
 *
 * Generates two self-contained HTML files:
 *   1. pumped-hydro-isometric.html — Anatomy isometric cutaway + exploded unit (6–8) + section view (ΔH)
 *   2. pumped-hydro-3d.html        — Interactive WebGL 3D page with soft shadows, orbit/zoom,
 *                                    exploded unit, section view, clickable 1–15 pins, and
 *                                    bidirectional water & power flow animations.
 *
 * Usage:
 *   node build.mjs [--audit]
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIsometricHtml } from "./iso-page.mjs";
import { buildWebglHtml } from "./webgl-scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const RUN_AUDIT = process.argv.includes("--audit");

const isoHtml = buildIsometricHtml({ runAudit: RUN_AUDIT });
const isoOut = join(HERE, "pumped-hydro-isometric.html");
writeFileSync(isoOut, isoHtml, "utf8");

const webglHtml = buildWebglHtml();
const webglOut = join(HERE, "pumped-hydro-3d.html");
writeFileSync(webglOut, webglHtml, "utf8");

console.log(`Built ${isoOut} (${(isoHtml.length / 1024).toFixed(1)} KB)`);
console.log(`Built ${webglOut} (${(webglHtml.length / 1024).toFixed(1)} KB)`);
