// Picks a quality level and holds 60 frames per second by scaling the drawn resolution.
import { LEVELS, QUALITY, drawnShare } from '../core/engine.js';
const ORDER = LEVELS, NAMES = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', max: 'Max' };
const GOAL = 1 / 62, SLOW = 1 / 56, SPARE = 1 / 95; // seconds per frame: aimed at, too slow, so fast that a better level may be tried (only a screen above 60 Hz can show that)

export function createQuality(engine, canvas) {
  const q = { mode: 'auto', level: engine.quality.name, scale: 1, user: 1, pace: 1 / 60, cool: 3, patience: 10, good: 0, top: ORDER.length - 1, get label() { return NAMES[this.level]; } };
  // Size of the finished picture and its drawn share. When time is short (q.scale below 1), both shrink together: put together from too little, a large picture is worse than a smaller one.
  const size = (scale = q.scale) => { const L = engine.quality, dpr = Math.min(devicePixelRatio || 1, 2), W = Math.max(320, innerWidth * dpr), H = Math.max(240, innerHeight * dpr), cap = Math.min(1, Math.sqrt(L.pixels / (W * H))); return [Math.round(W * cap * scale), Math.round(H * cap * scale), Math.min(1, drawnShare(L, W * cap, H * cap) * q.user)]; };
  q.resize = () => engine.resize(...size());
  q.set = level => { if (q.level === level) return; q.level = level; engine.setLevel(level); q.resize(); };
  const fresh = cool => { q.cool = cool; q.time = q.frames = q.worst = 0; }, put = (level, scale, cool) => { q.scale = scale; if (q.level === level) q.resize(); else q.set(level); fresh(cool); };
  q.apply = s => { const user = s.renderScale / 100, mode = s.quality; if (user === q.user && mode === q.mode) return; const back = mode === 'auto' && q.mode !== 'auto'; q.user = user; q.mode = mode; q.tried = null; if (mode !== 'auto' || back) { q.level = ''; put(back ? ORDER[Math.min(q.top, ORDER.indexOf(guessLevel(engine.gl)))] : mode, 1, 3); } else q.resize(); };
  const floor = () => { const [W, H, k] = size(1); return Math.min(1, Math.max(0.7, Math.sqrt(3.6e5 / (W * H)) / k)); }; // never fewer than 360 000 drawn pixels (800x450): below that the forest turns to mush
  // Looks at the mean frame time of about a second and then acts once. No timer of the graphics card is asked: on some drivers (Metal) its answers are wrong by a factor of ten.
  fresh(3);
  q.tick = (dt, busy = 0, calm = true) => { // calm: nobody drives. Only then a level that plants more undergrowth is tried. The others are only tried on the road: the title screen is lighter and promises too much
    if (q.mode !== 'auto' || dt > 1.5 || document.hidden) return; if (engine.planting) q.cool = Math.max(q.cool, 3); if ((q.cool -= dt) > 0) return;
    q.time += dt; q.frames++; q.worst = Math.max(q.worst, dt); if (q.time < 1 || q.frames < 12) return;
    const pace = q.pace = (q.time - q.worst) / (q.frames - 1), steady = q.worst < pace * 1.25, i = ORDER.indexOf(q.level), t = q.tried; fresh(0); q.tried = null; // one long hitch is no slow computer
    if (pace <= Math.max(SLOW, (q.cap || 0) * 1.08)) { // fast enough: after a while try more
      q.good += 1; if (q.good < q.patience || q.cap) return; q.good = 0;
      if (q.scale < 1) { q.tried = { up: true, level: q.level, scale: q.scale }; put(q.level, Math.min(1, q.scale * 1.08), 1); }
      else if (i < q.top && pace < SPARE && !calm === !QUALITY[ORDER[i + 1]].grove) { q.tried = { up: true, level: q.level, scale: 1, top: i }; put(ORDER[i + 1], 1, 3); }
      return;
    }
    q.good = 0; q.cap = 0;
    if (t?.up) { q.patience = Math.min(240, q.patience * 3); q.top = t.top ?? q.top; return put(t.level, t.scale, 1); } // the better picture did not hold, wait longer before the next try
    if (t && pace > t.pace * 0.94 && steady) { q.cap = pace; return put(t.level, t.scale, 1); } // far fewer pixels, but the same even beat: the screen or the browser sets the pace
    if (i === 0 && q.scale <= floor() + 0.01) return;
    const want = q.scale * Math.max(0.7, Math.sqrt(GOAL / pace)), last = { pace, level: q.level, scale: q.scale };
    if (i > 0 && want < floor()) { q.top = i - 1; put(ORDER[i - 1], 1, 1.5); } else put(q.level, Math.max(floor(), want), 0.7); // the lower level draws fewer things as well. It is not left upwards again
    q.tried = last;
  };
  return q;
}
/** Quick guess from the renderer string; the control loop corrects it while driving. */
export function guessLevel(gl) {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; const mobile = /Mali|Adreno|PowerVR|Apple GPU/i.test(n) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  if (mobile || /SwiftShader|llvmpipe|Basic Render/i.test(n)) return 'low'; if (/RTX|RX (6[6-9]|[7-9])\d\d\d?|Arc/i.test(n)) return 'ultra'; if (/Apple M\d+ (Pro|Max|Ultra)/i.test(n)) return 'high'; if (/Radeon.*(7[68]0M|8[0-9]0M)|GTX 1[0-9]|RX 5|Iris|Apple M\d/i.test(n)) return 'medium'; return /Intel|UHD|Vega/i.test(n) ? 'low' : 'medium';
}
