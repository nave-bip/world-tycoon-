/* ==========================================================================
   Timber Tycoon 3D — Procedural Web Audio API Sound Engine
   Zero external audio dependencies; unlocks on first user touch/click.
   ========================================================================== */

window.SoundFX = (function () {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  function tone(freq, endFreq, duration, type, volume, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq) {
    const c = ensureContext();
    if (!c) return;
    const sampleRate = c.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = c.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    const gain = c.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  return {
    unlock,
    setMuted,
    isMuted,
    chop() {
      tone(190, 75, 0.09, 'triangle', 0.18);
      noiseBurst(0.07, 0.14, 700);
    },
    treeFall() {
      tone(140, 42, 0.28, 'sawtooth', 0.14);
      noiseBurst(0.22, 0.12, 420);
    },
    slash() {
      tone(520, 140, 0.11, 'sawtooth', 0.14);
      noiseBurst(0.08, 0.12, 1800);
    },
    bearRoar() {
      tone(130, 58, 0.32, 'sawtooth', 0.16);
      tone(95, 48, 0.32, 'square', 0.08, 0.03);
    },
    mine() {
      tone(980, 1420, 0.08, 'sine', 0.14);
      tone(620, 260, 0.09, 'triangle', 0.12);
    },
    pickup() {
      tone(540, 880, 0.08, 'sine', 0.11);
    },
    cash() {
      tone(880, 880, 0.09, 'sine', 0.15, 0);
      tone(1318, 1318, 0.16, 'sine', 0.15, 0.07);
    },
    upgrade() {
      tone(440, 440, 0.1, 'triangle', 0.14, 0);
      tone(554, 554, 0.1, 'triangle', 0.14, 0.08);
      tone(659, 659, 0.12, 'triangle', 0.15, 0.16);
      tone(880, 880, 0.24, 'triangle', 0.16, 0.24);
    },
    turret() {
      tone(720, 220, 0.09, 'square', 0.09);
    },
    helicopter() {
      tone(95, 85, 0.16, 'sawtooth', 0.08);
      tone(95, 85, 0.16, 'sawtooth', 0.08, 0.18);
    },
    rebirth() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => {
        tone(f, f * 1.02, 0.24, 'triangle', 0.15, i * 0.09);
      });
    },
    error() {
      tone(220, 160, 0.14, 'sawtooth', 0.12);
    }
  };
})();
