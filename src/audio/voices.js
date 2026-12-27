// How the engines of the garage are built, for the pipe model in dsp/engine.js. What is missing here is taken from the V12 of the Hayate, see V12 there.
const even = n => Array.from({ length: n }, (_, k) => k * 720 / n), turn = n => Array.from({ length: n }, (_, k) => k & 1), one = n => new Array(n).fill(0);
// Pipes of one engine are never quite equal: a little scatter around the length gives every firing its own colour.
const around = (n, length, scatter) => Array.from({ length: n }, (_, k) => +(length * (1 + scatter * Math.sin(k * 2.4 + 0.7))).toFixed(4));

export const VOICES = {
  hayate: {},
  // Flat six, two short manifolds, one small silencer. Raspy, with the whirr of its cooling fan.
  tsubame: { redline: 8000, fire: even(6), bank: turn(6), group: [0, 2, 0, 2, 0, 2], strength: [1.06, 0.95, 0.98, 1.05, 0.94, 1.02], primary: around(6, 0.71, 0.05), secondary: [0.50, 0.50, 0.53, 0.50], main: [1.15, 1.32], chamber: [0.30, 0.34], tail: [0.42, 0.39], runner: [0.25, 0.27], duct: [0.48, 0.55], open: 0.25, steep: 1.15, pulse: 1.35, intake: 1.3, mech: 1.7, fan: 1, pops: 0.8, gain: -2, roar: 2.2 },
  // Small V12 behind four long tail pipes, six carburettors under the bonnet: more breath than bark.
  shirasagi: { redline: 8000, primary: around(12, 0.62, 0.035), secondary: [0.50, 0.53, 0.51, 0.545], main: [2.45, 2.60], chamber: [0.50, 0.56], tail: [0.70, 0.65], runner: [0.23, 0.25], duct: [0.34, 0.38], open: 0.12, flap: 0.85, steep: 0.8, pulse: 0.72, intake: 1.7, mech: 1.9, gears: 1.4, pops: 0.45, gain: 3.5, roar: 4 },
  // Four cylinders, two carburettors, one thin pipe.
  suzume: { redline: 7200, fire: even(4), bank: one(4), group: [0, 1, 0, 1], strength: [1.05, 0.95, 1.00, 1.02], primary: around(4, 0.62, 0.05), secondary: [0.55, 0.60, 0.55, 0.60], main: [2.30, 2.30], chamber: [0.44, 0.44], tail: [0.58, 0.58], runner: [0.24, 0.26], duct: [0.30, 0.33], open: 0.15, steep: 0.75, pulse: 1.3, intake: 1.7, mech: 1.7, gears: 1.6, pops: 0.35, gain: -4.8, roar: 4.2 },
  // Big old V12 with short, wide pipes.
  yaiba: { redline: 8000, primary: around(12, 0.90, 0.04), secondary: [0.60, 0.66, 0.61, 0.68], main: [1.55, 1.72], chamber: [0.42, 0.48], tail: [0.44, 0.40], runner: [0.27, 0.29], duct: [0.42, 0.47], open: 0.25, steep: 1.05, pulse: 1.0, intake: 1.5, mech: 1.6, gears: 1.8, pops: 1.1, gain: 1.5, roar: 0.5 },
  // Five cylinders fire off the beat into one big turbine. Whistle, chatter when the foot lifts, straight cut gears.
  kitsune: { redline: 8200, fire: even(5), bank: one(5), group: one(5), strength: [1.12, 0.90, 1.07, 0.88, 1.03], primary: around(5, 0.55, 0.08), secondary: [0.50, 0.50, 0.50, 0.50], main: [1.30, 1.30], chamber: [0.22, 0.22], tail: [0.36, 0.36], open: 0.7, choke: 0.62, steep: 1.2, pulse: 1.6, intake: 0.8, mech: 1.4, gears: 3.6, pops: 2.2, turbo: 1, flutter: 1, gain: -4, roar: 3 },
  // Straight eight, long pipes, a big silencer and the song of a gear-driven supercharger.
  shizuku: { redline: 5700, fire: even(8), bank: one(8), group: [0, 1, 0, 1, 1, 0, 1, 0], strength: [1.03, 0.97, 1.02, 0.96, 1.04, 0.98, 1.00, 1.01], primary: around(8, 0.58, 0.05), secondary: [0.72, 0.90, 0.72, 0.90], main: [3.00, 3.00], chamber: [0.85, 0.85], tail: [1.05, 1.05], runner: [0.34, 0.37], duct: [0.60, 0.66], open: 0, flap: 0.45, steep: 0.35, pulse: 1.15, intake: 0.9, mech: 2.1, gears: 2.2, pops: 0, blower: 10.4, blowerGain: 1, gain: -1.7, roar: 4.6 },
  // Racing V12: megaphones instead of a silencer, twelve open trumpets.
  arashi: { redline: 8700, primary: around(12, 0.74, 0.03), secondary: [0.49, 0.505, 0.495, 0.515], main: [0.92, 1.02], chamber: [0.20, 0.22], tail: [0.50, 0.46], runner: [0.17, 0.18], duct: [0.12, 0.13], open: 0.95, steep: 1.5, pulse: 0.9, intake: 2.2, mech: 1.9, gears: 3.0, pops: 1.7, gain: 2.7, roar: 1.5 },
  // V8 with a crossed crankshaft: both sides fire unevenly, which is the roll of thunder. Two turbines and the electric motors on top.
  raijin: { redline: 8800, fire: even(8), bank: [0, 1, 1, 0, 1, 0, 0, 1], group: [0, 2, 2, 0, 2, 0, 0, 2], strength: [1.08, 0.96, 1.02, 0.94, 1.06, 0.98, 1.03, 0.93], primary: around(8, 0.54, 0.06), secondary: [0.50, 0.50, 0.53, 0.50], main: [1.50, 1.64], chamber: [0.28, 0.31], tail: [0.40, 0.37], open: 0.5, choke: 0.8, steep: 1.3, pulse: 1.5, intake: 0.7, mech: 1.0, pops: 1.5, turbo: 0.7, motor: 1, gain: -3.2 },
  hotaru: { redline: 11500, electric: 1, gain: -6, roar: 2.5 },
  // V16 with four turbines: two eights that share a crank. A firing every 45 degrees makes it scream an octave above the others, the uneven collectors keep the growl of the eights below it.
  suzaku: { redline: 9000, fire: even(16), bank: turn(16), group: [0, 2, 1, 3, 0, 3, 1, 2, 0, 2, 1, 3, 0, 3, 1, 2], strength: [1.10, 1.04, 0.92, 0.97, 1.05, 0.94, 0.96, 1.07, 1.02, 0.95, 0.90, 1.05, 1.08, 0.98, 0.94, 1.03], primary: around(16, 0.66, 0.05), secondary: [0.50, 0.54, 0.52, 0.56], main: [1.28, 1.42], chamber: [0.25, 0.28], tail: [0.44, 0.40], runner: [0.23, 0.25], duct: [0.38, 0.43], open: 0.65, choke: 0.85, steep: 1.45, pulse: 1.0, intake: 1.2, mech: 1.2, gears: 1.4, pops: 1.8, turbo: 0.9, gain: -1.6 },
  // Four motors, and a gas turbine that feeds them.
  kaguya: { redline: 11500, electric: 1, jet: 1, gain: -6.5, roar: 2 },
};
