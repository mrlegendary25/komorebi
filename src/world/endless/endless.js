// The endless drive: a lane that never ends, with the forest growing ahead of the car and forgotten behind it (stream.js).
import { CELL, CHUNK, createLand, growChunk, SPAN } from './chunk.js';
import { createRoad } from './road.js';
import { RADIUS } from './stream.js';

const START = { x: 0, z: 1024 }; // far from the places of the hand-made world that shaders know by their coordinates (layout/mapleway.js)
const FAR_OUT = 8192; // metres until the origin moves, see rebase()

/** kit: { stream, palette, fixed: objects that only belong to the hand-made world } */
export function createEndless(engine, { stream, palette, fixed }) {
  const last = { ...START }, { heightAt, normalAt, surfaceAt, collide } = stream; let land, road, country, on = false, busy = false;

  function build(seed) {
    land = createLand(seed); road = createRoad(seed, land.base, START);
    country = { offset: -CELL / 2, has: () => true, ahead: z => road.reach(z), grow: (cx, cz, maps) => growChunk(cx, cz, { land, road, maps, palette }) };
  }
  return {
    heightAt, terrainAt: heightAt, normalAt, surfaceAt, collide,
    nearestRoad(x, z) { const i = road.nearest(x, z), dist = Math.hypot(road.x[i] - x, road.z[i] - z); return { road, index: i, s: i, dist, edge: dist - road.width[i] / 2 }; },
    get on() { return on; }, get busy() { return busy; }, get road() { return road; }, squares: stream.squares, stats: () => ({ squares: stream.squares.size, dark: stream.waiting, busy: stream.busy }),
    /** Shows the endless forest and waits until everything in sight has grown. */
    async enter(seed = 7) {
      if (!road) build(seed); if (on) return; on = busy = true; for (const o of fixed) o.removeFromParent();
      stream.use(country); Object.assign(stream.focus, last); stream.show(); await stream.fill(); busy = false;
    },
    /** Back to the hand-made world. The weather has to be set again afterwards, its sunlight is as old as the last visit. */
    leave() { if (!on) return; on = false; Object.assign(last, stream.focus); for (const o of fixed) engine.scene.add(o); stream.hide(); },
    /** Where a drive starts, or the closest place on the lane, in the direction closest to `heading`. */
    pose(x, z, heading = 0) { road.reach(z + CHUNK); const i = road.nearest(x, z), h = Math.atan2(road.tx[i], road.tz[i]); return { x: road.x[i], z: road.z[i], heading: Math.cos(h - heading) >= 0 ? h : h + Math.PI }; },
    start: START,
    /** Where the last drive ended, the next one goes on there. */
    get last() { return on ? stream.focus : last; },
    /** Every frame. The forest grows around a place somewhat ahead of the car. */
    update(x, z, vx, vz) {
      if (!on || busy) return; const v = Math.hypot(vx, vz), lead = Math.min(70, v * 2.5) / Math.max(v, 1); stream.focus.x = x + vx * lead; stream.focus.z = z + vz * lead;
      stream.forget(); const next = stream.missing(), close = next && stream.away(...next) < RADIUS - 100; if (stream.grow(close ? 5 : 1.5) !== 'done') stream.light(); // light and uploads take turns, together they could be felt
    },
    /** Numbers on the graphics card get coarse far from the origin. True when it is time to move it, best while the picture is black. */
    get farOut() { return on && !busy && Math.hypot(stream.focus.x - START.x, stream.focus.z - START.z) > FAR_OUT; },
    /** Moves the origin by whole periods of the maps, so that these stay as they are. -> what was taken off every position */
    rebase() {
      const dx = Math.round((stream.focus.x - START.x) / SPAN) * SPAN, dz = Math.round((stream.focus.z - START.z) / SPAN) * SPAN;
      stream.finish(); road.shift(dx, dz); land.move(dx, dz); stream.shift(dx, dz); stream.ground(); engine.shadows.force = true; engine.probe.warm = 0; return { dx, dz };
    },
  };
}
