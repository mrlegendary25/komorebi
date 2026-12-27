// Fewer triangles for the car on the road. From the chase camera a wheel is a hundred pixels high, but its model has almost thirty thousand triangles: most of them would be smaller than a pixel.
// Edges are collapsed one by one, cheapest first in rising steps, as long as the surface stays about `error` metres close to the model (quadric error metric, Garland and Heckbert).
// A corner only ever moves onto another corner, so every normal and every part number of the result is one of the model.

/**
 * mesh: { position, normal: Float32Array (3 per corner), part: Uint8Array (1 per corner), index }. -> Uint32Array, the new index. The corners themselves stay as they are.
 * error(part): mean distance to the model in metres. turn(part): largest angle in radians by which a normal may jump, small for lacquer, whose mirror image shows every kink. null: only the outline counts, as for shadows.
 * fold: cosine of the largest angle by which a triangle may tilt in one step.
 */
export function simplify({ position: P, normal: N, part, index }, { error = () => 1e-3, turn = () => 0.6, fold = 0.8 } = {}) {
  const corners = P.length / 3, grid = 1 / 2e-5, spot = new Int32Array(corners), at = new Map(); let count = 0; // corners at the same place are one point of the surface
  for (let i = 0; i < corners; i++) { const k = `${Math.round(P[i * 3] * grid)},${Math.round(P[i * 3 + 1] * grid)},${Math.round(P[i * 3 + 2] * grid)}`; let s = at.get(k); if (s === undefined) at.set(k, s = count++); spot[i] = s; } at.clear();
  const X = new Float64Array(count * 3); for (let i = 0; i < corners; i++) X.set(P.subarray(i * 3, i * 3 + 3), spot[i] * 3);
  const T = Uint32Array.from(index), tris = T.length / 3, dead = new Uint8Array(tris), Q = new Float64Array(count * 11), face = new Float64Array(tris * 3);
  const plane = (t, out) => { const a = spot[T[t * 3]] * 3, b = spot[T[t * 3 + 1]] * 3, c = spot[T[t * 3 + 2]] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-14) return false; out[0] = x / l; out[1] = y / l; out[2] = z / l; return true; };
  const add = (s, a, b, c, d, w) => { const o = s * 11; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; Q[o + 10] += w; };
  const cost = (s, to) => { const o = s * 11, x = X[to * 3], y = X[to * 3 + 1], z = X[to * 3 + 2]; return (Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]) / (Q[o + 10] || 1); }; // mean of the squared distances to all planes that have been merged into this point
  const reach = new Float64Array(count).fill(1e9), allowed = Array.from({ length: 256 }, (_, p) => error(p)); for (let i = 0; i < corners; i++) reach[spot[i]] = Math.min(reach[spot[i]], allowed[part[i]]); // the strictest part at a point decides
  const n = [0, 0, 0], open = new Map(), edge = (a, b) => (a < b ? a * count + b : b * count + a), cosTurn = turn && Array.from({ length: 256 }, (_, p) => Math.cos(turn(p)));
  for (let t = 0; t < tris; t++) {
    const s = [spot[T[t * 3]], spot[T[t * 3 + 1]], spot[T[t * 3 + 2]]]; if (s[0] === s[1] || s[1] === s[2] || s[0] === s[2] || !plane(t, n)) { dead[t] = 1; continue; } face.set(n, t * 3);
    const d = -(n[0] * X[s[0] * 3] + n[1] * X[s[0] * 3 + 1] + n[2] * X[s[0] * 3 + 2]); for (const v of s) add(v, n[0], n[1], n[2], d, 1);
    for (let k = 0; k < 3; k++) { const e = edge(s[k], s[(k + 1) % 3]), o = open.get(e); if (o === undefined) open.set(e, t * 4 + k); else open.set(e, -1); } // an edge with one triangle is a border
  }
  for (const [e, o] of open) { if (o < 0) continue; const t = o >> 2, b = e % count, a = (e - b) / count, ex = X[b * 3] - X[a * 3], ey = X[b * 3 + 1] - X[a * 3 + 1], ez = X[b * 3 + 2] - X[a * 3 + 2], [x, y, z] = [face[t * 3], face[t * 3 + 1], face[t * 3 + 2]]; let px = ey * z - ez * y, py = ez * x - ex * z, pz = ex * y - ey * x; const l = Math.hypot(px, py, pz) || 1; px /= l; py /= l; pz /= l; const d = -(px * X[a * 3] + py * X[a * 3 + 1] + pz * X[a * 3 + 2]); add(a, px, py, pz, d, 4); add(b, px, py, pz, d, 4); } // borders hold their line
  open.clear();
  // triangles around every point, as linked lists that are joined when two points become one
  const head = new Int32Array(count).fill(-1), next = new Int32Array(tris * 3).fill(-1), tail = new Int32Array(count).fill(-1); for (let c = 0; c < tris * 3; c++) { if (dead[(c / 3) | 0]) continue; const s = spot[T[c]]; if (head[s] < 0) head[s] = c; else next[tail[s]] = c; tail[s] = c; }
  const where = spot.slice(), busy = new Uint32Array(count); let pass = 0, left = 0; for (let t = 0; t < tris; t++) left += dead[t] ? 0 : 1; // where: point that a corner belongs to now
  const target = new Int32Array(4096), hit = new Int32Array(4096);
  /** Moves point a onto point b if that keeps the surface. */
  const collapse = (a, b, share) => {
    if (cost(a, b) > (Math.min(reach[a], reach[b]) * share) ** 2) return false; let m = 0;
    for (let c = head[a]; c >= 0; c = next[c]) {
      const t = (c / 3) | 0; if (dead[t]) continue; const k = c - t * 3, c1 = T[t * 3 + (k + 1) % 3], c2 = T[t * 3 + (k + 2) % 3], p1 = where[c1], p2 = where[c2]; if (m >= 4096) return false; hit[m] = c;
      if (p1 === b || p2 === b) { target[m++] = -1; continue; } // this one vanishes
      const ux = X[p1 * 3] - X[b * 3], uy = X[p1 * 3 + 1] - X[b * 3 + 1], uz = X[p1 * 3 + 2] - X[b * 3 + 2], vx = X[p2 * 3] - X[b * 3], vy = X[p2 * 3 + 1] - X[b * 3 + 1], vz = X[p2 * 3 + 2] - X[b * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z), long = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz);
      if (l < long * 0.008 || (x * face[t * 3] + y * face[t * 3 + 1] + z * face[t * 3 + 2]) < l * fold) return false; // would turn over or become a needle
      const old = T[c]; if (!turn) { target[m++] = T[head[b]]; continue; } let best = -1, bd = cosTurn[part[old]]; for (let q = head[b]; q >= 0; q = next[q]) { const o = T[q]; if (dead[(q / 3) | 0] || part[o] !== part[old]) continue; const d = N[o * 3] * N[old * 3] + N[o * 3 + 1] * N[old * 3 + 1] + N[o * 3 + 2] * N[old * 3 + 2]; if (d > bd) { bd = d; best = o; } } if (best < 0) return false; // no corner with a fitting normal
      target[m++] = best;
    }
    for (let i = 0; i < m; i++) { const c = hit[i], t = (c / 3) | 0; if (target[i] < 0) { dead[t] = 1; left--; } else { T[c] = target[i]; where[T[c]] = b; } }
    for (let i = 0; i < m; i++) if (target[i] >= 0) { const t = (hit[i] / 3) | 0; if (plane2(t, n)) face.set(n, t * 3); }
    for (let i = 0; i < 11; i++) Q[b * 11 + i] += Q[a * 11 + i]; reach[b] = Math.min(reach[a], reach[b]); if (head[a] >= 0) { if (head[b] < 0) head[b] = head[a]; else next[tail[b]] = head[a]; tail[b] = tail[a]; head[a] = -1; } return true;
  };
  const plane2 = (t, out) => { const a = where[T[t * 3]] * 3, b = where[T[t * 3 + 1]] * 3, c = where[T[t * 3 + 2]] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-14) return false; out[0] = x / l; out[1] = y / l; out[2] = z / l; return true; };
  for (let round = 0; round < 30; round++) {
    const share = Math.min(1, 0.02 * 1.4 ** round); pass++; let moved = 0;
    for (let t = 0; t < tris; t++) {
      if (dead[t]) continue;
      for (let k = 0; k < 3; k++) {
        const a = where[T[t * 3 + k]], b = where[T[t * 3 + (k + 1) % 3]]; if (busy[a] === pass || busy[b] === pass) continue; const ab = cost(a, b), ba = cost(b, a);
        if (ab <= ba ? collapse(a, b, share) || collapse(b, a, share) : collapse(b, a, share) || collapse(a, b, share)) { moved++; const keep = head[a] < 0 ? b : a; for (let c = head[keep]; c >= 0; c = next[c]) if (!dead[(c / 3) | 0]) { const u = ((c / 3) | 0) * 3; busy[where[T[u]]] = busy[where[T[u + 1]]] = busy[where[T[u + 2]]] = pass; } break; }
      }
    }
    if (share === 1 && moved < left * 0.004) break;
  }
  const out = new Uint32Array(left * 3); let o = 0; for (let t = 0; t < tris; t++) if (!dead[t]) { out[o++] = T[t * 3]; out[o++] = T[t * 3 + 1]; out[o++] = T[t * 3 + 2]; } return out;
}
