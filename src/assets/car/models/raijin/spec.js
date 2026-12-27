// Raijin, god of thunder: a hybrid hypercar, V8 with two turbos and three electric motors. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.62, width: 2.03, height: 1.11, wheelbase: 2.70, zFront: 1.35, zRear: -1.35, noseZ: 2.20, tailZ: -2.42, trackFront: 1.690, trackRear: 1.660,
  wheelRadiusFront: 0.345, wheelRadiusRear: 0.362, tyreWidthFront: 0.265, tyreWidthRear: 0.335, rimRadiusFront: 0.258, rimRadiusRear: 0.268, archRadiusFront: 0.372, archRadiusRear: 0.392, groundClearance: 0.09,
  mass: 1450, cgHeight: 0.38, frontWeight: 0.42,
  // V8 with two turbos behind the seats, two electric motors in front and one on the crank, which fill the hole before the boost comes.
  drive: { engine: { size: 5.0, idle: 1000, redline: 8800, inertia: 0.13, turbo: { share: 0.20, from: 1800, full: 3600, lag: 0.16 }, curve: [[0, 900], [1000, 1310], [2000, 1500], [5000, 1500], [6000, 1402], [7000, 1258], [8200, 1086], [8800, 930], [9400, 560]] }, gears: { ratios: [3.25, 2.34, 1.80, 1.45, 1.20, 1.01, 0.86, 0.73], final: 3.77, reverse: 1.6, front: 0.35, vector: true, launch: 4200, upTime: 0.05, downTime: 0.08, centreLock: 0.4 }, drag: 0.91, downforce: 2.5, balance: 0.41, grip: 1.16, traction: 0.75, aids: { tractionTurn: [1.6, 0.7], tractionDrift: 2.6 } },
  bonnet: [0, 0.86, 1.06], pipes: [[-0.060, 0.606, -2.35], [0.060, 0.606, -2.35]], flames: 1.4,
  running: { disc: [0.198, 0.196] }, cabin: { eye: [0, 0.005, 0.08], at: [0, 0.006, 0.195], scale: [0.830, 0.885, 0.92] }, lamp: [0.76, 0.64, 1.86],
  colours: { paint: '#38186e', flake: '#8a5cff', metal: 0.75, paint2: '#c9a24a', rim: '#8f8d96', hide: 0x35214f, thread: 0xa98aff, caliper: 0x6a3fd0, glow: '#b9a2ff' },
};
