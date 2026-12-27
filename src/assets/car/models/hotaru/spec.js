// Hotaru, the firefly: an electric grand tourer with a motor at every wheel. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.72, width: 2.00, height: 1.15, wheelbase: 2.75, zFront: 1.375, zRear: -1.375, noseZ: 2.25, tailZ: -2.47, trackFront: 1.665, trackRear: 1.670,
  wheelRadiusFront: 0.350, wheelRadiusRear: 0.360, tyreWidthFront: 0.265, tyreWidthRear: 0.315, rimRadiusFront: 0.264, rimRadiusRear: 0.270, archRadiusFront: 0.376, archRadiusRear: 0.387, groundClearance: 0.10,
  mass: 2080, cgHeight: 0.40, frontWeight: 0.48,
  // One motor per wheel, one gear, full torque from the first turn.
  drive: { engine: { electric: true, size: 3, idle: 0, redline: 11500, inertia: 0.09, friction: 150, frictionPerRpm: 0.004, curve: [[0, 2900], [4600, 2900], [5400, 2510], [6500, 2085], [8000, 1694], [9500, 1424], [10500, 1235], [11500, 980], [12500, 300]] }, gears: { ratios: [1], final: 3.96, reverse: 0.45, front: 0.46, vector: true, centreLock: 0.6 }, drag: 0.62, downforce: 0.9, balance: 0.44, grip: 1.15, traction: 0.80, aids: { tractionTurn: [1.6, 0.7], tractionDrift: 2.6 } },
  bonnet: [0, 0.87, 1.20], pipes: [], flames: 0,
  running: { disc: [0.200, 0.196] }, cabin: { at: [0, 0.018, 0.170], scale: [0.885, 0.915, 0.95] }, lamp: [0.70, 0.55, 2.05],
  colours: { paint: '#125238', flake: '#59e39a', metal: 0.65, paint2: '#0a0c0b', rim: '#8d9490', hide: 0xc9c2b0, trim: 0x2a2d2a, thread: 0x7dffb0, caliper: 0x2f7d55, glow: '#8dff9a' },
};
