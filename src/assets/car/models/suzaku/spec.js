// Suzaku, the vermilion bird that guards the south: a vision with sixteen cylinders under an endless bonnet and a fan of light for a tail. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 5.46, width: 2.08, height: 1.12, wheelbase: 3.06, zFront: 1.53, zRear: -1.53, noseZ: 2.58, tailZ: -2.88, trackFront: 1.725, trackRear: 1.705,
  wheelRadiusFront: 0.390, wheelRadiusRear: 0.410, tyreWidthFront: 0.275, tyreWidthRear: 0.345, rimRadiusFront: 0.322, rimRadiusRear: 0.342, archRadiusFront: 0.417, archRadiusRear: 0.437, groundClearance: 0.090,
  mass: 1580, cgHeight: 0.40, frontWeight: 0.47,
  // V16 of eight litres with four turbos. The torque ends before the red line, so that she reaches her top speed without hanging in the limiter.
  drive: { engine: { size: 8.0, idle: 850, redline: 9000, inertia: 0.17, turbo: { share: 0.24, from: 2000, full: 4000, lag: 0.20 }, curve: [[0, 900], [1000, 1400], [2000, 1900], [3200, 2160], [6000, 2160], [7000, 2080], [8000, 1870], [8500, 1570], [8900, 1000], [9200, 400], [9600, 100]] }, gears: { ratios: [3.30, 2.48, 1.96, 1.59, 1.32, 1.115, 0.958, 0.826], final: 3.36, reverse: 1.6, front: 0.30, vector: true, launch: 4000, upTime: 0.06, downTime: 0.09, centreLock: 0.4 }, drag: 0.72, downforce: 1.3, balance: 0.42, grip: 1.14, traction: 0.75, level: 1, aids: { tractionTurn: [1.6, 0.7], tractionDrift: 2.6 } },
  bonnet: [0, 0.96, 0.62], pipes: [[-0.219, 0.466, -2.49], [-0.077, 0.475, -2.49], [0.077, 0.475, -2.49], [0.219, 0.466, -2.49]], flames: 1.3,
  running: { disc: [0.210, 0.205] }, cabin: { style: 'vision', at: [0, 0.055, -0.500], scale: [0.830, 0.885, 0.95] }, lamp: [0.78, 0.50, 2.20],
  colours: { paint: '#c41608', flake: '#ff7228', metal: 0.62, paint2: '#120507', flake2: '#7a2a1a', metal2: 0.35, rim: '#c39a52', hide: 0xd8c4a0, trim: 0x241a18, thread: 0xe0b060, caliper: 0xc9964a, glow: '#ff8a2a' },
};
