// Shizuku, the droplet: a streamliner of the thirties with a supercharged straight eight. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.60, width: 1.76, height: 1.40, wheelbase: 2.65, zFront: 1.325, zRear: -1.325, noseZ: 2.17, tailZ: -2.44, trackFront: 1.50, trackRear: 1.32,
  wheelRadiusFront: 0.360, wheelRadiusRear: 0.360, tyreWidthFront: 0.165, tyreWidthRear: 0.165, rimRadiusFront: 0.240, rimRadiusRear: 0.240, archRadiusFront: 0.392, archRadiusRear: 0.392, groundClearance: 0.19, room: [0.028, 0.110],
  mass: 1360, cgHeight: 0.55, frontWeight: 0.49,
  // Straight eight with a supercharger, four long gears.
  drive: { engine: { size: 3.3, idle: 650, redline: 5700, curve: [[0, 110], [800, 232], [1500, 292], [2500, 326], [3500, 333], [4500, 313], [5300, 283], [5700, 254], [6300, 150]] }, gears: { ratios: [2.82, 1.74, 1.25, 0.95], final: 3.62, launch: 2900, upTime: 0.42, downTime: 0.34 }, drag: 1.10, downforce: 0, grip: 0.87, soft: 0.68, travel: 1.15 },
  bonnet: [0, 1.20, 0.46], pipes: [[-0.330, 0.232, -2.31]], flames: 0,
  running: { disc: [0.150, 0.150], white: true, drum: true }, cabin: { style: 'classic', dash: 'wood', eye: [0, 0.02, 0.11], at: [0, 0.165, -0.150], scale: [0.785, 0.915, 0.92] }, lamp: [0.47, 0.62, 1.92],
  colours: { chrome: 0xd3d4d6, paint: '#0f3b49', flake: '#3f8f9d', metal: 0.35, paint2: '#a9c4c6', flake2: '#e8f6f6', metal2: 0.25, rim: '#c9d2d2', hide: 0x8a5a33, thread: 0xe0cda8, cloth: 0x33241a, caliper: 0x2c2c2e },
};
