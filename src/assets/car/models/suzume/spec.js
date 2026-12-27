// Suzume, the sparrow: a very small open two-seater. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 3.55, width: 1.47, height: 1.05, wheelbase: 2.08, zFront: 1.04, zRear: -1.04, noseZ: 1.74, tailZ: -1.81, trackFront: 1.235, trackRear: 1.245,
  wheelRadiusFront: 0.285, wheelRadiusRear: 0.285, tyreWidthFront: 0.165, tyreWidthRear: 0.168, rimRadiusFront: 0.190, rimRadiusRear: 0.190, archRadiusFront: 0.313, archRadiusRear: 0.311, groundClearance: 0.125, room: [0.034, 0.066],
  mass: 690, cgHeight: 0.43, frontWeight: 0.50,
  // Four cylinders, two overhead camshafts, hardly anything to pull.
  drive: { engine: { size: 1.6, idle: 900, redline: 7200, curve: [[0, 40], [1000, 96], [2000, 121], [3000, 139], [4000, 149], [5000, 151], [6000, 143], [6800, 131], [7200, 119], [7800, 70]] }, gears: { ratios: [3.25, 2.08, 1.48, 1.14, 0.93], final: 4.05, launch: 3700, upTime: 0.30, downTime: 0.24 }, drag: 0.80, downforce: 0.05, grip: 0.93, soft: 0.85 },
  bonnet: [0, 0.92, 0.46], pipes: [[0.345, 0.232, -1.74]], flames: 0.15,
  running: { disc: [0.120, 0.120] }, cabin: { style: 'classic', at: [0, 0.008, -0.02], scale: [0.815, 0.855, 0.86] }, lamp: [0.49, 0.57, 1.66],
  colours: { chrome: 0xd3d4d6, paint: '#9dbfa6', flake: '#cfe6cf', metal: 0, paint2: '#f1ead8', rim: '#d4d4cf', hide: 0x9a5f2e, thread: 0xe8d3ab, cloth: 0x5d4a35, caliper: 0x3a3a3c },
};
