// Turns the data of a car into its tuning. The Hayate is the car that the numbers in params.js were made for.
// Everything that follows from size and weight is scaled from it, engine, gears, air and grip come from the car's own `drive`:
//   { engine: { curve, redline, idle, size (litres), inertia, turbo, electric }, gears: { ratios, final, front, launch, ... }, drag, downforce, balance, grip, rear, traction, aids, soft, travel, level }
import { TUNE } from './params.js';

const BASE = { mass: 1460, frontWeight: 0.48, length: 4.66, width: 1.98, radius: 0.356, size: 6.5 }, cache = new Map();

export function tuneFor(spec) {
  const d = spec.drive; if (!d) return TUNE; if (cache.has(spec)) return cache.get(spec);
  const B = TUNE.body, U = TUNE.suspension, T = TUNE.tyre, K = TUNE.brakes, e = d.engine, g = d.gears;
  const m = spec.mass / BASE.mass, L = spec.length / BASE.length, W = spec.width / BASE.width, F = m * spec.frontWeight / BASE.frontWeight, R = m * (1 - spec.frontWeight) / (1 - BASE.frontWeight), soft = d.soft ?? 1, travel = d.travel ?? 1;
  const axle = (a, k = 1) => [a[0] * F * k, a[1] * R * k], round = (r, w, W0) => (r / BASE.radius) ** 2 * (0.4 + 0.6 * w / W0), peak = Math.max(...e.curve.map(p => p[1])), size = (e.size ?? 4) / BASE.size;
  const tune = {
    ...TUNE,
    body: { inertia: [B.inertia[0] * m * L * L, B.inertia[1] * m * L * L, B.inertia[2] * m * W * W], dragArea: d.drag, downforceArea: d.downforce ?? 0.3, downforceFront: d.balance ?? 0.42, airDensity: B.airDensity },
    suspension: { ...U, unsprungMass: U.unsprungMass * (0.4 + 0.6 * m), tyreStiffness: U.tyreStiffness * (0.45 + 0.55 * m), tyreDamping: U.tyreDamping * (0.45 + 0.55 * m), spring: axle(U.spring, soft), bump: axle(U.bump, Math.sqrt(soft)), rebound: axle(U.rebound, Math.sqrt(soft)), antiRoll: axle(U.antiRoll, soft), stopStiffness: U.stopStiffness * m, bumpTravel: U.bumpTravel * travel, droopTravel: U.droopTravel * travel, stopLength: U.stopLength * travel, level: d.level ?? 0 },
    tyre: { ...T, mu: T.mu * (d.grip ?? 1), muRear: T.muRear * (d.rear ?? 1), wheelInertia: [T.wheelInertia[0] * round(spec.wheelRadiusFront, spec.tyreWidthFront, 0.275), T.wheelInertia[1] * round(spec.wheelRadiusRear, spec.tyreWidthRear, 0.33)] },
    brakes: { ...K, front: K.front * F * spec.wheelRadiusFront / 0.352 * (d.grip ?? 1), rear: K.rear * R * spec.wheelRadiusRear / 0.36 * (d.grip ?? 1), hand: K.hand * m },
    aids: { ...TUNE.aids, tractionStraight: d.traction ?? TUNE.aids.tractionStraight, ...d.aids },
    engine: { ...TUNE.engine, turbo: null, electric: false, ...e, inertia: e.inertia ?? TUNE.engine.inertia * size ** 0.85, friction: e.friction ?? TUNE.engine.friction * size, frictionPerRpm: e.frictionPerRpm ?? TUNE.engine.frictionPerRpm * size },
    gearbox: { ...TUNE.gearbox, reverse: g.ratios[0] * 0.94, front: 0, loose: 0.9, centrePreload: 60, centreLock: 0.35, upshift: [0.435 * e.redline, 0.971 * e.redline], downshift: [0.2 * e.redline, 0.482 * e.redline], clutchTorque: 2.2 * peak, launchTorque: 1.34 * peak, launchRpm: g.launch ?? 0.46 * e.redline, diffPreload: 90 * m, ...g },
  };
  cache.set(spec, tune); return tune;
}
