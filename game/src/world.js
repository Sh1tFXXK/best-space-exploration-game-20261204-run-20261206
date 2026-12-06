// world.js — builds the Veridian Reach from a seed: five named worlds,
// Beacon Base, asteroid belts, salvage rocks, flare fronts and the
// parallax starfield. Nothing here is random at run time; the same
// seed always builds the same Reach.
import { CONFIG } from './config.js';
import { createRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = createRng(seed);

  const planets = [
    {
      id: 'veridian', name: 'VERIDIAN', kind: 'verdant', x: 1050, y: 850, radius: 92,
      color: '#3fae6a', dark: '#1d5c36', accent: '#8fe6ae', scanned: false,
      blurb: 'Verdant world — canopy seas',
    },
    {
      id: 'cinder', name: 'CINDER', kind: 'volcanic', x: 1950, y: 560, radius: 68,
      color: '#e05a2b', dark: '#5c1d0c', accent: '#ffb347', scanned: false,
      blurb: 'Volcanic world — lava rivers',
    },
    {
      id: 'glaciem', name: 'GLACIEM', kind: 'ice', x: 3050, y: 880, radius: 80,
      color: '#bfe6f5', dark: '#4a7fa5', accent: '#ffffff', scanned: false,
      blurb: 'Ice world — frozen ocean',
    },
    {
      id: 'aurelia', name: 'AURELIA', kind: 'ringed', x: 3400, y: 2150, radius: 132,
      color: '#e8c97a', dark: '#8a6a2e', accent: '#f7e3a1', scanned: false,
      blurb: 'Ringed gas giant — slingshot',
    },
    {
      id: 'hollow', name: 'HOLLOW', kind: 'station', x: 1450, y: 2500, radius: 58,
      color: '#9aa7b8', dark: '#3c4654', accent: '#ffd166', scanned: false,
      blurb: 'Derelict station — no crew',
    },
  ];

  const base = {
    name: 'BEACON BASE', x: 560, y: 1650, radius: 46,
    color: '#7fd4ff', dark: '#1d4e6b', accent: '#eaf7ff',
  };

  // Two asteroid belts: a rough ring of rocks between the inner worlds
  // and a scattered field out toward Aurelia.
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    const belt = i < 16 ? 0 : 1;
    const angle = rng() * Math.PI * 2;
    const dist = belt === 0 ? range(rng, 480, 720) : range(rng, 300, 900);
    const cx = belt === 0 ? 2250 : 2750;
    const cy = belt === 0 ? 1650 : 1500;
    asteroids.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist * 0.7,
      cx, cy, // belt centre: the drift leash in ship.js pulls strays back here
      radius: range(rng, 10, 26),
      spin: range(rng, -0.6, 0.6),
      angle: rng() * Math.PI * 2,
      vx: range(rng, -8, 8),
      vy: range(rng, -8, 8),
    });
  }

  // Salvage rocks: fly close (or sweep a scan pulse over them) for ore.
  const oreRocks = [];
  for (let i = 0; i < CONFIG.oreRockCount; i++) {
    oreRocks.push({
      x: range(rng, 300, CONFIG.worldWidth - 300),
      y: range(rng, 300, CONFIG.worldHeight - 300),
      radius: range(rng, 7, 12),
      taken: false,
      glint: rng() * Math.PI * 2,
    });
  }

  // Flare fronts: glowing hazard zones that chew hull.
  const flares = [];
  for (let i = 0; i < CONFIG.flareCount; i++) {
    flares.push({
      x: range(rng, 800, CONFIG.worldWidth - 800),
      y: range(rng, 1000, CONFIG.worldHeight - 800),
      radius: range(rng, 130, 190),
      phase: rng() * Math.PI * 2,
    });
  }

  // Parallax starfield, three depths.
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      depth: 0.25 + rng() * 0.6,
      size: range(rng, 0.6, 2.2),
      twinkle: rng() * Math.PI * 2,
    });
  }

  // A few drifting nebula blobs for colour, placed by seed.
  const nebulae = [];
  const nebulaColors = ['#173a5e', '#3d1f4d', '#123f33', '#4d2a1f'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: range(rng, 200, CONFIG.worldWidth - 200),
      y: range(rng, 200, CONFIG.worldHeight - 200),
      radius: range(rng, 220, 420),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  return { seed, planets, base, asteroids, oreRocks, flares, stars, nebulae };
}

export function planetById(world, id) {
  return world.planets.find((p) => p.id === id);
}
