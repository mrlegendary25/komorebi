// Arashi, the storm: an endurance racer of the late sixties, twelve open trumpets behind the driver. Metres, car space as in ../../spec.js.
export const SPEC = {
  length: 4.12, width: 1.86, height: 1.00, wheelbase: 2.40, zFront: 1.20, zRear: -1.20, noseZ: 2.05, tailZ: -2.07, trackFront: 1.390, trackRear: 1.425,
  wheelRadiusFront: 0.320, wheelRadiusRear: 0.340, tyreWidthFront: 0.225, tyreWidthRear: 0.300, rimRadiusFront: 0.198, rimRadiusRear: 0.200, archRadiusFront: 0.350, archRadiusRear: 0.372, groundClearance: 0.10,
  mass: 860, cgHeight: 0.36, frontWeight: 0.42,
  // Four litres, four valves, twelve open trumpets.
  drive: { engine: { size: 4.0, idle: 1100, redline: 8700, inertia: 0.075, curve: [[0, 80], [1000, 202], [2000, 272], [3000, 322], [4000, 362], [5000, 390], [6000, 406], [7000, 409], [8200, 391], [8700, 362], [9300, 250]] }, gears: { ratios: [2.62, 1.84, 1.42, 1.15, 0.95], final: 3.52, launch: 4800, upTime: 0.20, downTime: 0.18 }, drag: 0.69, downforce: 0.40, balance: 0.40, grip: 1.05 },
  bonnet: [0, 0.80, 0.90], pipes: [[-0.215, 0.292, -2.19], [-0.115, 0.292, -2.19], [0.115, 0.292, -2.19], [0.215, 0.292, -2.19]], flames: 1.1,
  running: { disc: [0.142, 0.142] }, cabin: { style: 'classic', dash: 'blackPlastic', eye: [0, 0, 0.07], at: [0, 0.000, 0.215], scale: [0.835, 0.815, 0.90] }, lamp: [0.60, 0.46, 1.66],
  colours: { chrome: 0xd3d4d6, paint: '#b3120a', flake: '#ff5a30', metal: 0, paint2: '#efece2', rim: '#c9a04a', hide: 0x1c1a19, thread: 0x6a5a48, caliper: 0x3a3a3c },
};
