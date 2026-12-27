// Everything the player can choose. The game imports these lists too, so ids and colours have one home.
// Colours are sRGB hex. `flake` is the tint of the metallic flakes, `metal` how strong they show (0..1).

import { CARS, carOf } from './cars.js';
export { CARS, carOf, barsOf } from './cars.js';

export const PAINTS = [
  { id: 'indigo', name: 'Indigo Blue', text: 'Deep dyed, like old workwear', srgb: '#1b2d4c', flake: '#5f82b8', metal: 0.5 },
  { id: 'tusche', name: 'Ink Black', text: 'Almost black, a cool grey in the light', srgb: '#101315', flake: '#4b5156', metal: 0.6 },
  { id: 'kiefer', name: 'Pine Green', text: 'Dark as the undergrowth after rain', srgb: '#1d3a2c', flake: '#6d9a72', metal: 0.5 },
  { id: 'torii', name: 'Torii Red', text: 'The red of the gates at the forest shrine', srgb: '#b32c17', flake: '#ff8a52', metal: 0.2 },
  { id: 'kastanie', name: 'Chestnut Brown', text: 'Warm and rich, made for autumn', srgb: '#472519', flake: '#b0714a', metal: 0.5 },
  { id: 'ginkgo', name: 'Ginkgo Yellow', text: 'Autumn leaves in their best week', srgb: '#c4942a', flake: '#ffd77a', metal: 0.3 },
  { id: 'nebel', name: 'Mist Silver', text: 'Cool silver that takes on any mood', srgb: '#8d9595', flake: '#e4ecec', metal: 0.8 },
  { id: 'schnee', name: 'Snow White', text: 'Clear, with a fine pearl', srgb: '#dcdcd6', flake: '#ffffff', metal: 0.15 },
];

export const RIMS = [
  { id: 'bronze', name: 'Bronze', srgb: '#7d5a35' },
  { id: 'graphit', name: 'Graphite', srgb: '#75797c' },
  { id: 'schwarz', name: 'Black', srgb: '#111314' },
  { id: 'silber', name: 'Silver', srgb: '#b4b9bb' },
  { id: 'gold', name: 'Matte Gold', srgb: '#a98a4c' },
];

export const CONDITIONS = [
  { id: 'sun', name: 'Komorebi', text: 'Sunlight falling through the leaves', clock: '15:20' },
  { id: 'overcast', name: 'Overcast', text: 'Soft light, dry ground', clock: '16:40' },
  { id: 'golden', name: 'Golden Hour', text: 'Low sun, long beams between the trunks', clock: '18:05' },
  { id: 'mist', name: 'Morning Mist', text: 'Short sight, damp ground', clock: '06:20' },
  { id: 'rain', name: 'Rain', text: 'Wet ground, little grip, brake early', clock: '14:15' },
  { id: 'moon', name: 'Moonlit Night', text: 'Only headlights, lanterns and the moon', clock: '23:30' },
];

export const MODES = {
  free: { name: 'Free Drive', text: 'Every lane open, no clock' },
  endless: { name: 'Endless Drive', text: 'One lane that never ends, nothing to win' },
  time: { name: 'Time Trial', text: 'Four sectors, one best time' },
  drift: { name: 'Drift', text: 'Sideways through the leaves, points for angle and length' },
};

/** Colours of one car: first the one it left the workshop with, then those that all cars share. */
export const paintsOf = id => { const own = carOf(id).paint; return own ? [own, ...PAINTS] : PAINTS; };
export const rimsOf = id => { const own = carOf(id).rim; return own ? [own, ...RIMS] : RIMS; };
/** The garage as it is stored: { car: id, looks: { [car]: { paint, rim } } }. The first version knew one car and kept its colours directly. */
export function readGarage(saved) {
  const looks = { ...saved?.looks }; if (saved?.paint && !looks.hayate) looks.hayate = { paint: saved.paint, rim: saved.rim };
  return { car: CARS.some(c => c.id === saved?.car) ? saved.car : CARS[0].id, looks };
}
/** What a car wears right now: { paint, rim } as entries of the lists above. */
export function lookOf(garage, id = garage.car) { const l = garage.looks[id] || {}, P = paintsOf(id), Q = rimsOf(id); return { paint: P.find(p => p.id === l.paint) || P[0], rim: Q.find(p => p.id === l.rim) || Q[0] }; }
/** Medal times of a route for one car: a slow car gets more time, a very fast one hardly less, because the lanes are narrow for everybody. */
export const timesFor = (times, car) => {
  if (times.run) { const t = times.run[car]; return { gold: Math.round(t * 1.05), silver: Math.round(t * 1.12), bronze: Math.round(t * 1.25) }; } // the Thunder Straight: only speed counts, so every car is measured against its own best run
  const k = Math.max(0.95, carOf(car).facts.pace); return Object.fromEntries(Object.entries(times).map(([m, t]) => [m, Math.round(t * k)]));
};
/** Best runs are kept per car. The Hayate keeps the names from the time when it was the only one. */
export const bestsKey = car => (car === 'hayate' ? 'bests' : 'bests:' + car);
export const ghostKey = (car, route) => (car === 'hayate' ? 'ghost:' + route : `ghost:${car}:${route}`);

export const MEDALS = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };

/** Defaults for the settings object. Percent values are 0..100, renderScale 50..100. */
export const SETTINGS = {
  version: 2, quality: 'auto', renderScale: 100, motionBlur: 70,
  cameraDistance: 'mid', cameraShake: 50,
  volumeEngine: 80, volumeForest: 70, volumeMusic: 40,
  steerHelp: 'light', gears: 'auto', units: 'kmh', language: 'en',
};

export const QUALITY = [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra'], ['max', 'Max']];

// `keys` marks tips about keys, they are not shown on touch devices.
export const TIPS = [
  'The handbrake frees the tail. Then get on the throttle and countersteer.',
  'Leaves are more slippery than dirt. Look for the bright track in the middle.',
  'Twelve stone lanterns stand in the forest. Some are easiest to spot on a moonlit night.',
  'Lift just before the apex and the car turns in by itself.',
  { keys: true, text: 'Press F to stop time and take a photo.' },
  { keys: true, text: 'Press H to hide the display and see nothing but forest.' },
  'A drift chain continues if you are sideways again within three seconds.',
];

export const PHOTO = { fov: 45, focus: 5, aperture: 2.8, exposure: 0, tilt: 0 };
