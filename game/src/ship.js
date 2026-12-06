// ship.js — the survey skiff "Kestrel": thrust with visible drift,
// Aurelia's gravity slingshot, asteroid bumps, refuelling, and the
// keyboard + mouse input that drives it.
import { CONFIG } from './config.js';

export function createShip(world) {
  return {
    x: world.base.x + 90,
    y: world.base.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose points at the direction of thrust
    thrusting: false,
    thrustX: 0,
    thrustY: 0,
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    ore: 0,
    data: 0,
    invulnerable: 0, // seconds of grace after a bump
  };
}

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scanQueued: false,
    mouseX: 0, mouseY: 0,
  };
}

// Bind WASD / arrows + Space (scan) + mouse click (scan toward cursor).
export function bindInput(input, canvas, onFirstGesture) {
  const keys = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; onFirstGesture(); }
  };
  window.addEventListener('keydown', (e) => {
    gesture();
    if (keys[e.code]) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.scanQueued = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    if (keys[e.code]) input[keys[e.code]] = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    gesture();
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    input.scanQueued = true;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// One physics step. Returns events the main loop turns into feedback:
// refuelling, flare damage, asteroid bumps, ore pickups.
export function updateShip(ship, input, world, dt, events) {
  // Asteroid drift: the rocks tumble and wander on their slow
  // velocities instead of hanging frozen in place. A loose leash
  // pulls any rock that strays too far back toward its belt centre,
  // so the two belts hold their shape over a long flight.
  for (const rock of world.asteroids) {
    rock.angle += rock.spin * dt;
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    const dx = rock.x - rock.cx;
    const dy = rock.y - rock.cy;
    const dl = Math.hypot(dx, dy);
    if (dl > 950) {
      const nx = dx / dl;
      const ny = dy / dl;
      const outward = rock.vx * nx + rock.vy * ny;
      if (outward > 0) {
        rock.vx -= 2 * outward * nx;
        rock.vy -= 2 * outward * ny;
      }
    }
  }

  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0 && ship.fuel > 0;
  if (ship.thrusting) {
    ax /= mag;
    ay /= mag;
    ship.thrustX = ax;
    ship.thrustY = ay;
    ship.angle = Math.atan2(ay, ax);
    ship.vx += ax * CONFIG.thrustAccel * dt;
    ship.vy += ay * CONFIG.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelThrustDrain * dt);
  }

  // Aurelia's gravity: a slingshot pull inside her reach.
  const aurelia = world.planets.find((p) => p.id === 'aurelia');
  if (aurelia) {
    const d = distance(ship.x, ship.y, aurelia.x, aurelia.y);
    if (d < CONFIG.aureliaPullRange && d > aurelia.radius + 20) {
      const pull = CONFIG.aureliaPull / (d * d);
      ship.vx += ((aurelia.x - ship.x) / d) * pull * dt * 60;
      ship.vy += ((aurelia.y - ship.y) / d) * pull * dt * 60;
    }
  }

  // Drift: velocity decays slowly, never snaps to zero.
  const damp = Math.exp(-CONFIG.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // World bounds: soft bounce off the edge of the charted Reach.
  const m = 30;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > CONFIG.worldWidth - m) { ship.x = CONFIG.worldWidth - m; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > CONFIG.worldHeight - m) { ship.y = CONFIG.worldHeight - m; ship.vy = -Math.abs(ship.vy) * 0.6; }

  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  // Planet collision: bounce off, light scrape.
  for (const planet of world.planets) {
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    const min = planet.radius + CONFIG.shipRadius;
    if (d < min && d > 0.01) {
      const nx = (ship.x - planet.x) / d;
      const ny = (ship.y - planet.y) / d;
      ship.x = planet.x + nx * min;
      ship.y = planet.y + ny * min;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.6 * dot * nx;
        ship.vy -= 1.6 * dot * ny;
        if (ship.invulnerable <= 0 && Math.abs(dot) > 120) {
          ship.hull = Math.max(0, ship.hull - 4);
          ship.invulnerable = 0.8;
          events.push({ type: 'scrape' });
        }
      }
    }
  }

  // Asteroid bumps.
  for (const rock of world.asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    const min = rock.radius + CONFIG.shipRadius;
    if (d < min && d > 0.01 && ship.invulnerable <= 0) {
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      ship.x = rock.x + nx * min;
      ship.y = rock.y + ny * min;
      ship.vx = nx * 160 + rock.vx;
      ship.vy = ny * 160 + rock.vy;
      ship.hull = Math.max(0, ship.hull - CONFIG.asteroidDamage);
      ship.invulnerable = 1.2;
      events.push({ type: 'bump' });
    }
  }

  // Flare fronts chew hull while the skiff sits inside one.
  for (const flare of world.flares) {
    if (distance(ship.x, ship.y, flare.x, flare.y) < flare.radius) {
      ship.hull = Math.max(0, ship.hull - CONFIG.flareDamage * dt);
      events.push({ type: 'flare' });
    }
  }

  // Refuel: fast at Beacon Base, slow parked near any world.
  const baseDist = distance(ship.x, ship.y, world.base.x, world.base.y);
  if (baseDist < world.base.radius + 90) {
    if (ship.fuel < CONFIG.fuelMax) {
      ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.refuelBaseRate * dt);
      events.push({ type: 'refuel' });
    }
  } else {
    for (const planet of world.planets) {
      if (distance(ship.x, ship.y, planet.x, planet.y) < planet.radius + 110) {
        if (ship.fuel < CONFIG.fuelMax) {
          ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.refuelPlanetRate * dt);
          events.push({ type: 'refuel' });
        }
        break;
      }
    }
  }

  // Salvage: drifting close to an ore rock scoops it up.
  for (const rock of world.oreRocks) {
    if (!rock.taken && distance(ship.x, ship.y, rock.x, rock.y) < CONFIG.shipRadius + rock.radius + 14) {
      rock.taken = true;
      ship.ore += CONFIG.orePerRock;
      events.push({ type: 'ore', amount: CONFIG.orePerRock });
    }
  }
}
