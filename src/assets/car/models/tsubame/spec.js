// Tsubame, the swallow: small rear-engined coupe with a flat six. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.12, width: 1.80, height: 1.27, wheelbase: 2.28, zFront: 1.14, zRear: -1.14, noseZ: 2.04, tailZ: -2.08, trackFront: 1.52, trackRear: 1.55,
  wheelRadiusFront: 0.318, wheelRadiusRear: 0.328, tyreWidthFront: 0.215, tyreWidthRear: 0.265, rimRadiusFront: 0.214, rimRadiusRear: 0.216, archRadiusFront: 0.347, archRadiusRear: 0.360, groundClearance: 0.13,
  mass: 1190, cgHeight: 0.45, frontWeight: 0.40,
  // Air-cooled flat six behind the rear axle.
  drive: { engine: { size: 3.8, idle: 900, redline: 8000, curve: [[0, 90], [1000, 215], [2000, 292], [3000, 338], [4000, 368], [5000, 386], [6000, 384], [7000, 361], [7600, 339], [8000, 310], [8600, 220]] }, gears: { ratios: [3.10, 2.05, 1.53, 1.21, 1.00, 0.84], final: 4.05, launch: 4300, upTime: 0.20, downTime: 0.20 }, drag: 0.72, downforce: 0.45, grip: 1.0 },
  bonnet: [0, 1.03, 0.74], pipes: [[0.052, 0.262, -2.06], [-0.052, 0.262, -2.06]], flames: 0.6,
  running: { disc: [0.150, 0.150] },
  cabin: { at: [0, 0.025, 0.20], scale: [0.90, 1.0, 0.97] }, // where the seats, the dashboard and the driver sit, compared with the Hayate
  lamp: [0.61, 0.64, 1.90],
  colours: { chrome: 0xd3d4d6, paint: '#c2451f', flake: '#ff8a4a', paint2: '#e6e0d2', metal: 0.05, rim: '#c9c9c6', hide: 0x6b4a30 },
};
