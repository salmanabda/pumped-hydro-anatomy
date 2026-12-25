/**
 * Shared 3D geometric model and part taxonomy for a generic underground
 * pumped hydro storage (PHS) plant.
 *
 * All world coordinates are in schematic model units (u):
 *   x: left (-200, upper reservoir) to right (+200, lower reservoir)
 *   y: rear (-60) to front cutaway face (+46)
 *   z: plinth top (0) to mountain crest / surge tank top (178)
 *
 * No plant-specific ratings, capacities, or efficiencies are invented.
 */

export const PARTS = [
  {
    id: 1,
    key: "upper-reservoir",
    name: "Upper reservoir and dam",
    fn: "Stores gravitational potential energy at high elevation behind an impounding dam.",
    category: "water",
    anchor3d: [-148, 22, 152],
    sectionAnchor: [-150, 152],
    pinOffsetIso: [0, -14],
    pinOffsetSec: [0, -12],
  },
  {
    id: 2,
    key: "upper-intake",
    name: "Upper intake and gate",
    fn: "Screens debris and controls or isolates water flow entering or leaving the upper reservoir.",
    category: "water",
    anchor3d: [-102, 28, 146],
    sectionAnchor: [-102, 142],
    pinOffsetIso: [0, -16],
    pinOffsetSec: [-6, -16],
  },
  {
    id: 3,
    key: "headrace",
    name: "Headrace tunnel",
    fn: "Conveys pressurized water nearly horizontally through rock from the upper intake to the surge shaft.",
    category: "water",
    anchor3d: [-68, 26, 128],
    sectionAnchor: [-70, 128],
    pinOffsetIso: [0, -14],
    pinOffsetSec: [0, -14],
  },
  {
    id: 4,
    key: "surge-tank",
    name: "Surge tank",
    fn: "Absorbs hydraulic pressure transients and supplies or accepts water during rapid load changes.",
    category: "water",
    anchor3d: [-38, 26, 168],
    sectionAnchor: [-38, 168],
    pinOffsetIso: [14, -10],
    pinOffsetSec: [16, -6],
  },
  {
    id: 5,
    key: "penstock",
    name: "Penstock",
    fn: "Delivers high-pressure water down the steep steel-lined incline from the surge tank to the powerhouse.",
    category: "water",
    anchor3d: [-14, 26, 82],
    sectionAnchor: [-14, 82],
    pinOffsetIso: [-18, -6],
    pinOffsetSec: [-18, -4],
  },
  {
    id: 6,
    key: "inlet-valve",
    name: "Main inlet valve",
    fn: "Isolates the reversible pump-turbine from full penstock hydrostatic pressure at standstill or maintenance.",
    category: "machinery",
    anchor3d: [18, 22, 34],
    sectionAnchor: [18, 34],
    pinOffsetIso: [-12, 18],
    pinOffsetSec: [-12, 18],
    inExploded: true,
  },
  {
    id: 7,
    key: "pump-turbine",
    name: "Reversible pump-turbine",
    fn: "Extracts shaft torque from falling water when generating and pumps water uphill when reversed.",
    category: "machinery",
    anchor3d: [46, 24, 34],
    sectionAnchor: [46, 34],
    pinOffsetIso: [16, 16],
    pinOffsetSec: [0, -18],
    inExploded: true,
  },
  {
    id: 8,
    key: "motor-generator",
    name: "Motor-generator",
    fn: "Converts shaft rotation into AC power when generating and drives the runner as a motor when pumping.",
    category: "power",
    anchor3d: [46, 24, 68],
    sectionAnchor: [46, 68],
    pinOffsetIso: [-18, -6],
    pinOffsetSec: [-18, 0],
    inExploded: true,
  },
  {
    id: 9,
    key: "powerhouse-cavern",
    name: "Underground powerhouse cavern",
    fn: "Houses the turbine-generator units, overhead crane, and auxiliaries deep in rock for submergence.",
    category: "civil",
    anchor3d: [28, 28, 92],
    sectionAnchor: [34, 92],
    pinOffsetIso: [-14, -14],
    pinOffsetSec: [-12, -16],
  },
  {
    id: 10,
    key: "draft-tailrace",
    name: "Draft tube and tailrace tunnel",
    fn: "Recovers kinetic energy below the runner and conveys water between the turbine and lower intake.",
    category: "water",
    anchor3d: [92, 26, 24],
    sectionAnchor: [92, 24],
    pinOffsetIso: [0, 16],
    pinOffsetSec: [0, 16],
  },
  {
    id: 11,
    key: "lower-intake",
    name: "Lower intake and gate",
    fn: "Connects the tailrace to the lower reservoir with trash racks and isolation gates for bidirectional flow.",
    category: "water",
    anchor3d: [134, 26, 48],
    sectionAnchor: [134, 46],
    pinOffsetIso: [0, -16],
    pinOffsetSec: [0, -16],
  },
  {
    id: 12,
    key: "lower-reservoir",
    name: "Lower reservoir",
    fn: "Receives discharged water during generation and supplies intake water during pumping cycles.",
    category: "water",
    anchor3d: [174, 16, 48],
    sectionAnchor: [172, 48],
    pinOffsetIso: [0, -14],
    pinOffsetSec: [0, -14],
  },
  {
    id: 13,
    key: "main-transformer",
    name: "Main transformer",
    fn: "Steps generator voltage up to transmission level when generating and steps grid voltage down when pumping.",
    category: "power",
    anchor3d: [80, 20, 52],
    sectionAnchor: [80, 52],
    pinOffsetIso: [16, 0],
    pinOffsetSec: [16, 4],
  },
  {
    id: 14,
    key: "switchyard",
    name: "Switchyard and grid line",
    fn: "Switches, protects, and connects the stepped-up station circuits to the high-voltage transmission grid.",
    category: "power",
    anchor3d: [96, -14, 134],
    sectionAnchor: [96, 132],
    pinOffsetIso: [12, -14],
    pinOffsetSec: [12, -14],
  },
  {
    id: 15,
    key: "access-control",
    name: "Access tunnel and control room",
    fn: "Provides vehicle access to the cavern and houses supervisory controls, protection relays, and telemetry.",
    category: "civil",
    anchor3d: [118, -14, 76],
    sectionAnchor: [114, 76],
    pinOffsetIso: [14, -10],
    pinOffsetSec: [14, -10],
  },
];

/**
 * Explicitly stated schematic assumptions and scale disclosures.
 */
export const ASSUMPTIONS = {
  sizes: [
    "Gross vertical head ΔH = 100 schematic units (upper water surface z = 148 to lower water surface z = 48).",
    "Runner submergence = 14 schematic units below lower reservoir surface (runner centerline at z = 34) to prevent cavitation during pumping.",
    "Schematic conduit bore radii: headrace and tailrace r = 5.5 u, penstock r = 4.6 u, vertical surge shaft r = 8.5 u.",
    "Underground powerhouse cavern: 86 u span × 80 u crown height, sized for two vertical reversible units and a transformer bay.",
  ],
  notToScale: [
    "Horizontal waterway lengths are compressed heavily relative to vertical head (real headrace and tailrace tunnels often span kilometers).",
    "Upper and lower reservoir basins and dam width are truncated into one geological cutaway block.",
    "Reversible pump-turbine, main inlet valve, motor-generator, transformer, and switchyard equipment are enlarged relative to the mountain so internal assemblies read clearly.",
    "Animated water parcel and electrical pulse velocities are visual indicators of flow direction, not scaled physical speeds.",
  ],
};

/**
 * World dimensions and key elevations (in schematic units u).
 */
export const WORLD = {
  xMin: -200,
  xMax: 200,
  yMin: -58,
  yMax: 44,
  plinth: { x: -208, y: -64, w: 416, d: 116, r: 8, z0: -12, h: 12, footH: 6 },

  // Water surfaces
  zUpperWater: 148,
  zUpperDamCrest: 158,
  zUpperBed: 126,
  zLowerWater: 48,
  zLowerDamCrest: 54,
  zLowerBed: 28,

  // Key elevations
  zHeadrace: 128,
  zSurgeTop: 174,
  zSurgeChamberZ0: 154,
  zRunner: 34,
  zGeneratorFloor: 56,
  zGeneratorTop: 78,
  zCavernFloor: 14,
  zCavernSpring: 76,
  zCavernCrown: 94,
  zTailraceLow: 20,
  zTailraceExit: 36,
  zSwitchyard: 102,
  zControlFloor: 70,

  // Key X coordinates
  xUpperDam: -100,
  xSurge: -38,
  xPenstockKnee: 12,
  xValve: 20,
  xUnit: 46,
  xTransformer: 80,
  xCavernLeft: 10,
  xCavernRight: 96,
  xLowerIntake: 134,
  xLowerDam: 194,

  // Key Y coordinates (cutaway plane is near y = +24..+44)
  yCut: 24,
  yUnitFront: 18,
  yUnitRear: -16,
  ySwitchyard: -14,
  yAccessPortal: -20,

  // Conduit radii (outer / inner)
  rHeadrace: 5.5,
  rSurgeShaft: 6.2,
  rSurgeChamber: 9.2,
  rPenstock: 4.6,
  rDraft: 4.8,
  rTailrace: 5.5,
};

/**
 * Exact 3D centerline of the main pressurized waterway (generating direction: 1 -> 12).
 * Water animations strictly follow this polyline with radius < 0.7 * inner radius.
 */
export const WATERWAY_MAIN = [
  [-116, 24, 134], // Upper reservoir approach to intake
  [-102, 24, 128], // Upper intake bellmouth (2)
  [-38, 24, 128],  // Headrace tunnel (3) to surge shaft tee (4)
  [-30, 24, 125],  // Upper penstock elbow
  [8, 24, 38],     // Steep steel-lined penstock (5)
  [14, 22, 34],    // Lower penstock knee
  [22, 20, 34],    // Main inlet valve (6)
  [38, 18, 34],    // Spiral case entrance (7)
];

export const WATERWAY_TAIL = [
  [46, 18, 28],    // Runner discharge into draft tube cone (7 -> 10)
  [46, 18, 19],    // Draft tube elbow
  [54, 20, 17],    // Draft tube diffuser horizontal exit
  [76, 24, 21],    // Tailrace tunnel ascending gently (10)
  [124, 24, 34],   // Tailrace approach to lower gate
  [136, 24, 38],   // Lower intake and gate (11)
  [152, 24, 42],   // Outflow into lower reservoir (12)
];

export const SURGE_LINE = [
  [-38, 24, 128],
  [-38, 24, 152],
  [-38, 24, 166],
];

/**
 * Exact 3D centerline of the electrical power path (generating direction: 8 -> 13 -> 14).
 * Power pulses strictly follow this polyline inside busbars / cable shaft / HV lines.
 */
export const POWER_PATH = [
  [54, 18, 66],    // Motor-generator stator terminals (8)
  [68, 18, 66],    // Isolated-phase busbar duct to transformer gallery
  [74, 16, 56],    // Transformer LV bushing entry (13)
  [80, 14, 56],    // Main step-up transformer core
  [80, 10, 64],    // Transformer HV bushing exit
  [80, -4, 72],    // Cable tunnel elbow
  [80, -10, 104],  // Vertical HV cable shaft up to switchyard
  [88, -14, 112],  // Switchyard circuit breaker & busbar (14)
  [104, -18, 126], // Switchyard gantry to transmission pylon cross-arm
  [146, -26, 128], // Overhead transmission sag span 1
  [192, -34, 134], // Outgoing transmission grid line
];

/**
 * Terrain surface elevation Z(x) along the mountain cutaway profile (y <= yCut).
 */
export function terrainZ(x) {
  if (x <= -194) return 160;
  if (x <= -104) return 156; // Upper reservoir rim
  if (x <= -94) return 158;  // Dam crest
  if (x <= -62) {
    // Slope down from dam to surge tank ridge
    const t = (x - -94) / 32;
    return 154 - 6 * t;
  }
  if (x <= -24) {
    // Surge tank shoulder
    const t = (x - -62) / 38;
    return 148 - 10 * t;
  }
  if (x <= 54) {
    // Mountain slope above penstock & powerhouse
    const t = (x - -24) / 78;
    return 138 - 36 * t;
  }
  if (x <= 116) {
    // Switchyard terrace plateau
    return 102;
  }
  if (x <= 136) {
    // Lower hillside escarpment to lower intake
    const t = (x - 116) / 20;
    return 102 - 48 * t;
  }
  if (x <= 194) {
    // Lower reservoir rim
    return 54;
  }
  return 54;
}

/**
 * Sample a 3D polyline at normalized distance u in [0, 1].
 */
export function samplePolyline(pts, u) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const dz = pts[i + 1][2] - pts[i][2];
    const len = Math.hypot(dx, dy, dz);
    segs.push({ a: pts[i], b: pts[i + 1], len, start: total });
    total += len;
  }
  const dist = Math.max(0, Math.min(1, u)) * total;
  for (const s of segs) {
    if (dist <= s.start + s.len + 1e-6) {
      const t = s.len > 0 ? (dist - s.start) / s.len : 0;
      const p = [
        s.a[0] + (s.b[0] - s.a[0]) * t,
        s.a[1] + (s.b[1] - s.a[1]) * t,
        s.a[2] + (s.b[2] - s.a[2]) * t,
      ];
      const dir = s.len > 0
        ? [(s.b[0] - s.a[0]) / s.len, (s.b[1] - s.a[1]) / s.len, (s.b[2] - s.a[2]) / s.len]
        : [1, 0, 0];
      return { point: p, dir, length: total };
    }
  }
  const last = segs[segs.length - 1];
  return { point: last.b, dir: [1, 0, 0], length: total };
}

/**
 * Subassemblies for the Exploded View of Parts 6, 7, and 8
 * (Main inlet valve, Reversible pump-turbine, Motor-generator).
 */
export const EXPLODED_ASSEMBLIES = [
  {
    id: "exciter",
    partId: 8,
    label: "Exciter & upper bearing cap",
    detail: "Supplies DC field excitation and guides the upper end of the vertical shaft.",
    move: [0, 0, 56],
  },
  {
    id: "stator",
    partId: 8,
    label: "Motor-generator stator housing",
    detail: "Laminated silicon-steel core with three-phase copper armature windings and air-cooling ducts.",
    move: [0, 0, 36],
  },
  {
    id: "rotor",
    partId: 8,
    label: "Salient-pole rotor & thrust bridge",
    detail: "Rotating magnetic field poles coupled to the shaft; carries axial hydraulic thrust.",
    move: [0, 0, 14],
  },
  {
    id: "shaft",
    partId: 7,
    label: "Main vertical shaft & guide bearing",
    detail: "Transmits reversible torque between the motor-generator rotor and Francis runner.",
    move: [0, 0, -4],
  },
  {
    id: "spiral-case",
    partId: 7,
    label: "Spiral casing, stay ring & wicket gates",
    detail: "Distributes pressurized water uniformly around the runner and regulates flow via adjustable guide vanes.",
    move: [0, 0, -24],
  },
  {
    id: "runner",
    partId: 7,
    label: "Reversible Francis runner",
    detail: "Curved radial-mixed-flow impeller blades that act as a turbine downward and a centrifugal pump upward.",
    move: [0, 0, -48],
  },
  {
    id: "draft-cone",
    partId: 10,
    label: "Draft tube cone & liner",
    detail: "Expanding steel diffuser below the runner that recovers velocity head into static pressure.",
    move: [0, 0, -72],
  },
  {
    id: "inlet-valve",
    partId: 6,
    label: "Main inlet spherical valve",
    detail: "Full-bore rotary plug valve with hydraulic servomotor isolating the spiral case from penstock pressure.",
    move: [-54, 0, -24],
  },
];
