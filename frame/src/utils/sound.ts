/**
 * Groovle sound kit — tiny, zero-dependency Web Audio synth. No audio files.
 *
 *   sound.shutter()      crisp mechanical lens click (each zoom-out)
 *   sound.timerTick()    soft low pulse (for countdown warnings)
 *   sound.wrong()        muted low thud
 *   sound.win(stage)     warm chord chime; brighter and richer the earlier you solve
 *
 * The AudioContext is created lazily on the first sound, which always follows a tap or
 * key press, so browsers' autoplay rules are satisfied. Mute state persists in localStorage.
 */

const MUTE_KEY = "frame:muted";
type Listener = () => void;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted: boolean | null = null;
const listeners = new Set<Listener>();

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined" || isMuted()) return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: master! };
}

/** One enveloped oscillator voice. */
function tone(
  a: { ctx: AudioContext; out: AudioNode },
  opts: { freq: number; type?: OscillatorType; start?: number; attack?: number; decay?: number; gain?: number; glideTo?: number; detune?: number },
) {
  const { ctx: c, out } = a;
  const t0 = c.currentTime + (opts.start ?? 0);
  const attack = opts.attack ?? 0.008;
  const decay = opts.decay ?? 0.6;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, t0 + decay);
  if (opts.detune) osc.detune.value = opts.detune;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.2, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  osc.connect(g).connect(out);
  osc.start(t0);
  osc.stop(t0 + attack + decay + 0.05);
}

/** Short filtered noise burst (the "mechanical" part of a click). */
function noise(a: { ctx: AudioContext; out: AudioNode }, opts: { start?: number; dur: number; freq: number; q?: number; gain: number }) {
  const { ctx: c, out } = a;
  const t0 = c.currentTime + (opts.start ?? 0);
  const len = Math.max(1, Math.floor(c.sampleRate * opts.dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = opts.freq;
  bp.Q.value = opts.q ?? 1.2;
  const g = c.createGain();
  g.gain.value = opts.gain;
  src.connect(bp).connect(g).connect(out);
  src.start(t0);
}

const note = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export const sound = {
  shutter() {
    const a = audio();
    if (!a) return;
    // two quick leaf-shutter clicks + a tiny body thump
    noise(a, { dur: 0.018, freq: 4200, q: 2, gain: 0.35 });
    noise(a, { start: 0.045, dur: 0.022, freq: 3000, q: 1.6, gain: 0.25 });
    tone(a, { freq: 190, type: "sine", attack: 0.002, decay: 0.05, gain: 0.08 });
  },

  timerTick() {
    const a = audio();
    if (!a) return;
    tone(a, { freq: 180, type: "sine", attack: 0.01, decay: 0.16, gain: 0.12 });
    tone(a, { freq: 360, type: "sine", attack: 0.01, decay: 0.08, gain: 0.03 });
  },

  wrong() {
    const a = audio();
    if (!a) return;
    // soft, low, slightly falling — felt more than heard
    tone(a, { freq: 120, glideTo: 70, type: "sine", attack: 0.006, decay: 0.22, gain: 0.22 });
    tone(a, { freq: 240, glideTo: 150, type: "triangle", attack: 0.004, decay: 0.08, gain: 0.04 });
  },

  /** stage: 0 (Zoom 1) … 4 (Zoom 5). */
  win(stage: number) {
    const a = audio();
    if (!a) return;
    // Zoom 1: bright 4-note major arpeggio + shimmer; Zoom 2–3: 3 notes; Zoom 4–5: clean 2-note confirmation.
    const chords: number[][] = [
      [72, 76, 79, 84], // C5 E5 G5 C6
      [71, 74, 79], // B4 D5 G5 (G major, bright)
      [67, 71, 74], // G4 B4 D5
      [64, 71], // E4 B4
      [64, 71],
    ];
    const notes = chords[Math.min(Math.max(stage, 0), 4)];
    const spread = stage === 0 ? 0.06 : 0.075;
    notes.forEach((m, i) => {
      const f = note(m);
      const start = i * spread;
      const decay = 0.9 + (notes.length - i) * 0.12;
      tone(a, { freq: f, type: "sine", start, attack: 0.006, decay, gain: 0.16 });
      tone(a, { freq: f * 2, type: "sine", start, attack: 0.004, decay: decay * 0.5, gain: 0.035 }); // bell partial
      tone(a, { freq: f, type: "triangle", start, attack: 0.01, decay: decay * 0.7, gain: 0.04, detune: 6 });
    });
    if (stage === 0) {
      // shimmer: sparkling high partials
      [96, 100, 103, 108].forEach((m, i) => tone(a, { freq: note(m), type: "sine", start: 0.22 + i * 0.045, attack: 0.003, decay: 0.35, gain: 0.025 }));
    }
  },
};

// ---- mute state --------------------------------------------------------------

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = typeof window !== "undefined" && localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (value && ctx) void ctx.suspend();
  listeners.forEach((l) => l());
}

export function subscribeMuted(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Double-tap haptic on supported phones. */
export function hapticWin() {
  try {
    navigator.vibrate?.([15, 30, 20]);
  } catch {
    /* unsupported */
  }
}
