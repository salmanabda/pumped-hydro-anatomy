# Generic Pumped Hydro Storage Plant — Anatomy Cutaway & Interactive WebGL 3D

Self-contained technical illustration and interactive 3D cutaway model of a generic underground pumped hydro storage (PHS) plant built with the **Anatomy** skill (`iso-kit.mjs`, `lathe.mjs`, `tube.mjs`, `audit.mjs`).

## Deliverables

- **[`pumped-hydro-isometric.html`](pumped-hydro-isometric.html)** — Self-contained Anatomy isometric cutaway page (light architectural theme, soft shadows, crisp vector geometry sharp at `2250×1275`), including:
  - **Isometric Cutaway** of the full 15-part plant
  - **Exploded Unit View** of the main inlet valve (6), reversible pump-turbine (7), motor-generator (8), and draft tube cone (10) with spring-driven separation slider
  - **Longitudinal Section View** from upper reservoir to lower reservoir showing gross vertical head ($\Delta H$) and cavern submergence
- **[`pumped-hydro-3d.html`](pumped-hydro-3d.html)** — Self-contained interactive WebGL 3D page (zero external dependencies) with soft PCF shadows, orbit/zoom/pan, camera presets (**Isometric**, **Section ($\Delta H$)**, **Exploded (6–8)**, **Cavern**), and live bidirectional animations
- **[`build.mjs`](build.mjs)** — Reproducible Node.js build script (backed by shared [`model.mjs`](model.mjs), [`iso-scene.mjs`](iso-scene.mjs), [`iso-page.mjs`](iso-page.mjs), [`webgl-scene.mjs`](webgl-scene.mjs), and vendored [`kit/`](kit/))
- **[`verify.mjs`](verify.mjs)** — Automated headless Chrome verification script checking Anatomy line ends, pin non-overlap & non-occlusion, phone (`390×844`) first-view fit, and `2250×1275` rendering

## Numbered Parts (1–15)

| # | Part | Function |
|---|---|---|
| 1 | Upper reservoir and dam | Stores gravitational potential energy at high elevation behind an impounding dam. |
| 2 | Upper intake and gate | Screens debris and controls or isolates water flow entering or leaving the upper reservoir. |
| 3 | Headrace tunnel | Conveys pressurized water nearly horizontally through rock from the upper intake to the surge shaft. |
| 4 | Surge tank | Absorbs hydraulic pressure transients and supplies or accepts water during rapid load changes. |
| 5 | Penstock | Delivers high-pressure water down the steep steel-lined incline from the surge tank to the powerhouse. |
| 6 | Main inlet valve | Isolates the reversible pump-turbine from full penstock hydrostatic pressure at standstill or maintenance. |
| 7 | Reversible pump-turbine | Extracts shaft torque from falling water when generating and pumps water uphill when reversed. |
| 8 | Motor-generator | Converts shaft rotation into AC power when generating and drives the runner as a motor when pumping. |
| 9 | Underground powerhouse cavern | Houses the turbine-generator units, overhead crane, and auxiliaries deep in rock for submergence. |
| 10 | Draft tube and tailrace tunnel | Recovers kinetic energy below the runner and conveys water between the turbine and lower intake. |
| 11 | Lower intake and gate | Connects the tailrace to the lower reservoir with trash racks and isolation gates for bidirectional flow. |
| 12 | Lower reservoir | Receives discharged water during generation and supplies intake water during pumping cycles. |
| 13 | Main transformer | Steps generator voltage up to transmission level when generating and steps grid voltage down when pumping. |
| 14 | Switchyard and grid line | Switches, protects, and connects the stepped-up station circuits to the high-voltage transmission grid. |
| 15 | Access tunnel and control room | Provides vehicle access to the cavern and houses supervisory controls, protection relays, and telemetry. |

## Assumed Schematic Sizes & What Is Not to Scale

No plant-specific capacities, power ratings, or efficiencies are invented.

**Assumed schematic geometry (model units `u`):**
- Gross vertical head $\Delta H = 100\text{ u}$ (upper normal water surface $z = 148\text{ u}$ to lower normal water surface $z = 48\text{ u}$).
- Runner submergence $= 14\text{ u}$ below lower reservoir water surface (runner centerline at $z = 34\text{ u}$).
- Schematic conduit bore radii: headrace and tailrace $r = 5.5\text{ u}$, penstock $r = 4.6\text{ u}$, vertical surge shaft $r = 8.5\text{ u}$.
- Underground powerhouse cavern: $86\text{ u}$ span × $80\text{ u}$ crown height.

**Not to scale:**
- Horizontal waterway lengths are compressed relative to vertical head (real tunnels often span kilometers).
- Reservoir footprints and dam width are truncated into one geological cutaway block.
- Turbine-generator unit, main inlet valve, transformer, and switchyard equipment are enlarged relative to the mountain so internal assemblies read clearly.
- Animated water parcel and electrical pulse velocities indicate flow direction, not scaled physical speeds.

## Build & Verify

```bash
node build.mjs --audit
node verify.mjs
```
