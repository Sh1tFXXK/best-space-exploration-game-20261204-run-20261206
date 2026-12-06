// config.js — every tuning knob for Driftlight, in one place.
// Change a number here and the whole game retunes; no magic numbers
// are scattered through the other modules.
export const CONFIG = {
  worldWidth: 4200,
  worldHeight: 3200,
  seedDefault: 1,

  // The survey skiff "Kestrel".
  shipRadius: 14,
  thrustAccel: 260,
  maxSpeed: 340,
  drag: 0.35, // per second of velocity lost to drift damping
  turnRate: 0, // the skiff thrusts in any direction; no turning needed

  // Resources.
  fuelMax: 100,
  fuelThrustDrain: 3.2, // per second at full thrust
  fuelScanCost: 2,
  hullMax: 100,
  asteroidDamage: 12,
  flareDamage: 6, // per second inside a flare front
  refuelBaseRate: 25, // per second docked at Beacon Base
  refuelPlanetRate: 4, // per second parked near a surveyed world
  orePerRock: 3,

  // Scanning.
  scanRange: 320,
  scanPulseSpeed: 420, // px per second the pulse ring expands
  scanPulseMax: 380,
  scanCooldown: 0.8,

  // Time pressure: one sol is 60 seconds of flight.
  solSeconds: 60,

  // Scoring.
  scorePerDiscovery: 100,
  scorePerOre: 5,
  scorePerSol: 20,

  // Aurelia's gravity well: a slingshot, not a trap.
  aureliaPull: 90000, // strength of the pull (px^3 / s^2 style)
  aureliaPullRange: 520,

  // World dressing.
  asteroidCount: 26,
  oreRockCount: 18,
  starCount: 420,
  flareCount: 3,
};

// Discovery text is the fiction: each world logs one entry when scanned.
export const DISCOVERIES = {
  veridian: {
    title: 'VERIDIAN — Verdant World',
    text: 'Canopy seas and river-light. Pollen drifts like snow over warm oceans. The survey buoy reads: breathable, beautiful, and very much alive.',
  },
  cinder: {
    title: 'CINDER — Volcanic World',
    text: 'Lava rivers braid the night side. The crust sings under the skiff — old eruptions, still warm, still restless.',
  },
  glaciem: {
    title: 'GLACIEM — Ice World',
    text: 'A frozen ocean, cracked in perfect geometry. Something glints under the ice, deep and slow, like a held breath.',
  },
  aurelia: {
    title: 'AURELIA — Ringed Giant',
    text: 'Rings of ice and stone, wide as a horizon. Her gravity caught the skiff and threw it onward — a free ride, if you trust her.',
  },
  hollow: {
    title: 'HOLLOW — Derelict Station',
    text: 'No lights. No crew. The docking ring turns once, slowly, as if waving. Inside: logbooks, cold coffee, and a star chart with one route circled.',
  },
};
