// The tunnel of the Thunder Straight around the car: hard echoes from both walls and the vault, the boom of a closed tube, and the send to the long concrete reverb.
// The echoes are drawn live because they depend on the lane: a car close to one wall hears that wall first. What comes after about 100 ms is the impulse response (impulse.js).
export function tunnelDsp(lib) {
  const { clamp, num, dbToGain, pole, f64, Svf } = lib, SIZE = 16384, M = SIZE - 1;
  const HALF = 10.6, TOP = 7.0, EAR = 6, SOUND = 343; // metres to the walls and up to the vault, and from the exhaust to the ear
  const NEAR = 1.2, WET = 0.52, BOOM = 2.1, DIRECT = 0.08; // level of the single echoes, the reverb, the low end, and what the walls right beside the car add at once

  class TunnelCore {
    constructor(fs) {
      this.fs = fs; this.goal = 0; this.now = 0; this.side = 0; this.sideNow = 0; this.w = 0; this.line = [f64(SIZE), f64(SIZE)]; this.dull = f64(6);
      this.boom = [0, 1].map(k => new Svf(fs, 230 + 20 * k, 0.6)); this.low = f64(128); this.tapAt = f64(6); this.tapGain = f64(6); this.fresh = true;
    }
    /** s.tunnel: 0 outside .. 1 deep inside, s.tunnelSide: -1 at the right wall .. 1 at the left one */
    set(s) { this.goal = clamp(num(s.tunnel), 0, 1); this.side = clamp(num(s.tunnelSide), -1, 1); }
    /** Once per block, before the layers are mixed. -> how much tunnel there is */
    step(n) { const k = pole(0.09, this.fs / n); this.was = this.now; this.now += (this.goal - this.now) * k; if (this.now < 1e-4 && !this.goal) this.now = 0; this.sideNow += (this.side - this.sideNow) * k; return this.now; }

    /** Adds the answer of the tunnel to a dry layer and fills the send of the concrete reverb. roar: extra gain of this car in dB */
    process(L, R, SL, SR, n, roar) {
      const { line: [a, b], dull, tapAt, tapGain, fs, low } = this, x = this.sideNow * (HALF - 2.5), loud = dbToGain(roar), t0 = this.was, dt = (this.now - t0) / n;
      // left wall, right wall, vault, left by way of the right wall, right by way of the left one, vault and road twice
      const across = [2 * (HALF - x), 2 * (HALF + x), 2 * TOP, 4 * HALF, 4 * HALF + 1.7, 4 * TOP], glide = pole(0.06, fs);
      const at = across.map(d => (Math.hypot(d, EAR) - EAR) / SOUND * fs), gain = across.map((d, i) => NEAR * (EAR + 3) / (Math.hypot(d, EAR) + 3) * (i > 2 ? 0.85 : 1)); if (this.fresh) { this.fresh = false; tapAt.set(at); tapGain.set(gain); }
      const read = (buf, w, d) => { const p = w - d, i = Math.floor(p), f = p - i; return buf[i & M] + (buf[(i + 1) & M] - buf[i & M]) * f; };
      for (let i = 0; i < n; i++) low[i] = (L[i] + R[i]) * 0.5; this.boom[0].lowpass(low, n); this.boom[1].lowpass(low, n);
      let w = this.w + SIZE;
      for (let i = 0; i < n; i++, w++) {
        const t = t0 + dt * i, l = L[i], r = R[i]; a[w & M] = l * t; b[w & M] = r * t;
        for (let k = 0; k < 6; k++) { tapAt[k] += (at[k] - tapAt[k]) * glide; tapGain[k] += (gain[k] - tapGain[k]) * glide; const src = k === 0 || k === 3 ? read(a, w, tapAt[k]) : k === 1 || k === 4 ? read(b, w, tapAt[k]) : 0.5 * (read(a, w, tapAt[k]) + read(b, w, tapAt[k] + 9)); dull[k] += (src - dull[k]) * 0.52; }
        const up = 0.7 * (dull[2] * tapGain[2] + dull[5] * tapGain[5]), left = dull[0] * tapGain[0] + dull[4] * tapGain[4], right = dull[1] * tapGain[1] + dull[3] * tapGain[3], body = low[i] * BOOM * t;
        const q = 1 + (loud * (1 + DIRECT) - 1) * t; L[i] = l * q + loud * (left + 0.3 * right + up + body); R[i] = r * q + loud * (right + 0.3 * left + up + body);
        SL[i] += (l + 0.35 * r) * t * WET * loud; SR[i] += (r + 0.35 * l) * t * WET * loud;
      }
      this.w = (w - SIZE) & 0xffffff;
    }
  }
  return TunnelCore;
}
