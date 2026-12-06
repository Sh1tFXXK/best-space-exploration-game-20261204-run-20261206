// shots.js — deterministic screenshot scenes, driven by the URL query
// ?shot=start|play|scan|end&seed=1. Each scene sets up a real game
// state (a live world, a real ship, real log entries) and freezes the
// physics, so a headless screenshot always shows the same frame.
import { CONFIG } from './config.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || CONFIG.seedDefault) || CONFIG.seedDefault;
  return { shot, seed };
}

// Returns true when a shot scene was applied (physics frozen for the shot).
export function applyShot(game, shot) {
  if (!shot) return false;
  const { world, ship, scanner, hud } = game;
  const { addLogEntry, showOverlay, showToast } = game.ui;
  game.shotMode = true;

  if (shot === 'start') {
    // Title view: the Kestrel parked at Beacon Base, the whole inner
    // Reach and its worlds visible behind the title.
    game.camera.x = 0;
    game.camera.y = 950;
    game.phase = 'title';
    showOverlay(hud, 'title', 'DRIFTLIGHT', 'Survey of the Veridian Reach — pilot the skiff Kestrel, scan all five worlds, and bring the data home to Beacon Base.', 'WASD / arrows to thrust · Space or click to scan · R to restart');
    return true;
  }

  if (shot === 'play') {
    // Mid-flight: two worlds surveyed, scan pulse out, ore in the hold.
    game.phase = 'playing';
    world.planets[0].scanned = true;
    world.planets[1].scanned = true;
    ship.data = 2;
    ship.ore = 9;
    ship.fuel = 62;
    ship.x = 2400;
    ship.y = 1300;
    ship.vx = 60;
    ship.vy = -30;
    ship.angle = -0.6;
    ship.thrusting = true;
    scanner.log.push(
      { title: 'VERIDIAN — Verdant World', text: 'Canopy seas and river-light. Pollen drifts like snow over warm oceans.' },
      { title: 'CINDER — Volcanic World', text: 'Lava rivers braid the night side. The crust sings under the skiff.' },
    );
    for (const entry of scanner.log) addLogEntry(hud, entry);
    scanner.pulse = { x: ship.x, y: ship.y, radius: 180 };
    showToast(hud, 'Scan pulse out — sweep it over a world to survey it.');
    game.camera.x = ship.x - 640;
    game.camera.y = ship.y - 400;
    return true;
  }

  if (shot === 'scan') {
    // Discovery close-up: the pulse reaches Glaciem and the entry lands.
    game.phase = 'playing';
    world.planets[0].scanned = true;
    world.planets[1].scanned = true;
    world.planets[2].scanned = true;
    ship.data = 3;
    ship.ore = 12;
    ship.fuel = 48;
    ship.x = 2850;
    ship.y = 1080;
    ship.angle = -1.2;
    scanner.log.push(
      { title: 'VERIDIAN — Verdant World', text: 'Canopy seas and river-light. Pollen drifts like snow over warm oceans.' },
      { title: 'CINDER — Volcanic World', text: 'Lava rivers braid the night side. The crust sings under the skiff.' },
      { title: 'GLACIEM — Ice World', text: 'A frozen ocean, cracked in perfect geometry. Something glints under the ice, deep and slow.' },
    );
    for (const entry of scanner.log) addLogEntry(hud, entry);
    scanner.pulse = { x: ship.x, y: ship.y, radius: 260 };
    showToast(hud, 'DISCOVERY — GLACIEM surveyed! Something glints under the ice…');
    game.camera.x = ship.x - 640;
    game.camera.y = ship.y - 400;
    return true;
  }

  if (shot === 'end') {
    // Survey complete: all five worlds logged, back at Beacon Base.
    game.phase = 'won';
    for (const planet of world.planets) planet.scanned = true;
    ship.data = 5;
    ship.ore = 21;
    ship.fuel = 34;
    ship.x = world.base.x + 90;
    ship.y = world.base.y;
    for (const planet of world.planets) {
      scanner.log.push({ title: `Surveyed: ${planet.name}`, text: planet.blurb });
    }
    for (const entry of scanner.log) addLogEntry(hud, entry);
    game.sols = 3;
    game.camera.x = ship.x - 640;
    game.camera.y = ship.y - 400;
    showOverlay(hud, 'win', 'SURVEY COMPLETE', 'All five worlds of the Veridian Reach surveyed. Data 5/5 · Ore 21 · 3 sols · Score 545. The Kestrel is home, and the Reach finally has a map.', 'Press R to fly again');
    return true;
  }

  return false;
}
