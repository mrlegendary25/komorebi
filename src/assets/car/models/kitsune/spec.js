// Kitsune, the fox: a short rally car of the eighties, turbo and four driven wheels. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 3.88, width: 1.87, height: 1.33, wheelbase: 2.42, zFront: 1.21, zRear: -1.21, noseZ: 1.88, tailZ: -2.00, trackFront: 1.565, trackRear: 1.575,
  wheelRadiusFront: 0.318, wheelRadiusRear: 0.318, tyreWidthFront: 0.235, tyreWidthRear: 0.245, rimRadiusFront: 0.214, rimRadiusRear: 0.214, archRadiusFront: 0.362, archRadiusRear: 0.360, groundClearance: 0.17, room: [0.090, 0.140],
  mass: 1110, cgHeight: 0.47, frontWeight: 0.51,
  // Five cylinders and one very large turbo.
  drive: { engine: { size: 2.4, idle: 1100, redline: 8200, turbo: { share: 0.55, from: 2500, full: 4200, lag: 0.22, fall: 0.6 }, curve: [[0, 70], [1000, 150], [2000, 245], [3000, 370], [4000, 505], [5000, 592], [6000, 592], [7000, 537], [7600, 498], [8200, 436], [8800, 290]] }, gears: { ratios: [3.50, 2.36, 1.77, 1.37, 1.10, 0.90], final: 4.55, front: 0.42, loose: 1, launch: 5200, bite: 2500, upTime: 0.13, downTime: 0.14, centreLock: 0.30, diffLock: 0.45 }, drag: 0.98, downforce: 1.05, balance: 0.38, grip: 1.03, rear: 0.94, traction: 0.70, aids: { tractionTurn: [2.2, 1.5], tractionDrift: 3.0 }, soft: 0.80, travel: 1.35 },
  bonnet: [0, 1.02, 0.88], pipes: [[-0.430, 0.292, -1.97]], flames: 1.5,
  running: { disc: [0.155, 0.155] }, cabin: { at: [0, 0.065, -0.045], scale: [0.945, 0.955, 0.97] }, lamp: [0.58, 0.60, 1.86],
  colours: { paint: '#e9e6de', flake: '#ffffff', metal: 0, paint2: '#c8230f', rim: '#ece9e1', rimMetal: 0.0, hide: 0x7d150d, thread: 0xd8d0c0, caliper: 0xb01c0c },
};
