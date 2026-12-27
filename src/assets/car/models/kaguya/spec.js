// Kaguya, the princess who went back to the moon: a vision with a turbine in the tail and a motor at every wheel. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 5.30, width: 2.07, height: 1.06, wheelbase: 2.90, zFront: 1.45, zRear: -1.45, noseZ: 2.50, tailZ: -2.80, trackFront: 1.715, trackRear: 1.700,
  wheelRadiusFront: 0.375, wheelRadiusRear: 0.390, tyreWidthFront: 0.265, tyreWidthRear: 0.335, rimRadiusFront: 0.308, rimRadiusRear: 0.322, archRadiusFront: 0.402, archRadiusRear: 0.417, groundClearance: 0.085, room: [0.026, 0.031],
  mass: 1690, cgHeight: 0.37, frontWeight: 0.44,
  // The turbine only makes current. Four motors, one gear, constant power from 160 km/h on; it ends softly before the motors turn too fast.
  drive: { engine: { electric: true, size: 3, idle: 0, redline: 11500, inertia: 0.09, friction: 150, frictionPerRpm: 0.004, curve: [[0, 3900], [4300, 3900], [5000, 3400], [6500, 2650], [8000, 2160], [9500, 1810], [10200, 1640], [10600, 1250], [11000, 600], [11500, 150], [12500, 50]] }, gears: { ratios: [1], final: 2.98, reverse: 0.45, front: 0.46, vector: true, centreLock: 0.6 }, drag: 0.56, downforce: 1.2, balance: 0.44, grip: 1.15, traction: 0.80, level: 1, aids: { tractionTurn: [1.6, 0.7], tractionDrift: 2.6 } },
  bonnet: [0, 0.80, 1.20], pipes: [], flames: 0,
  running: { disc: [0.205, 0.200] }, cabin: { style: 'vision', at: [0, 0.0, 0.200], scale: [0.830, 0.885, 0.95] }, lamp: [0.68, 0.42, 2.10],
  colours: { paint: '#e0e2ea', flake: '#f0f3ff', metal: 0.55, paint2: '#070912', flake2: '#a9b8ff', metal2: 0.25, rim: '#b9bcc4', hide: 0xd9d3c6, trim: 0x23242c, thread: 0xffd890, caliper: 0xc9a45a, glow: '#ffe0a0' },
};
