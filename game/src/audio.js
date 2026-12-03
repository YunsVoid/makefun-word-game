// Meltword — tiny WebAudio sound effects, synthesized, no audio files.
// A fuse chimes, a dud thuds, a hint pings, a click ticks. Mute silences
// everything; the context is created lazily on the first user gesture.

export function createSfx() {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    setMuted(m) {
      muted = m;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    select() {
      tone(520, 0.06, 'triangle', 0.1);
    },
    fuse(golden) {
      tone(523, 0.12, 'sine', 0.16);
      tone(659, 0.12, 'sine', 0.16, 0.07);
      tone(784, 0.22, 'sine', 0.18, 0.14);
      if (golden) tone(1046, 0.3, 'sine', 0.14, 0.24);
    },
    dud() {
      tone(160, 0.18, 'sawtooth', 0.1);
    },
    hint() {
      tone(880, 0.1, 'sine', 0.12);
      tone(1174, 0.14, 'sine', 0.1, 0.08);
    },
    end() {
      tone(392, 0.2, 'sine', 0.14);
      tone(523, 0.2, 'sine', 0.14, 0.16);
      tone(659, 0.34, 'sine', 0.14, 0.32);
    },
  };
}
