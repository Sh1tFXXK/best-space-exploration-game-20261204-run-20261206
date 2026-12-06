// scan.js — the scan pulse and the discovery log. Firing a pulse costs
// fuel; when the ring reaches an unscanned world inside range, that
// world is surveyed and its discovery entry is logged. The pulse
// also sweeps up nearby salvage ore.
import { CONFIG, DISCOVERIES } from './config.js';

export function createScanner() {
  return {
    pulse: null, // { x, y, radius } while a pulse is expanding
    cooldown: 0,
    log: [], // discovery entries, newest last
  };
}

export function fireScan(scanner, ship) {
  if (scanner.cooldown > 0 || scanner.pulse) return false;
  if (ship.fuel < CONFIG.fuelScanCost) return false;
  ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelScanCost);
  scanner.pulse = { x: ship.x, y: ship.y, radius: 20 };
  scanner.cooldown = CONFIG.scanCooldown;
  return true;
}

// Advance the pulse; returns discoveries made this step.
export function updateScanner(scanner, ship, world, dt) {
  const found = [];
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (!scanner.pulse) return found;
  const pulse = scanner.pulse;
  pulse.radius += CONFIG.scanPulseSpeed * dt;

  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - pulse.x, planet.y - pulse.y);
    const shipDist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (shipDist <= CONFIG.scanRange + planet.radius && Math.abs(d - planet.radius) < 60) {
      planet.scanned = true;
      ship.data += 1;
      const entry = {
        id: planet.id,
        name: planet.name,
        title: DISCOVERIES[planet.id].title,
        text: DISCOVERIES[planet.id].text,
      };
      scanner.log.push(entry);
      found.push(entry);
    }
  }

  // The pulse sweeps salvage ore into the hold.
  for (const rock of world.oreRocks) {
    if (rock.taken) continue;
    const d = Math.hypot(rock.x - pulse.x, rock.y - pulse.y);
    if (Math.abs(d - pulse.radius) < 30) {
      rock.taken = true;
      ship.ore += CONFIG.orePerRock;
      found.push({ id: 'ore', name: 'SALVAGE', title: 'Salvage recovered', text: `+${CONFIG.orePerRock} ore swept up by the scan pulse.` });
    }
  }

  if (pulse.radius > CONFIG.scanPulseMax) scanner.pulse = null;
  return found;
}

export function discoveriesDone(world) {
  return world.planets.filter((p) => p.scanned).length;
}

export function allScanned(world) {
  return world.planets.every((p) => p.scanned);
}

export function score(ship, sols) {
  return Math.max(0, ship.data * CONFIG.scorePerDiscovery + ship.ore * CONFIG.scorePerOre - sols * CONFIG.scorePerSol);
}
