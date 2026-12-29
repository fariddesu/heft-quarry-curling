// Offline procedural WebAudio for HEFT: filtered noise for granite sliding and brisk broom sweeps,
// mass-pitched stone clacks on collision (heavy Blocks thud low, light Pebbles click crisp), and a
// quarry iron chime when an end settles. Zero external files, zero network calls.

export function createAudio() {
  let ctx = null;
  let noiseBuf = null;
  let slideGain = null;
  let slideFilter = null;
  let sweepGain = null;
  let sweepFilter = null;
  let muted = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      const length = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        data[i] = white * 0.45 + last * 1.4;
      }
      const slideSrc = ctx.createBufferSource();
      slideSrc.buffer = noiseBuf;
      slideSrc.loop = true;
      slideFilter = ctx.createBiquadFilter();
      slideFilter.type = 'bandpass';
      slideFilter.frequency.value = 210;
      slideFilter.Q.value = 1.6;
      slideGain = ctx.createGain();
      slideGain.gain.value = 0;
      slideSrc.connect(slideFilter).connect(slideGain).connect(ctx.destination);
      slideSrc.start();

      const sweepSrc = ctx.createBufferSource();
      sweepSrc.buffer = noiseBuf;
      sweepSrc.loop = true;
      sweepFilter = ctx.createBiquadFilter();
      sweepFilter.type = 'highpass';
      sweepFilter.frequency.value = 1800;
      sweepGain = ctx.createGain();
      sweepGain.gain.value = 0;
      sweepSrc.connect(sweepFilter).connect(sweepGain).connect(ctx.destination);
      sweepSrc.start();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  /** Update continuous granite rumble and sweeping scrub while stones slide. */
  function updateSlide(maxSpeed, avgMass, sweeping, time) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const level = Math.min(0.16, maxSpeed * 0.03 * Math.sqrt(avgMass || 1));
    slideGain.gain.setTargetAtTime(level, now, 0.04);
    slideFilter.frequency.setTargetAtTime(140 + maxSpeed * 42 + (avgMass > 1.5 ? -35 : 30), now, 0.05);
    const pulse = sweeping && maxSpeed > 0.05 ? 0.055 + 0.035 * Math.abs(Math.sin(time * 22)) : 0;
    sweepGain.gain.setTargetAtTime(pulse, now, 0.03);
    sweepFilter.frequency.setTargetAtTime(1700 + 600 * Math.sin(time * 22), now, 0.03);
  }

  function silenceSlide() {
    if (!ctx) return;
    const now = ctx.currentTime;
    slideGain.gain.setTargetAtTime(0, now, 0.05);
    sweepGain.gain.setTargetAtTime(0, now, 0.04);
  }

  /** Granite-on-granite clack: heavier pairs produce a deeper, louder resonance. */
  function playImpact(speed, massA, massB) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const heavy = (massA + massB) * 0.5;
    const gainVal = Math.min(0.45, 0.07 + speed * 0.09 * Math.sqrt(heavy));
    const baseFreq = heavy > 1.7 ? 240 : heavy < 0.7 ? 690 : 420;

    const osc = audio.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.09);
    const g = audio.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    const crack = audio.createBufferSource();
    crack.buffer = noiseBuf;
    const bp = audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseFreq * 3.2;
    bp.Q.value = 2.2;
    const ng = audio.createGain();
    ng.gain.setValueAtTime(gainVal * 0.75, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    crack.connect(bp).connect(ng).connect(audio.destination);
    crack.start(now, Math.random() * 0.5, 0.07);
  }

  /** Soft stone release whoosh when leaving the hack. */
  function playRelease(weightId) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    osc.type = 'sine';
    const startFreq = weightId === 'block' ? 115 : weightId === 'pebble' ? 230 : 165;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.6, now + 0.12);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Crisp quarry bell at the close of an end or match. */
  function playEndChime(points) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const notes = points > 0 ? [392, 493.88, 587.33] : [349.23, 329.63];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = audio.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(g).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  /** Subtle click for weight selection or curl flip. */
  function playTick(pitch = 520) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function toggleMute() {
    muted = !muted;
    if (muted) silenceSlide();
    return muted;
  }

  return { ensure, updateSlide, silenceSlide, playImpact, playRelease, playEndChime, playTick, toggleMute, isMuted: () => muted };
}
