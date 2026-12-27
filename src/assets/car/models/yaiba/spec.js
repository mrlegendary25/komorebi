// Yaiba, the blade: a wedge of the seventies with a V12 behind the seats. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.14, width: 1.90, height: 1.07, wheelbase: 2.45, zFront: 1.225, zRear: -1.225, noseZ: 2.07, tailZ: -2.07, trackFront: 1.50, trackRear: 1.535,
  wheelRadiusFront: 0.305, wheelRadiusRear: 0.330, tyreWidthFront: 0.215, tyreWidthRear: 0.300, rimRadiusFront: 0.200, rimRadiusRear: 0.205, archRadiusFront: 0.342, archRadiusRear: 0.368, groundClearance: 0.12, room: [0.075, 0.110],
  mass: 1420, cgHeight: 0.42, frontWeight: 0.43,
  // V12 across the middle, 4.8 litres.
  drive: { engine: { size: 4.8, idle: 950, redline: 8000, curve: [[0, 130], [1000, 272], [2000, 362], [3000, 416], [4000, 453], [5000, 471], [6000, 467], [7000, 448], [7400, 438], [8000, 392], [8600, 270]] }, gears: { ratios: [2.62, 1.82, 1.37, 1.07, 0.85], final: 3.84, launch: 4000, upTime: 0.30, downTime: 0.26 }, drag: 0.80, downforce: 0.25, grip: 0.97 },
  bonnet: [0, 0.88, 0.98], pipes: [[-0.205, 0.300, -1.99], [-0.115, 0.300, -1.99], [0.115, 0.300, -1.99], [0.205, 0.300, -1.99]], flames: 1,
  running: { disc: [0.145, 0.145] }, cabin: { at: [0, 0.018, 0.165], scale: [0.95, 0.875, 0.93] }, lamp: [0.60, 0.36, 2.0],
  colours: { chrome: 0xd3d4d6, paint: '#eda200', flake: '#ffc64a', metal: 0, paint2: '#17181a', rim: '#c9b98e', hide: 0x4a2f1c, thread: 0xc89a4c, caliper: 0x3a3a3c },
};
