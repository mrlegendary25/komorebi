// Written by tools/measure-cars.mjs. Every number was driven on flat asphalt in the game's own physics.
// hp, kW, Nm at the crank | to100, to200: seconds from standstill to that speed in km/h | top: km/h | stop: metres from 100 km/h | grip: g in a bend | pace: time for the three routes compared to the Hayate
export const FACTS = {
  hayate: {hp: 740, kw: 552, nm: 672, kg: 1460, to100: 3.8, top: 349, to200: 9, stop: 34, grip: 1.04, pace: 1},
  tsubame: {hp: 362, kw: 270, nm: 386, kg: 1190, to100: 3.9, top: 287, to200: 12.7, stop: 35, grip: 1, pace: 0.984},
  shirasagi: {hp: 300, kw: 224, nm: 300, kg: 1120, to100: 5.1, top: 269, to200: 16, stop: 38, grip: 0.95, pace: 1.029},
  suzume: {hp: 125, kw: 93, nm: 151, kg: 690, to100: 6.2, top: 196, to200: null, stop: 38, grip: 0.95, pace: 1.044},
  yaiba: {hp: 455, kw: 339, nm: 471, kg: 1420, to100: 4.4, top: 300, to200: 12.8, stop: 36, grip: 0.98, pace: 0.997},
  kitsune: {hp: 531, kw: 396, nm: 592, kg: 1110, to100: 3, top: 237, to200: 8.4, stop: 34, grip: 1.05, pace: 0.964},
  shizuku: {hp: 211, kw: 157, nm: 333, kg: 1360, to100: 6.9, top: 209, to200: 40, stop: 40, grip: 0.87, pace: 1.066},
  arashi: {hp: 450, kw: 336, nm: 409, kg: 860, to100: 3.4, top: 318, to200: 8.8, stop: 33, grip: 1.08, pace: 0.962},
  raijin: {hp: 1253, kw: 934, nm: 1500, kg: 1450, to100: 2.1, top: 380, to200: 4.7, stop: 29, grip: 1.18, pace: 0.941},
  hotaru: {hp: 1924, kw: 1435, nm: 2900, kg: 2080, to100: 2.2, top: 387, to200: 4.5, stop: 31, grip: 1.13, pace: 0.921},
  suzaku: {hp: 2101, kw: 1567, nm: 2160, kg: 1580, to100: 2, top: 472, to200: 4.3, stop: 30, grip: 1.14, pace: 0.955},
  kaguya: {hp: 2449, kw: 1826, nm: 3900, kg: 1690, to100: 2, top: 517, to200: 3.9, stop: 30, grip: 1.14, pace: 0.925},
};
