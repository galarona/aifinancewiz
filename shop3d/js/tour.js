// Scripted walk-through used by "Full tour" / "Start tour" and the video recorder.
// yaw: 0 faces -z (into the houses), PI faces +z (the street), -PI/2 faces +x, PI/2 faces -x.
import { XMAS, WISH } from './site.js';
const PI = Math.PI;
const mainSteps = [
  { x: -41, z: -0.3, yaw: -PI / 2 },
  { caption: 'Maple Street: walk into any house to shop. Even the garden is for sale', go: [-35.5, -0.3], speed: 2.2 },
  { caption: 'Price check the wrought iron gate', buy: 'irongate', house: 'maple' },
  { caption: 'and the solar path lanterns along the walk', buy: 'lantern', house: 'maple' },
    { caption: 'Maple Hollow: walk up the path and the front door opens', turn: 0, rate: 1.6 },
  { go: [-35.5, -6.6], speed: 1.8 },
  { go: [-35.5, -9.6], speed: 1.4 },
  { caption: 'Tap an item to see the price, reviews and budget impact', buy: 'waveart', house: 'maple' },
  { caption: 'Living room: blossom tree, bird of paradise, staggered walnut shelves', turn: 1.9, rate: 0.9, pitch: -0.15 },
  { caption: 'Into the kitchen', go: [-35, -10.6], speed: 1.7 },
  { go: [-32.2, -11.1], speed: 1.7 },
  { go: [-32, -13.2], speed: 1.7 },
  { go: [-28.8, -13.2], speed: 1.7 },
  { turn: -PI / 2, rate: 1.6 },
  { caption: 'Smeg kettle, toaster, espresso machine and stand mixer', buy: 'smegkettle', house: 'maple' },
  { caption: 'Back out to the street', go: [-32.2, -11.1], speed: 2.2 },
  { go: [-34, -11.1], speed: 2.2 },
  { go: [-35.5, -10], speed: 2.2 },
  { go: [-35.5, -5], speed: 2.2 },
  { go: [-35.5, -0.3], speed: 2.2 },
  { caption: 'Past the Porsche and Lamborghini to Oak Haven', go: [-14, -0.3], speed: 4.2 },
  { go: [8, -0.3], speed: 4.2 },
  { go: [31.9, -0.3], speed: 4.2 },
  { caption: 'Oak Haven: curved paver path, lanterns and hydrangeas', turn: 0, rate: 1.6 },
    { go: [31.3, -3.9], speed: 1.6 },
  { go: [29.5, -6.7], speed: 1.6 },
  { go: [29.5, -9.6], speed: 1.4 },
  { caption: 'Family room: lit walnut wall unit, wavy bookcase, bonsai', turn: 0.9, rate: 0.9 },
  { turn: -0.6, rate: 0.9 },
  { caption: 'Waterfall marble island with a stick pendant', go: [33, -10.4], speed: 1.7 },
  { go: [35, -10.4], speed: 1.7 },
  { go: [36.5, -11.6], speed: 1.7 },
  { go: [38.6, -11.6], speed: 1.7 },
  { turn: PI, rate: 1.6 },
  { buy: 'blender', house: 'oak' },
  { caption: 'Playroom & pets', go: [38.6, -13.8], speed: 1.6 },
  { go: [37, -16.2], speed: 1.6 },
  { turn: 0, rate: 1.6 },
  { buy: 'plush', house: 'oak' },
  { caption: 'Out the back door to the connected backyards', go: [40.3, -16.8], speed: 1.6 },
  { go: [40.3, -19.4], speed: 1.4 },
  { go: [40.3, -21.6], speed: 1.4 },
  { caption: 'Oak Haven: lagoon pool, rock waterfall and spa', turn: 0.9, rate: 1.4 },
  { caption: 'Through the hedge garden walk into the next yard', go: [17, -21.6], speed: 2.4 },
  { caption: 'The Glass House: travertine deck and lap pool', go: [-17, -21.6], speed: 2.4 },
  { caption: 'Maple Hollow: kidney pool, loungers and fire bowl', go: [-37, -21.6], speed: 2.4 },
  { turn: 0, rate: 1.2 },
  { caption: '6 items in the cart. All the backyards from above', aerial: 8 },
];

// Per-house tours behind the "Tour house" button; houses without one get a short walk-in built in main.js.
const at = (c) => mainSteps.findIndex((s) => s.caption === c);
const mainTours = {
  maple: mainSteps.slice(0, at('Past the Porsche and Lamborghini to Oak Haven')),
  oak: [{ x: 31.9, z: -0.3, yaw: 0 }, ...mainSteps.slice(at('Oak Haven: curved paver path, lanterns and hydrangeas'), at('Through the hedge garden walk into the next yard'))],
};

const xmasSteps = [
  { x: -16, z: -0.3, yaw: -PI / 2 },
  { caption: 'Holly & Pine: a Christmas shop under snowy Wasatch peaks', go: [0, -0.3], speed: 2.4 },
  { turn: 0, rate: 1.6 },
  { caption: 'Cedar door garland with red bead strands', buy: 'beadgarland', house: 'xmas' },
  { go: [0, -6.4], speed: 1.6 },
  { go: [0, -9.4], speed: 1.4 },
  { caption: 'Plaid-bow wreath on the white lattice wall', buy: 'wreath', house: 'xmas' },
  { caption: 'Hand-painted holiday mugs', buy: 'santamug', house: 'xmas' },
  { caption: 'See a gold edge behind the mugs? Golden tickets hide in the shop. Tap one to win shopping credit (demo)', ticket: 'santamug', house: 'xmas' },
  { caption: 'Pre-lit tree with copper, silver and ivory ornaments', buy: 'xmastree', house: 'xmas' },
  { caption: 'Into the tree room', go: [0, -14.6], speed: 1.5 },
  { go: [0, -16.6], speed: 1.4 },
  { caption: 'Snow-flocked and pencil trees, ready to take home', buy: 'flockedtree', house: 'xmas' },
  { turn: 0, rate: 1.2 },
  { caption: 'Holly & Pine from above', aerial: 8 },
];
const wishSteps = [
  { x: -16, z: -0.3, yaw: -PI / 2 },
  { caption: `${WISH?.who ? WISH.who + "'s" : 'A'} wishlist house: every gift they want, ready to buy`, go: [0, -0.3], speed: 2.4 },
  { turn: 0, rate: 1.6 }, { go: [0, -6.4], speed: 1.6 }, { go: [0, -9.6], speed: 1.4 },
  { turn: 1.0, rate: 0.9 }, { turn: -1.0, rate: 0.9 }, { turn: 0, rate: 1.2 },
  { caption: 'Wishlist house from above', aerial: 8 },
];
export const tourSteps = WISH ? wishSteps : XMAS ? xmasSteps : mainSteps;
export const houseTours = XMAS || WISH ? {} : mainTours;
