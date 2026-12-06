// render.js — every pixel the game draws: parallax starfield, nebulae,
// flare fronts, planets that read as places, the Kestrel with thrust
// particles, the expanding scan pulse, and the edge-of-screen
// indicators that point the pilot at unscanned worlds.
import { CONFIG } from './config.js';

export function createParticles() {
  return [];
}

export function spawnThrustParticles(particles, ship) {
  // Exhaust puffs trail behind the thrust direction.
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i++) {
    particles.push({
      x: ship.x + Math.cos(back) * 16 + (Math.random() - 0.5) * 8,
      y: ship.y + Math.sin(back) * 16 + (Math.random() - 0.5) * 8,
      vx: Math.cos(back) * 90 + (Math.random() - 0.5) * 50,
      vy: Math.sin(back) * 90 + (Math.random() - 0.5) * 50,
      life: 0.45,
      maxLife: 0.45,
      size: 3 + Math.random() * 3,
      color: Math.random() < 0.5 ? '#ffb347' : '#7fd4ff',
    });
  }
}

export function spawnBurst(particles, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 140;
    particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.7, maxLife: 0.7,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
}

function drawPlanetSurface(ctx, planet, time, showLabels) {
  const { x, y, radius: r } = planet;
  // Base disc with a radial gradient: lit top-left, dark limb.
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, planet.accent);
  g.addColorStop(0.45, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.kind === 'verdant') {
    // Canopy seas: dark green patches and bright river threads.
    ctx.fillStyle = 'rgba(20, 80, 45, 0.55)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(x - r * 0.4 + i * r * 0.22, y + Math.sin(i * 1.7 + 1) * r * 0.4, r * 0.42, r * 0.2, i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(180, 240, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y + r * 0.2);
    ctx.bezierCurveTo(x - r * 0.2, y - r * 0.1, x + r * 0.3, y + r * 0.4, x + r * 0.85, y - r * 0.1);
    ctx.stroke();
  } else if (planet.kind === 'volcanic') {
    // Lava rivers: glowing cracks across a dark crust.
    ctx.strokeStyle = '#ffdd55';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 12;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const yy = y - r * 0.6 + i * r * 0.42;
      ctx.moveTo(x - r * 0.85, yy);
      ctx.bezierCurveTo(x - r * 0.3, yy + 14, x + r * 0.2, yy - 14, x + r * 0.85, yy + 6);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 120, 40, 0.5)';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.35, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'ice') {
    // Frozen ocean: bright cracks in a pale sheet.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - r + i * r * 0.4, y - r * 0.5);
      ctx.lineTo(x - r * 0.6 + i * r * 0.4, y + r * 0.6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120, 190, 230, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.45, r * 0.6, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'ringed') {
    // Gas giant bands.
    const bands = ['rgba(247, 227, 161, 0.55)', 'rgba(200, 150, 80, 0.5)', 'rgba(240, 210, 140, 0.45)', 'rgba(160, 110, 50, 0.5)'];
    bands.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(x - r, y - r * 0.7 + i * r * 0.36, r * 2, r * 0.22);
    });
    // Great storm spot.
    ctx.fillStyle = 'rgba(220, 120, 60, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.35, y + r * 0.25, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'station') {
    // Derelict station: a dark ring with dead panels and one amber light.
    ctx.strokeStyle = '#5a6a7d';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#2c3540';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.3, 4 + Math.sin(time * 2) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Rings for Aurelia, drawn after the clip so they pass in front.
  if (planet.kind === 'ringed') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(240, 220, 170, 0.75)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 170, 110, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.33, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Scan marker: unscanned worlds carry a pulsing diamond; surveyed
  // worlds carry a small check ring. Only drawn when the label block
  // is on-screen (see drawGame): a marker for a world just past the
  // edge used to leak in from the border on its own.
  if (showLabels) {
    if (!planet.scanned) {
      const pulse = 1 + Math.sin(time * 3 + planet.x) * 0.15;
      ctx.save();
      ctx.translate(x, y - r - 26);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(8, 0); ctx.lineTo(0, 8); ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = '#7dffa8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - r - 26, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 4, y - r - 26);
      ctx.lineTo(x - 1, y - r - 22);
      ctx.lineTo(x + 5, y - r - 30);
      ctx.stroke();
    }

    // Name label.
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillText(planet.name, x, y + r + 20);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200, 220, 240, 0.75)';
    ctx.fillText(planet.scanned ? 'SURVEYED' : planet.blurb, x, y + r + 36);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Flicker while invulnerable after a bump.
  if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Hull: a slim survey skiff with swept wings.
  ctx.fillStyle = '#dfe9f2';
  ctx.strokeStyle = '#5a7a96';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 6);
  ctx.lineTo(16, 14);
  ctx.lineTo(5, 10);
  ctx.lineTo(0, 14);
  ctx.lineTo(-5, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Canopy.
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.ellipse(0, -6, 3.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Engine glow while thrusting.
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.lineTo(0, 14 + flick + 8);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMinimap(ctx, world, ship, viewW, viewH) {
  const mw = 190;
  const mh = Math.round((mw * CONFIG.worldHeight) / CONFIG.worldWidth);
  const mx = viewW - mw - 14;
  const my = viewH - mh - 14;
  const sx = mw / CONFIG.worldWidth;
  const sy = mh / CONFIG.worldHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 30, 0.78)';
  ctx.strokeStyle = 'rgba(140, 190, 230, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fill();
  ctx.stroke();
  for (const planet of world.planets) {
    ctx.fillStyle = planet.scanned ? '#7dffa8' : planet.color;
    ctx.beginPath();
    ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.scanned ? 3.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(mx + world.base.x * sx - 3, my + world.base.y * sy - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.strokeRect(mx + (ship.x - viewW / 2) * sx, my + (ship.y - viewH / 2) * sy, viewW * sx, viewH * sy);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 220, 240, 0.9)';
  ctx.textAlign = 'left';
  ctx.fillText('VERIDIAN REACH', mx + 2, my - 5);
  ctx.restore();
}

export function drawGame(ctx, game, time) {
  const { world, ship, scanner, particles, camera } = game;
  const viewW = ctx.canvas.width;
  const viewH = ctx.canvas.height;
  updateParticles(particles, game.lastDt);

  // Deep space.
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, viewW, viewH);

  // Nebulae (screen-space, slow parallax).
  for (const neb of world.nebulae) {
    const nx = neb.x - camera.x * 0.15;
    const ny = neb.y - camera.y * 0.15;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.radius);
    g.addColorStop(0, neb.color + '55');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(nx - neb.radius, ny - neb.radius, neb.radius * 2, neb.radius * 2);
  }

  // Parallax starfield.
  for (const star of world.stars) {
    const sx = (star.x - camera.x * star.depth + viewW * 4) % (viewW + 40) - 20;
    const sy = (star.y - camera.y * star.depth + viewH * 4) % (viewH + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + star.twinkle);
    ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Flare fronts.
  for (const flare of world.flares) {
    const pulse = 0.5 + 0.3 * Math.sin(time * 2 + flare.phase);
    const g = ctx.createRadialGradient(flare.x, flare.y, 0, flare.x, flare.y, flare.radius);
    g.addColorStop(0, `rgba(255, 90, 40, ${0.22 * pulse})`);
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(flare.x, flare.y, flare.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 140, 60, ${0.5 * pulse})`;
    ctx.setLineDash([8, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(flare.x, flare.y, flare.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // World border: the edge of the charted Reach.
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);

  // Beacon Base.
  const base = world.base;
  ctx.fillStyle = base.dark;
  ctx.beginPath();
  ctx.arc(base.x, base.y, base.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = base.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(base.x, base.y, base.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = base.accent;
  ctx.beginPath();
  ctx.arc(base.x, base.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText('BEACON BASE', base.x, base.y + base.radius + 20);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 220, 240, 0.75)';
  ctx.fillText('Refuel here', base.x, base.y + base.radius + 36);

  // Planets. Name labels and scan markers only draw when their text
  // block sits on-screen: a world just past the edge used to leak its
  // label in from the border, doubling up with the off-screen
  // indicator arrow and ghosting across the HUD. The disc itself
  // still draws whenever any of it is visible.
  for (const planet of world.planets) {
    const sx = planet.x - camera.x;
    const sy = planet.y - camera.y;
    const labelsVisible = sx > 70 && sx < viewW - 70
      && sy - planet.radius - 40 > 48
      && sy + planet.radius + 40 < viewH;
    drawPlanetSurface(ctx, planet, time, labelsVisible);
  }

  // Asteroids.
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6b7280';
    ctx.strokeStyle = '#3a3f47';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = rock.radius * (0.8 + ((i * 37) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Salvage ore rocks: small, gold-glowing.
  for (const rock of world.oreRocks) {
    if (rock.taken) continue;
    const glint = 0.6 + 0.4 * Math.sin(time * 3 + rock.glint);
    ctx.fillStyle = `rgba(255, 209, 102, ${glint.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a2e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Scan pulse: an expanding ring from the ship.
  if (scanner.pulse) {
    const p = scanner.pulse;
    const alpha = Math.max(0, 1 - p.radius / CONFIG.scanPulseMax);
    ctx.strokeStyle = `rgba(127, 212, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(127, 212, 255, ${(alpha * 0.4).toFixed(2)})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Particles (thrust exhaust, bursts).
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, ship, time);
  ctx.restore();

  // Off-screen indicators: arrows at the screen edge pointing at
  // unscanned worlds, so the pilot always knows where to go next.
  // The marker is clamped inside the viewport with room for its
  // label, and nudged out from under the discovery log (bottom left)
  // and the minimap (bottom right), which are drawn over the canvas:
  // a marker parked under either was invisible, its label half-cut
  // by the viewport edge.
  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const sx = planet.x - camera.x;
    const sy = planet.y - camera.y;
    if (sx > -20 && sx < viewW + 20 && sy > -20 && sy < viewH + 20) continue;
    let cx = Math.max(48, Math.min(viewW - 48, sx));
    let cy = Math.max(70, Math.min(viewH - 40, sy));
    if (cy > viewH - 368 && cx < 324 + 28) cx = 352; // clear of the log panel, label included
    if (cy > viewH - 175 && cx > viewW - 232) cx = viewW - 232; // clear of the minimap, label included
    const angle = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    // Label on the open side: above the arrow when it is pinned near
    // the bottom edge, so the text is never cut by the viewport.
    ctx.fillText(planet.name, cx, cy > viewH - 70 ? cy - 22 : cy + 22);
  }

  drawMinimap(ctx, world, ship, viewW, viewH);
}
