// Every sound is synthesised with WebAudio — no audio files. A soft lake
// bed (filtered noise lapping), plus one small voice per game event: the
// cast whoosh, the plop, nibble ticks, the bite splash, the reel's ratchet,
// the surge creak, and little coin and fanfare figures for the shop and a
// landed fish. M toggles mute; nothing starts before the first gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return false;
    ctx = new Factory();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startLakeBed();
    return true;
  }

  function startLakeBed() {
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      // Brown-ish noise: gentle, no hiss.
      last = (last + (Math.random() * 2 - 1) * 0.02) * 0.98;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(master);
    source.start();
    lfo.start();
  }

  function tone(freq, { type = 'sine', dur = 0.18, vol = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noiseBurst({ dur = 0.25, vol = 0.25, from = 1600, to = 500, delay = 0 } = {}) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + dur);
    const gain = ctx.createGain();
    gain.gain.value = vol;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  const voices = {
    cast: () => noiseBurst({ dur: 0.4, vol: 0.16, from: 700, to: 2400 }),
    plop: () => { tone(320, { dur: 0.16, vol: 0.22, slideTo: 110 }); noiseBurst({ dur: 0.12, vol: 0.1, from: 900, to: 400 }); },
    nibble: () => tone(880, { type: 'triangle', dur: 0.07, vol: 0.08 }),
    bite: () => { noiseBurst({ dur: 0.35, vol: 0.3, from: 2000, to: 600 }); tone(660, { type: 'triangle', dur: 0.2, vol: 0.16, slideTo: 990 }); },
    hook: () => { tone(220, { type: 'sawtooth', dur: 0.22, vol: 0.1, slideTo: 440 }); noiseBurst({ dur: 0.3, vol: 0.22, from: 1500, to: 500 }); },
    warning: () => tone(196, { type: 'triangle', dur: 0.3, vol: 0.12, slideTo: 247 }),
    surge: () => { tone(147, { type: 'sawtooth', dur: 0.5, vol: 0.09, slideTo: 98 }); noiseBurst({ dur: 0.45, vol: 0.2, from: 1100, to: 350 }); },
    reel: () => tone(1560, { type: 'square', dur: 0.03, vol: 0.035 }),
    snap: () => { noiseBurst({ dur: 0.18, vol: 0.3, from: 3200, to: 900 }); tone(520, { dur: 0.3, vol: 0.14, slideTo: 130 }); },
    escape: () => tone(392, { type: 'triangle', dur: 0.35, vol: 0.12, slideTo: 262 }),
    caught: () => [523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.28, vol: 0.16, delay: i * 0.09 })),
    legendary: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.45, vol: 0.18, delay: i * 0.12 })),
    sell: () => [988, 1319, 1568].forEach((f, i) => tone(f, { type: 'square', dur: 0.12, vol: 0.06, delay: i * 0.06 })),
    buy: () => { tone(784, { type: 'triangle', dur: 0.15, vol: 0.14 }); tone(1046, { type: 'triangle', dur: 0.25, vol: 0.14, delay: 0.08 }); },
    denied: () => tone(174, { type: 'square', dur: 0.18, vol: 0.07 }),
    dayEnd: () => [440, 349, 294].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, vol: 0.13, delay: i * 0.18 })),
    ui: () => tone(740, { type: 'triangle', dur: 0.06, vol: 0.07 }),
  };

  return {
    unlock: ensure,
    play(name) {
      if (!ctx || muted) return;
      const voice = voices[name];
      if (voice) voice();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
  };
}
