// The cars of the garage as the player reads about them. Shape and drive live in src/assets/car, the numbers were measured by tools/measure-cars.mjs.
//   paint, rim: the look a car leaves the workshop with. It is the first choice on its shelves, the shared colours of data.js follow
import { FACTS } from '../assets/car/models/facts.js';
import { SHAPES } from './shapes.js';

const car = (id, name, meaning, text, engine, drive, paint, rim) => ({ id, name, meaning, text, engine, drive, paint: paint && { id: 'own', ...paint }, rim: rim && { id: 'own', ...rim }, facts: FACTS[id], shape: SHAPES[id] });

export const CARS = [
  car('hayate', 'Hayate', 'Gale', 'An open racer that breathes the forest air. The first of the garage.', 'V12, 6.5 litres', 'Rear'),
  car('tsubame', 'Tsubame', 'Swallow', 'Engine behind the seats, light nose, quick turns. It dives into every bend.', 'Flat six, 3.8 litres', 'Rear', { name: 'Persimmon', text: 'The last fruit on a bare tree', srgb: '#c2451f', flake: '#ff8a4a', metal: 0.05 }, { name: 'Forged Silver', srgb: '#c9c9c6' }),
  car('shirasagi', 'Shirasagi', 'White Heron', 'A long bonnet, twelve small cylinders and all day to get there.', 'V12, 3.0 litres', 'Rear', { name: 'Heron White', text: 'Warm pearl, like feathers in the evening', srgb: '#dcdad0', flake: '#fff6e0', metal: 0.12 }, { name: 'Chrome Wire', srgb: '#d2d2d0' }),
  car('suzume', 'Suzume', 'Sparrow', 'Small, light and open to the sky. It needs little power to make you smile.', 'Four cylinders, 1.6 litres', 'Rear', { name: 'Celadon', text: 'Glaze on an old tea bowl', srgb: '#9dbfa6', flake: '#cfe6cf', metal: 0 }, { name: 'Cast Silver', srgb: '#d4d4cf' }),
  car('yaiba', 'Yaiba', 'Blade', 'One line from the nose to the roof, one fold from the nose to the tail.', 'V12, 4.8 litres', 'Rear', { name: 'Kerria Yellow', text: 'The strongest yellow of spring', srgb: '#eda200', flake: '#ffc64a', metal: 0 }, { name: 'Champagne', srgb: '#c9b98e' }),
  car('kitsune', 'Kitsune', 'Fox', 'Nine tails, four driven wheels and one very large turbo. Happiest on dirt.', 'Five cylinders, turbo', 'All four', { name: 'Shrine White', text: 'The mask of a fox, painted by hand', srgb: '#e9e6de', flake: '#ffffff', metal: 0 }, { name: 'White', srgb: '#ece9e1' }),
  car('shizuku', 'Shizuku', 'Droplet', 'Five drops of water on whitewall tyres. Nobody drives it in a hurry.', 'Straight eight, supercharged', 'Rear', { name: 'Deep Water', text: 'Lake blue with a pale drop on every wing', srgb: '#0f3b49', flake: '#3f8f9d', metal: 0.35 }, { name: 'Pale Chrome', srgb: '#c9d2d2' }),
  car('arashi', 'Arashi', 'Storm', 'Built to race through the night, with twelve open trumpets behind your head.', 'V12, 4.0 litres', 'Rear', { name: 'Racing Red', text: 'With white roundels for the number', srgb: '#b3120a', flake: '#ff5a30', metal: 0 }, { name: 'Magnesium Gold', srgb: '#c9a04a' }),
  car('raijin', 'Raijin', 'God of Thunder', 'Lightning in the lamps, thunder behind the seats. Hold on before you press.', 'V8 biturbo, three motors', 'All four', { name: 'Storm Violet', text: 'The colour of the sky just before', srgb: '#38186e', flake: '#8a5cff', metal: 0.75 }, { name: 'Titanium', srgb: '#8f8d96' }),
  car('hotaru', 'Hotaru', 'Firefly', 'One bubble of glass, four motors, a green lantern in the tail. And silence.', 'Four electric motors', 'All four', { name: 'Firefly Green', text: 'Dark leaf with a spark inside', srgb: '#125238', flake: '#59e39a', metal: 0.65 }, { name: 'Dark Steel', srgb: '#8d9490' }),
  car('suzaku', 'Suzaku', 'Vermilion Bird', 'Sixteen cylinders under feathers of red lacquer. Every feather ends in light.', 'V16, four turbos', 'All four', { name: 'Vermilion Fire', text: 'The guardian of the south in its own flame', srgb: '#c41608', flake: '#ff7228', metal: 0.62 }, { name: 'Old Gold', srgb: '#c39a52' }),
  car('kaguya', 'Kaguya', 'Moon Princess', 'She came down from the moon and could go back at any time. Nothing here is faster.', 'Turbine-electric', 'All four', { name: 'Moon Silver', text: 'Pale metal with a breath of blue', srgb: '#e9eaf4', flake: '#ffffff', metal: 0.4 }, { name: 'Moonstone', srgb: '#b9bcc4' }),
];
export const carOf = id => CARS.find(c => c.id === id) || CARS[0];
/** What the bars in the garage measure, 0..1 across all cars. Quicker is longer. */
const most = f => Math.max(...CARS.map(f)), BEST = { top: most(c => c.facts.top), quick: most(c => 1 / c.facts.to100), power: most(c => c.facts.hp), grip: most(c => c.facts.grip) };
export const barsOf = ({ facts: f }) => ({ top: f.top / BEST.top, quick: 1 / f.to100 / BEST.quick, power: f.hp / BEST.power, grip: (f.grip - 0.6) / (BEST.grip - 0.6) });
