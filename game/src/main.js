// main.js — boot and game loop for Driftlight. Owns the game state,
// the camera, the sol clock, and the win / lose rules; the other
// modules own the pieces (world, ship, scan, render, ui, audio).
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { createShip, createInput, bindInput, updateShip } from './ship.js';
import { createScanner, fireScan, updateScanner, allScanned, score } from './scan.js';
import { drawGame, createParticles, spawnThrustParticles, spawnBurst } from './render.js';
import * as ui from './ui.js';
import { createAudio, ensureAudio, playScanPing, playDiscovery, playBump, playOre, playWin, playLose, setThrustHum } from './audio.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.width = 1280;
  canvas.height = 800;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const { shot, seed } = readShotParams();
const world = buildWorld(seed);
const ship = createShip(world);
const input = createInput();
const scanner = createScanner();
const hud = ui.createHud();
const audio = createAudio();

const game = {
  world, ship, scanner, hud, ui,
  particles: createParticles(),
  camera: { x: 0, y: 0 },
  phase: 'title', // title | playing | won | lost
  sols: 1,
  elapsed: 0,
  lastDt: 0,
  shotMode: false,
  time: 0,
};

bindInput(input, canvas, () => ensureAudio(audio));

function resetGame() {
  const fresh = buildWorld(seed);
  game.world.planets = fresh.planets;
  game.world.asteroids = fresh.asteroids;
  game.world.oreRocks = fresh.oreRocks;
  game.world.flares = fresh.flares;
  const s = createShip(game.world);
  Object.assign(ship, s);
  scanner.pulse = null;
  scanner.cooldown = 0;
  scanner.log.length = 0;
  game.particles.length = 0;
  game.phase = 'playing';
  game.sols = 1;
  game.elapsed = 0;
  hud.logList.innerHTML = '';
  ui.hideOverlay(hud);
  ui.showToast(hud, 'Survey the five worlds, then return to Beacon Base.');
}

function startPlaying() {
  if (game.phase === 'title') {
    game.phase = 'playing';
    ui.hideOverlay(hud);
    ui.showToast(hud, 'Survey the five worlds, then return to Beacon Base.');
  }
}

function updateCamera() {
  const targetX = ship.x - canvas.width / 2;
  const targetY = ship.y - canvas.height / 2;
  // Smooth follow; in shot mode the camera is placed by the scene.
  if (game.shotMode) return;
  game.camera.x += (targetX - game.camera.x) * 0.08;
  game.camera.y += (targetY - game.camera.y) * 0.08;
  game.camera.x = Math.max(-80, Math.min(CONFIG.worldWidth - canvas.width + 80, game.camera.x));
  game.camera.y = Math.max(-80, Math.min(CONFIG.worldHeight - canvas.height + 80, game.camera.y));
}

function endGame(won) {
  game.phase = won ? 'won' : 'lost';
  setThrustHum(audio, false);
  if (won) {
    playWin(audio);
    ui.showOverlay(hud, 'win', 'SURVEY COMPLETE',
      `All five worlds of the Veridian Reach surveyed and the data is home. Data ${ship.data}/5 · Ore ${ship.ore} · ${game.sols} sols · Score ${score(ship, game.sols)}. The Kestrel is home, and the Reach finally has a map.`,
      'Press R to fly again');
  } else {
    playLose(audio);
    const reason = ship.fuel <= 0 ? 'The tanks ran dry out in the dark.' : 'The hull gave out under the beating.';
    ui.showOverlay(hud, 'lose', 'KESTREL LOST',
      `${reason} Data ${ship.data}/5 · Ore ${ship.ore} · Score ${score(ship, game.sols)}. The Reach keeps its secrets — for now.`,
      'Press R to fly again');
  }
}

function step(dt) {
  game.time += dt;
  game.lastDt = dt;

  if (game.phase === 'title') {
    // Drift the title camera slowly across the Reach behind the overlay.
    if (!game.shotMode) {
      game.camera.x = 400 + Math.sin(game.time * 0.05) * 300;
      game.camera.y = 1000;
    }
    return;
  }
  if (game.phase === 'won' || game.phase === 'lost') return;
  if (game.shotMode) return; // screenshot scenes are frozen frames

  game.elapsed += dt;
  game.sols = 1 + Math.floor(game.elapsed / CONFIG.solSeconds);

  const events = [];
  updateShip(ship, input, world, dt, events);
  for (const e of events) {
    if (e.type === 'bump' || e.type === 'scrape') {
      playBump(audio);
      spawnBurst(game.particles, ship.x, ship.y, '#ffb347', 10);
      if (e.type === 'bump') ui.showToast(hud, 'Hull hit! Asteroid strike — watch the rocks.');
    }
    if (e.type === 'ore') {
      playOre(audio);
      spawnBurst(game.particles, ship.x, ship.y, '#ffd166', 8);
    }
    if (e.type === 'flare') {
      if (Math.random() < dt * 2) ui.showToast(hud, 'Flare front! Hull is burning — get clear.');
    }
  }

  if (ship.thrusting) spawnThrustParticles(game.particles, ship);
  setThrustHum(audio, ship.thrusting);

  if (input.scanQueued) {
    input.scanQueued = false;
    if (fireScan(scanner, ship)) playScanPing(audio);
  }
  const found = updateScanner(scanner, ship, world, dt);
  for (const entry of found) {
    if (entry.id === 'ore') {
      playOre(audio);
      continue;
    }
    playDiscovery(audio);
    spawnBurst(game.particles, ship.x, ship.y, '#7fd4ff', 18);
    ui.addLogEntry(hud, entry);
    ui.showToast(hud, `DISCOVERY — ${entry.title}`);
  }

  // Win: all five surveyed and back within reach of Beacon Base.
  const home = Math.hypot(ship.x - world.base.x, ship.y - world.base.y);
  if (allScanned(world) && home < world.base.radius + 120) {
    endGame(true);
    return;
  }
  if (allScanned(world) && game.phase === 'playing') {
    ui.showToast(hud, 'All five worlds surveyed — bring the data home to Beacon Base!');
  }

  // Lose: out of fuel or out of hull.
  if (ship.fuel <= 0 || ship.hull <= 0) {
    endGame(false);
    return;
  }

  updateCamera();
  ui.updateHud(hud, ship, game.sols, game.elapsed);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  drawGame(ctx, game, game.time);
  requestAnimationFrame(loop);
}

// Any thrust key or click starts the survey from the title screen;
// R restarts after a win or a loss.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (game.phase === 'won' || game.phase === 'lost')) resetGame();
  if (game.phase === 'title' && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code.startsWith('Key'))) startPlaying();
});
canvas.addEventListener('pointerdown', () => {
  if (game.phase === 'title') startPlaying();
});

// Screenshot scenes first: they set the phase, camera and log.
const isShot = applyShot(game, shot);
if (isShot) {
  ui.updateHud(hud, ship, game.sols, game.elapsed);
  if (shot === 'start') {
    // Title camera shows the inner Reach behind the overlay.
    game.camera.x = 0;
    game.camera.y = 950;
  }
} else {
  ui.showOverlay(hud, 'title', 'DRIFTLIGHT',
    'Survey of the Veridian Reach — pilot the skiff Kestrel, scan all five worlds, and bring the data home to Beacon Base.',
    'WASD / arrows to thrust · Space or click to scan · R to restart');
  ui.updateHud(hud, ship, game.sols, game.elapsed);
}

requestAnimationFrame(loop);
