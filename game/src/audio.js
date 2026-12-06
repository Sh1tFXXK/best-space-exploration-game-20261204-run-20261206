// audio.js — all sound is synthesized with WebAudio: no audio files,
// no network. A tiny blip synth: thrust hum, scan ping, discovery
// chime, bump thud, and a low win arpeggio.
export function createAudio() {
  return { ctx: null, thrustNode: null, muted: false };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, duration, type, volume, slideTo) {
  if (!audio.ctx || audio.muted) return;
  try {
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(audio.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  } catch {
    // Sound is garnish; a failed blip never breaks the game.
  }
}

export function playScanPing(audio) {
  tone(audio, 880, 0.5, 'sine', 0.12, 1760);
}

export function playDiscovery(audio) {
  tone(audio, 523, 0.18, 'triangle', 0.14);
  setTimeout(() => tone(audio, 659, 0.18, 'triangle', 0.14), 110);
  setTimeout(() => tone(audio, 784, 0.35, 'triangle', 0.16), 220);
}

export function playBump(audio) {
  tone(audio, 90, 0.25, 'sawtooth', 0.2, 45);
}

export function playOre(audio) {
  tone(audio, 1320, 0.12, 'square', 0.06, 1760);
}

export function playWin(audio) {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(audio, f, 0.4, 'triangle', 0.15), i * 160);
  });
}

export function playLose(audio) {
  tone(audio, 220, 0.9, 'sawtooth', 0.14, 55);
}

// A soft filtered-noise hum while thrusting; created once, gain-gated.
export function setThrustHum(audio, on) {
  if (!audio.ctx) return;
  try {
    if (on && !audio.thrustNode) {
      const src = audio.ctx.createBufferSource();
      const len = audio.ctx.sampleRate * 1;
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      src.buffer = buf;
      src.loop = true;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = audio.ctx.createGain();
      gain.gain.value = 0.05;
      src.connect(filter).connect(gain).connect(audio.ctx.destination);
      src.start();
      audio.thrustNode = { src, gain };
    } else if (!on && audio.thrustNode) {
      const node = audio.thrustNode;
      audio.thrustNode = null;
      node.gain.gain.setValueAtTime(0.0001, audio.ctx.currentTime);
      setTimeout(() => { try { node.src.stop(); } catch { /* already stopped */ } }, 120);
    }
  } catch {
    audio.thrustNode = null;
  }
}
