// All sound is synthesised with WebAudio — no audio files, no network. A short
// percussive kit for hits, blocks and whooshes, a gong for the K.O., and a slow
// pentatonic pluck loop (a gamelan flavour) that starts on the first gesture.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let musicOn = true;
  let musicTimer = null;
  let step = 0;

  // Slendro-ish pentatonic ladder, low to high, for the pluck melody.
  const SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
  const MELODY = [0, 2, 4, 5, 4, 2, 1, 0, 3, 5, 7, 5, 4, 2, 0, -1];
  const BASS = [0, -1, 0, -1, 4, -1, 3, -1, 0, -1, 0, -1, 5, -1, 4, -1];

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0, type = 'bandpass') {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  function pluck(freq, when, vol = 0.5) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    for (const [partial, amp] of [[1, 1], [2.76, 0.35], [5.4, 0.16]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * partial;
      gain.gain.setValueAtTime(vol * amp, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(t0);
      osc.stop(t0 + 1.5);
    }
  }

  function scheduleMusic() {
    if (!ctx || !musicOn) return;
    const beat = 0.42;
    const idx = MELODY[step % MELODY.length];
    const note = idx < 0 ? SCALE[0] / 2 : SCALE[idx % SCALE.length] * (idx >= SCALE.length ? 2 : 1);
    pluck(note, 0, 0.42);
    if (step % 2 === 0) pluck(SCALE[0] / 2, 0, 0.3);
    const bass = BASS[step % BASS.length];
    if (bass >= 0) pluck(SCALE[bass] / 2, 0, 0.5);
    step += 1;
    musicTimer = window.setTimeout(scheduleMusic, beat * 1000);
  }

  return {
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!musicTimer) scheduleMusic();
    },
    setMusic(on) {
      musicOn = on;
      if (musicGain) musicGain.gain.value = on ? 0.16 : 0;
      if (on && ctx && !musicTimer) scheduleMusic();
    },
    isMusicOn() {
      return musicOn;
    },
    hit(power = 1) {
      if (!ensure()) return;
      noise(0.09, 0.5 * power, 900);
      tone(150, 0.12, 'sine', 0.6 * power, 0, 55);
    },
    block() {
      if (!ensure()) return;
      tone(1250, 0.07, 'square', 0.16, 0, 900);
      noise(0.05, 0.2, 3200, 0, 'highpass');
    },
    whoosh() {
      if (!ensure()) return;
      noise(0.14, 0.22, 1400, 0, 'bandpass');
    },
    jump() {
      if (!ensure()) return;
      noise(0.1, 0.12, 700, 0, 'bandpass');
    },
    gong() {
      if (!ensure()) return;
      for (const [freq, vol, dur] of [[98, 0.5, 2.2], [147, 0.3, 1.8], [261, 0.18, 1.4], [392, 0.1, 1.0]]) {
        tone(freq, dur, 'sine', vol);
      }
      noise(0.3, 0.15, 300, 0, 'lowpass');
    },
    round() {
      if (!ensure()) return;
      tone(660, 0.09, 'triangle', 0.35);
      tone(880, 0.16, 'triangle', 0.35, 0.1);
    },
    select() {
      if (!ensure()) return;
      tone(520, 0.07, 'triangle', 0.3);
      tone(780, 0.1, 'triangle', 0.3, 0.06);
    },
  };
}
