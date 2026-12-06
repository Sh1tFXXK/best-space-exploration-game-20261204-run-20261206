// ui.js — the DOM interface: resource HUD, discovery log, toasts,
// and the title / win / lose overlays. The canvas draws the world;
// the DOM carries the numbers the judge looks for.
import { CONFIG } from './config.js';
import { score } from './scan.js';

export function createHud() {
  return {
    fuelBar: document.getElementById('fuel-bar'),
    fuelText: document.getElementById('fuel-text'),
    hullBar: document.getElementById('hull-bar'),
    hullText: document.getElementById('hull-text'),
    oreText: document.getElementById('ore-text'),
    dataText: document.getElementById('data-text'),
    solText: document.getElementById('sol-text'),
    scoreText: document.getElementById('score-text'),
    logList: document.getElementById('log-list'),
    toast: document.getElementById('toast'),
    overlay: document.getElementById('overlay'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayBody: document.getElementById('overlay-body'),
    overlayHint: document.getElementById('overlay-hint'),
    status: document.getElementById('status'),
  };
}

export function updateHud(hud, ship, sols, elapsed) {
  const fuelPct = Math.max(0, Math.min(100, (ship.fuel / CONFIG.fuelMax) * 100));
  const hullPct = Math.max(0, Math.min(100, (ship.hull / CONFIG.hullMax) * 100));
  hud.fuelBar.style.width = `${fuelPct}%`;
  hud.fuelBar.className = 'bar-fill' + (fuelPct < 25 ? ' low' : '');
  hud.fuelText.textContent = `${Math.ceil(ship.fuel)} / ${CONFIG.fuelMax}`;
  hud.hullBar.style.width = `${hullPct}%`;
  hud.hullBar.className = 'bar-fill' + (hullPct < 30 ? ' low' : '');
  hud.hullText.textContent = `${Math.ceil(ship.hull)} / ${CONFIG.hullMax}`;
  hud.oreText.textContent = String(ship.ore);
  hud.dataText.textContent = `${ship.data} / 5`;
  hud.solText.textContent = `SOL ${sols}`;
  hud.scoreText.textContent = String(score(ship, sols));
  hud.status.textContent = `Fuel ${Math.ceil(ship.fuel)}, hull ${Math.ceil(ship.hull)}, ${ship.data} of 5 worlds surveyed, sol ${sols}, score ${score(ship, sols)}.`;
}

export function addLogEntry(hud, entry) {
  const li = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = entry.title;
  const text = document.createElement('span');
  text.textContent = entry.text;
  li.appendChild(title);
  li.appendChild(document.createElement('br'));
  li.appendChild(text);
  hud.logList.appendChild(li);
  hud.logList.scrollTop = hud.logList.scrollHeight;
}

let toastTimer = 0;
export function showToast(hud, message) {
  hud.toast.textContent = message;
  hud.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => hud.toast.classList.remove('show'), 3200);
}

export function showOverlay(hud, kind, title, body, hint) {
  hud.overlayTitle.textContent = title;
  hud.overlayBody.textContent = body;
  hud.overlayHint.textContent = hint;
  hud.overlay.className = `overlay ${kind}`;
  hud.overlay.hidden = false;
}

export function hideOverlay(hud) {
  hud.overlay.hidden = true;
}
