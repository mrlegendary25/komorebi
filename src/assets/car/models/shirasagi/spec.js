// Shirasagi, the white heron: long-nosed grand tourer with a twelve-cylinder in front. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.42, width: 1.72, height: 1.20, wheelbase: 2.44, zFront: 1.22, zRear: -1.22, noseZ: 2.18, tailZ: -2.24, trackFront: 1.415, trackRear: 1.45,
  wheelRadiusFront: 0.330, wheelRadiusRear: 0.335, tyreWidthFront: 0.195, tyreWidthRear: 0.215, rimRadiusFront: 0.222, rimRadiusRear: 0.222, archRadiusFront: 0.360, archRadiusRear: 0.367, groundClearance: 0.13, room: [0.033, 0.055],
  mass: 1120, cgHeight: 0.46, frontWeight: 0.49,
  // Three litres in twelve small cylinders, six carburettors.
  drive: { engine: { size: 3.0, idle: 850, redline: 8000, curve: [[0, 80], [1000, 172], [2000, 222], [3000, 257], [4000, 282], [5000, 297], [5500, 300], [6500, 297], [7500, 285], [8000, 262], [8600, 180]] }, gears: { ratios: [2.92, 1.96, 1.46, 1.14, 0.91], final: 4.05, launch: 3900, upTime: 0.30, downTime: 0.26 }, drag: 0.74, downforce: 0.05, grip: 0.93, soft: 0.82 },
  bonnet: [0, 1.00, 0.26], pipes: [[0.335, 0.300, -2.20], [0.420, 0.300, -2.20], [-0.335, 0.300, -2.20], [-0.420, 0.300, -2.20]], flames: 0.3,
  running: { disc: [0.150, 0.145] }, cabin: { style: 'classic', dash: 'wood', at: [0, -0.005, -0.215], scale: [0.86, 0.985, 0.94] }, lamp: [0.57, 0.60, 1.95],
  colours: { chrome: 0xd3d4d6, paint: '#dcdad0', flake: '#fff6e0', metal: 0.12, paint2: '#1c2c4a', rim: '#d2d2d0', hide: 0x7a1c16, thread: 0xcfae94, cloth: 0x2a1a1a, caliper: 0x3a3a3c },
};
