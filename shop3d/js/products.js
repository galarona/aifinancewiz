import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../vendor/addons/loaders/DRACOLoader.js';
import { scanned } from './scanned.js';
import { warm } from './warm.js';
import { track } from './progress.js';

// Mirrors ShopBudget's DemoCatalog (ids B0DEMO00xx) plus home-decor items for the 3D houses (B0DEMO01xx).
const P = (n, title, brand, cents, cat, stars, reviews, bullets) =>
  ({ id: 'B0DEMO' + String(n).padStart(4, '0'), title, brand, cents, cat, stars, reviews, bullets });

export const catalog = {
  headphones: P(1, 'Wireless Noise Cancelling Headphones', 'SoundCore', 7999, 'Electronics', 4.6, 18234, ['40h battery', 'Hybrid ANC', 'Bluetooth 5.3']),
  charger: P(2, 'USB-C Fast Charger 65W', 'Anker', 3599, 'Electronics', 4.8, 52011, ['GaN technology', '3 ports', 'Foldable plug']),
  speaker: P(3, 'Smart Speaker with Alexa', 'Echo', 4999, 'Electronics', 4.7, 98123, ['Voice control', 'Smart home hub', 'Rich sound']),
  cookware: P(11, 'Stainless Steel Cookware Set, 10 Piece', 'Cuisinart', 12999, 'Home & Kitchen', 4.5, 8821, ['Oven safe', 'Dishwasher safe', 'Induction ready']),
  kettle: P(12, 'Electric Kettle 1.7L', 'Cosori', 3499, 'Home & Kitchen', 4.6, 40111, ['Boils in 5 minutes', 'Auto shut-off', 'BPA free']),
  sheets: P(13, 'Microfiber Sheet Set, Queen', 'Amazon Basics', 2499, 'Home & Kitchen', 4.4, 120332, ['Wrinkle resistant', 'Deep pockets', '4 piece']),
  shoes: P(21, "Men's Running Shoes", 'Brooks', 8999, 'Fashion', 4.7, 15422, ['Cushioned', 'Breathable mesh', 'Neutral support']),
  jacket: P(22, "Women's Puffer Jacket", 'Columbia', 11999, 'Fashion', 4.6, 7341, ['Water resistant', 'Packable', 'Thermal reflective']),
  serum: P(31, 'Vitamin C Serum', 'TruSkin', 1999, 'Beauty & Health', 4.4, 88213, ['Hyaluronic acid', 'Brightening', '1 fl oz']),
  toothbrush: P(32, 'Electric Toothbrush', 'Oral-B', 4994, 'Beauty & Health', 4.7, 61200, ['Pressure sensor', '2-minute timer', 'Rechargeable']),
  coffee: P(41, 'Organic Whole Bean Coffee, 2 lb', 'Kicking Horse', 2299, 'Pantry', 4.6, 30121, ['Dark roast', 'Fair trade', 'Whole bean']),
  nuts: P(42, 'Mixed Nuts, 40 oz', 'Kirkland', 1799, 'Pantry', 4.7, 22004, ['Unsalted', 'Resealable', 'Protein snack']),
  tv: P(170, '65" 4K QLED Smart TV with Quantum HDR', 'Samsung', 89999, 'Electronics', 4.6, 21450, ['65-inch 4K QLED panel', 'Built-in Alexa and Google Assistant', 'Includes stand and wall mount']),
  habits: P(51, 'Atomic Habits', 'James Clear', 1380, 'Books', 4.8, 140221, ['Hardcover', 'Self-improvement', '320 pages']),
  money: P(52, 'The Psychology of Money', 'Morgan Housel', 1499, 'Books', 4.7, 70110, ['Paperback', 'Personal finance', '256 pages']),
  lego: P(61, 'Building Bricks Classic Set', 'LEGO', 3499, 'Toys & Games', 4.8, 25431, ['790 pieces', 'Ages 4+', 'Creative play']),
  game: P(62, 'Family Board Game', 'Hasbro', 2199, 'Toys & Games', 4.7, 18003, ['2-6 players', 'Ages 8+', '60 minutes']),
  yoga: P(71, 'Yoga Mat, Extra Thick', 'Gaiam', 2998, 'Sports & Outdoors', 4.6, 41320, ['Non-slip', '6mm thick', 'Carry strap']),
  dumbbells: P(72, 'Adjustable Dumbbells, Pair', 'Bowflex', 34900, 'Sports & Outdoors', 4.8, 12020, ['5-52.5 lb', 'Space saving', 'Quick dial']),
  dogfood: P(81, 'Grain-Free Dry Dog Food, 24 lb', 'Blue Buffalo', 5498, 'Pet Supplies', 4.7, 33110, ['Real chicken', 'No corn or wheat', 'Adult dogs']),
  litter: P(82, 'Self-Cleaning Cat Litter Box', 'PetSafe', 14995, 'Pet Supplies', 4.2, 9122, ['Automatic rake', 'Odor control', 'Large cats']),
  pens: P(91, 'Gel Pens, 24 Pack', 'Pilot', 1599, 'Office', 4.8, 28110, ['Smooth ink', 'Assorted colors', 'Retractable']),
  chair: P(92, 'Ergonomic Office Chair', 'Hbada', 18999, 'Office', 4.4, 10221, ['Lumbar support', 'Adjustable arms', 'Mesh back']),
  toaster: P(101, '2-Slice Toaster', 'Breville', 4995, 'Home & Kitchen', 4.5, 21004, ['Wide slots', '7 shade settings', 'Bagel mode']),
  blender: P(102, 'Personal Blender', 'Ninja', 7999, 'Home & Kitchen', 4.7, 64120, ['1000 W', 'Two to-go cups', 'Dishwasher safe']),
  mugs: P(103, 'Stoneware Mug Set, 4 Pack', 'Amazon Basics', 2899, 'Home & Kitchen', 4.6, 15230, ['14 oz', 'Microwave safe', 'Assorted colors']),
  lamp: P(104, 'Ceramic Table Lamp', 'Brightech', 3999, 'Home & Kitchen', 4.5, 9230, ['Linen shade', 'LED bulb included', '19 in tall']),
  candle: P(105, 'Soy Candle, Vanilla', 'Yankee Candle', 1899, 'Home & Kitchen', 4.7, 51002, ['60 h burn time', 'Natural soy', 'Glass jar']),
  vase: P(106, 'Ceramic Vase', 'Mkono', 2499, 'Home & Kitchen', 4.6, 6230, ['Matte finish', '10 in tall', 'Boho style']),
  pillow: P(107, 'Velvet Throw Pillow', 'MIULEE', 1599, 'Home & Kitchen', 4.5, 41020, ['18 x 18 in', 'Hidden zipper', 'Insert included']),
  frame: P(108, 'Picture Frame, 8x10', 'Umbra', 2199, 'Home & Kitchen', 4.6, 12011, ['Glass front', 'Tabletop or wall', 'Walnut finish']),
  mouse: P(109, 'Wireless Mouse', 'Logitech', 2499, 'Electronics', 4.7, 82013, ['Silent clicks', '24-month battery', 'USB receiver']),
  laptopstand: P(110, 'Aluminum Laptop Stand', 'Rain Design', 4499, 'Office', 4.8, 23041, ['Ergonomic height', 'Fits 10-17 in', 'Cooling design']),
  plantpot: P(111, 'Snake Plant in Pot', 'Costa Farms', 3299, 'Home & Kitchen', 4.4, 10231, ['Live plant', 'Low light', 'Ceramic planter']),
  basketball: P(112, 'Official Size Basketball', 'Spalding', 2999, 'Sports & Outdoors', 4.7, 19230, ['Size 7', 'Indoor/outdoor', 'Composite leather']),
  glasses: P(113, 'Wine Glasses, Set of 4', 'Libbey', 2399, 'Home & Kitchen', 4.6, 14020, ['16 oz', 'Dishwasher safe', 'Lead-free']),
  board: P(114, 'Bamboo Cutting Board', 'Totally Bamboo', 1999, 'Home & Kitchen', 4.7, 30120, ['Knife friendly', 'Juice groove', '18 x 12 in']),
  bottle: P(115, 'Insulated Water Bottle, 32 oz', 'Hydro Flask', 4495, 'Sports & Outdoors', 4.8, 61203, ['Cold 24 h', 'Leak proof', 'BPA free']),
  plush: P(116, 'Plush Teddy Bear', 'GUND', 2499, 'Toys & Games', 4.8, 22013, ['14 in', 'Surface washable', 'Ages 1+']),
  puzzle: P(117, '1000-Piece Jigsaw Puzzle', 'Ravensburger', 1999, 'Toys & Games', 4.8, 18030, ['Softclick pieces', 'Linen finish', 'Poster included']),
  dogbed: P(118, 'Orthopedic Dog Bed', 'Furhaven', 4599, 'Pet Supplies', 4.6, 50123, ['Memory foam', 'Washable cover', 'Large']),
  waveart: P(120, 'Textured Plaster Wave Canvas, 72 x 36 in', 'Artfully Walls', 28900, 'Wall Art', 4.7, 812, ['Hand-sculpted plaster', 'Black floater frame', 'Ready to hang']),
  sagewave: P(121, 'Sage & Sand 3D Wave Canvas, 60 x 30 in', 'Wall Decor Co', 34900, 'Wall Art', 4.8, 433, ['Layered relief', 'Matte finish', 'Hanging kit included']),
  plasterart: P(122, 'White Plaster Relief Art, 60 x 30 in', 'Artfully Walls', 25900, 'Wall Art', 4.6, 290, ['Textured impasto', 'Neutral white', 'Floater frame']),
  woodart: P(123, 'Dark Brown Wooden Graphic Wall Art', 'H&M Home', 6399, 'Wall Art', 3.7, 3, ['Carved mango wood', '20 x 28 in', 'Wall mount']),
  wireart: P(124, 'Gold Wire Wave Metal Wall Art', 'Uttermost', 18900, 'Wall Art', 4.7, 1210, ['Hand-bent iron', 'Antique gold leaf', '60 in wide']),
  geoart: P(125, 'Backlit Geometric Wall Panels, Set of 3', 'Lumen Studio', 39900, 'Wall Art', 4.5, 188, ['Warm LED backlight', 'Layered metal', 'Remote dimmer']),
  triptych: P(126, 'Cream Relief Triptych, Set of 3', 'Studio McGee', 17900, 'Wall Art', 4.8, 960, ['Sculpted canvas', 'Walnut frames', '16 x 24 in each']),
  vines: P(127, 'Greenery Vines Framed Canvas Wall Art', 'World Market', 6748, 'Wall Art', 4.7, 42, ['Gold frame', '40 x 20 in', 'Ready to hang']),
  gallery: P(128, 'Black Gallery Wall Frame Set, 5 Pieces', 'M Modern Memory Design', 12900, 'Wall Art', 4.7, 5320, ['White mats', 'Real glass', 'Layout template']),
  galleryoak: P(129, 'Oak Gallery Wall Frames, 6 Pieces', 'CB2', 14900, 'Wall Art', 4.8, 1104, ['Solid oak', 'Gallery mats', 'Hang flat or angled']),
  smegfridge: P(130, 'Smeg 50s Retro Style Refrigerator, Pastel Blue', 'Smeg', 219995, 'Home & Kitchen', 4.5, 1840, ['Retro 50s design', 'Chrome handles', 'Freezer compartment']),
  smegkettle: P(131, 'Smeg 50s Retro Electric Kettle, Pastel Blue', 'Smeg', 19995, 'Home & Kitchen', 4.6, 9120, ['1.7 L', 'Auto shut-off', '360° swivel base']),
  smegtoaster: P(132, 'Smeg 2-Slice Retro Toaster, Pastel Blue', 'Smeg', 19995, 'Home & Kitchen', 4.5, 7310, ['Extra-wide slots', '6 browning levels', 'Reheat & defrost']),
  smegmixer: P(133, 'Smeg Retro Stand Mixer, Pastel Blue', 'Smeg', 54995, 'Home & Kitchen', 4.7, 2650, ['10 speeds', 'Stainless steel bowl', 'Planetary mixing']),
  xmastree: { ...P(195, 'Pre-Lit 7.5 ft Artificial Spruce Christmas Tree', 'Best Choice Products', 16999, 'Holiday', 4.4, 3820, ['Pre-lit spruce', 'Metal stand included', 'Easy assembly']), amazon: true, url: 'https://www.amazon.com/dp/B08J8179GT' },
  flockedtree: { ...P(196, '6.5 ft Pre-Lit Snow Flocked Spruce Christmas Tree with Remote', 'Sold on Amazon', 8999, 'Holiday', 4.4, 422, ['400 warm white + multi-color LEDs', 'Remote control', 'Snow-flocked tips']), amazon: true, url: 'https://www.amazon.com/dp/B0DC4BJ1J6' },
  slimtree: { ...P(197, 'Yaheetech 7.5 ft Pre-Lit Pencil Spruce Christmas Tree', 'Yaheetech', 8299, 'Holiday', 4.7, 191, ['Slim pencil shape', 'Pre-lit', 'Fits narrow corners']), amazon: true, url: 'https://www.amazon.com/dp/B0DGXH5HQY' },
  wreath: { ...P(198, '30 in Large Pre-Lit Pre-Decorated Christmas Wreath', 'Best Choice Products', 6499, 'Holiday', 4.5, 59, ['Pre-lit', 'Pre-decorated', '30 in']), amazon: true, url: 'https://www.amazon.com/dp/B0FXHM9SLV' },
  beadgarland: { ...P(199, '12 ft Christmas Wooden Bead Garland, Dark Red', 'Sold on Amazon', 1999, 'Holiday', 4.7, 689, ['Wood beads', 'Tree or mantel', '12 ft']), amazon: true, url: 'https://www.amazon.com/dp/B09CPTLD9Y' },
  berrystems: { ...P(200, 'Artificial Red Berry Stems, 12 Pack', 'Whaline', 1499, 'Holiday', 4.6, 1376, ['12 stems', 'Tree, vase or wreath', 'Reusable']), amazon: true, url: 'https://www.amazon.com/dp/B07JZ51G1Y' },
  blueurn: { ...P(201, 'Red Lantern 12 in Blue & White Porcelain Fishbowl Planter', 'Red Lantern', 8299, 'Holiday', 4.6, 891, ['Porcelain', 'Indoor/outdoor', '12 in']), amazon: true, url: 'https://www.amazon.com/dp/B00A6VSY1U' },
  giftbag: { ...P(202, 'Buffalo Plaid Christmas Gift Bags, 24 Pack', 'Iconikal', 899, 'Holiday', 4.7, 218, ['Assorted sizes', 'Kraft paper', 'Red plaid']), amazon: true, url: 'https://www.amazon.com/dp/B01H0HME40' },
  wickerbasket: { ...P(203, 'Red Glass Christmas Ball Ornaments, Set of 12', 'WDS WONDROUS', 2999, 'Holiday', 4.5, 446, ['Real glass', 'Shiny red', 'Hanging loops']), amazon: true, url: 'https://www.amazon.com/dp/B0BX31MRG4' },
  bearglass: { ...P(204, 'Teddy Bear Glass Cups with Lids & Straws, Set of 4', 'Sold on Amazon', 2999, 'Holiday', 5.0, 13, ['17 oz each', 'Lids + straws', 'Bear-shaped glass']), amazon: true, url: 'https://www.amazon.com/dp/B0GS3JB99G' },
  etsyfirecat: { ...P(300, 'Menifee California Fireplace Cat Christmas Mug', 'LittleWaveStudiosLLC', 2070, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623595396/menifee-california-fireplace-cat' },
  etsycatmagnet: { ...P(301, 'Christmas Cat Fireplace Scene Custom Shape Magnet', 'LittleWaveStudiosLLC', 1143, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623581839/christmas-cat-fireplace-scene-custom' },
  etsyjeepmug: { ...P(302, 'Christmas Red Jeep in Snowy Village Accent Mug in Menifee CA', 'LittleWaveStudiosLLC', 1628, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623561640/christmas-red-jeep-in-snowy-village' },
  etsybearmug: { ...P(303, 'Christmas Bear Menifee CA Accent Mug, Red & Green Sweater', 'LittleWaveStudiosLLC', 1628, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623546241/christmas-bear-menifee-ca-accent-mug' },
  etsybearmug2: { ...P(304, 'Christmas Bear Menifee CA Accent Mug, Knit Sweater', 'LittleWaveStudiosLLC', 1628, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623536815/christmas-bear-menifee-ca-accent-mug' },
  etsydogsmug: { ...P(305, 'Cozy Cabin Christmas Dogs Accent Mug', 'LittleWaveStudiosLLC', 2070, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 22, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4623568501/cozy-cabin-christmas-dogs-accent-mug' },
  etsyhanukkahmug: { ...P(306, 'Hanukkah Winter Bear Animals Ski Lodge Scene Accent Mug Gift', 'LittleWaveStudiosLLC', 1712, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 16, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618561217/hanukkah-winter-bear-animals-ski-lodge' },
  etsybearpatch: { ...P(307, 'Bear Family Cabin Scene Embroidered Patch', 'LittleWaveStudiosLLC', 3032, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Charlotte, NC', 'Listed Nov 16, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618555185/bear-family-cabin-scene-embroidered' },
  etsypillow: { ...P(308, 'Vintage Carpenter Illustration Woven Pillow', 'LittleWaveStudiosLLC', 4983, 'Home Decor', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 16, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618338656/vintage-carpenter-illustration-woven' },
  etsypetbed: { ...P(309, 'Sailor Cat Pet Bed, Nautical Striped Cushion', 'LittleWaveStudiosLLC', 7500, 'Pet Supplies', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 16, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618331753/sailor-cat-pet-bed-nautical-striped' },
  etsyteddymug: { ...P(310, 'Christmas Teddy Bear Accent Mug, Plaid Shirt and Holiday Tree Pattern', 'LittleWaveStudiosLLC', 2712, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 15, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618294292/christmas-teddy-bear-accent-mug-plaid' },
  etsysiamesemug: { ...P(311, 'Siamese Cat Autumn Feast Thanksgiving Mug, Vintage Kitchen Scene', 'LittleWaveStudiosLLC', 2712, 'Holiday', 0, 0, ['Sold on Etsy by LittleWaveStudiosLLC', 'Ships from Hialeah, FL', 'Listed Nov 15, 2026']), etsy: true, url: 'https://www.etsy.com/listing/4618278179/siamese-cat-autumn-feast-mug-vintage' },
  santamug: { ...P(205, 'Christmas Santa Claus Ceramic Mugs, 16 oz, Set of 2', 'Sold on Amazon', 2759, 'Holiday', 4.9, 18, ['Ceramic', '16 oz', 'Set of 2']), amazon: true, url: 'https://www.amazon.com/dp/B0FG7WPF8J' },
  gingermug: { ...P(206, 'Bico 3D Gingerbread Man Mugs, Set of 2', 'Bico', 2499, 'Holiday', 4.4, 53, ['Hand-painted stoneware', '9 oz', 'Set of 2']), amazon: true, url: 'https://www.amazon.com/dp/B0D72XNVVL' },
  ornamug: { ...P(207, 'Sliner Red Christmas Snowflake Mugs, 11 oz, Set of 2', 'Sliner', 2098, 'Holiday', 4.5, 61, ['Ceramic', '11 oz', 'Set of 2']), amazon: true, url: 'https://www.amazon.com/dp/B0FRMQB7QH' },
  candymug: { ...P(208, 'Tioncy Christmas Snowflake Glass Coffee Mugs, Set of 2', 'Tioncy', 1999, 'Holiday', 4.3, 33, ['Glass with handle', 'Snowflake print', 'Set of 2']), amazon: true, url: 'https://www.amazon.com/dp/B0DCNMML8R' },
  berryplate: { ...P(209, 'Pfaltzgraff Winterberry Dinner Plates, Set of 4', 'Pfaltzgraff', 4340, 'Holiday', 4.7, 292, ['10.5 in', 'Stoneware', 'Set of 4']), amazon: true, url: 'https://www.amazon.com/dp/B004B8KKHA' },
  plaidthrow: { ...P(210, 'PAVILIA Red Black Buffalo Plaid Sherpa Throw Blanket, 50 x 60', 'PAVILIA', 1999, 'Holiday', 4.7, 7529, ['Sherpa back', '50 x 60 in', 'Machine washable']), amazon: true, url: 'https://www.amazon.com/dp/B07VSMP62P' },
  santafig: { ...P(211, 'Windy Hill 16 in Brown Woodland Santa Figurine', 'Windy Hill', 4995, 'Holiday', 4.8, 190, ['16 in tall', 'Woodland Santa', 'Collectible']), amazon: true, url: 'https://www.amazon.com/dp/B07HCM6MDS' },
  glasstree: { ...P(212, 'Glasseam Mercury Glass Christmas Trees, Silver, Set of 3', 'Glasseam', 3799, 'Holiday', 4.5, 143, ['Mercury glass', 'Set of 3', 'Mantel or table']), amazon: true, url: 'https://www.amazon.com/dp/B0FMR3WKQP' },
  nutcracker: { ...P(213, 'Kurt S. Adler 18 in Hollywood Red & Gold Soldier Nutcracker', 'Kurt S. Adler', 7495, 'Holiday', 5.0, 3, ['18 in tall', 'Red and gold', 'Soldier']), amazon: true, url: 'https://www.amazon.com/dp/B08SBSDDGP' },
  poinsettia: { ...P(214, '365 Blooming Decor 15 in Potted Red Poinsettia in Golden Foil', '365 Blooming Decor', 1997, 'Holiday', 3.8, 61, ['Artificial', '15 in', 'Gold foil pot']), amazon: true, url: 'https://www.amazon.com/dp/B0DGW2WR9P' },
  hangball: { ...P(215, 'Benjia Extra Large Shatterproof Christmas Ball Ornaments', 'Benjia', 9999, 'Holiday', 4.3, 749, ['Oversized', 'Shatterproof', 'Indoor/outdoor']), amazon: true, url: 'https://www.amazon.com/dp/B0CBWQD74T' },
  finial: { ...P(216, 'Mifoci 6 in Mercury Glass Finial Ornaments, Red, Gold & Green, 8 Pcs', 'Mifoci', 2559, 'Holiday', 4.6, 335, ['Mercury glass', '6 in', '8 pieces']), amazon: true, url: 'https://www.amazon.com/dp/B0D629CXRS' },
  starlantern: { ...P(217, 'Hiboom 24 in Paper Star Lanterns with LED Lights, 2 Pack', 'Hiboom', 2699, 'Holiday', 4.3, 112, ['24 in stars', '50 LEDs, 8 modes', '2 pack']), amazon: true, url: 'https://www.amazon.com/dp/B0B56YRTNQ' },
  reindeer: { ...P(218, 'White Deer Figurines with Gold Antlers, 12 in, Set of 2', 'KI Store', 2991, 'Holiday', 4.4, 89, ['Resin', '12 in', 'Standing + sitting']), amazon: true, url: 'https://www.amazon.com/dp/B0FFG77N9Y' },
  litgarland: { ...P(219, 'Pre-Lit 9 ft Christmas Garland with Gold Berries & Balls', 'Sold on Amazon', 3799, 'Holiday', 4.4, 834, ['9 ft', '50 battery LEDs', 'Pinecones + gold balls']), amazon: true, url: 'https://www.amazon.com/dp/B09828R132' },
  drape: { ...P(220, 'Red Ceiling Curtain Drapes, 10 x 20 ft', 'Sold on Amazon', 3999, 'Holiday', 4.4, 58, ['Wrinkle-free polyester', '10 x 20 ft', 'Ceiling or backdrop']), amazon: true, url: 'https://www.amazon.com/dp/B0FHDVL12T' },
  giftbox: { ...P(221, 'ATDAWN Lighted Gift Boxes Christmas Decorations, Set of 3', 'ATDAWN', 2699, 'Holiday', 4.3, 3005, ['Pre-lit', 'Snowflake boxes', 'Set of 3']), amazon: true, url: 'https://www.amazon.com/dp/B08JQ3CCFD' },
  ornbin: { ...P(222, 'Sea Team Vintage Christmas Ball Ornaments, 30 Pcs', 'Sea Team', 2099, 'Holiday', 4.5, 7245, ['Gold, red and green', '2.36 in', '30 pieces']), amazon: true, url: 'https://www.amazon.com/dp/B09Z2MTD95' },
  proespresso: P(194, 'Commercial 2-Group Espresso Machine, Polished Steel & Brass', 'La Marzocco', 1890000, 'Home & Kitchen', 4.8, 412, ['Dual boilers', 'Two group heads + steam wands', 'PID temperature control']),
  smegespresso: P(134, 'Smeg Retro Espresso Machine, Pastel Blue', 'Smeg', 49995, 'Home & Kitchen', 4.4, 3980, ['15-bar pump', 'Steam wand', 'Removable water tank']),
  crown: { ...P(135, 'Art3d High Impact Crown Molding Trim for Ceiling, 10-Pack, 2.25" W, White', 'Art3d', 4999, 'Home & Kitchen', 4.2, 276, ['Covers 47 ft', 'Lightweight polystyrene', 'Interior walls & corners']), amazon: true, url: 'https://www.amazon.com/dp/B0DPW1ZKRK' },
  baseboard: { ...P(136, 'Art3d High-Impact Baseboard Wall Molding Trims, Skirting Board, White', 'Art3d', 5499, 'Home & Kitchen', 4.4, 215, ['56 x 3.2 in, 8-pack', 'Scratch-resistant PVC', 'Glue-on installation']), amazon: true, url: 'https://www.amazon.com/dp/B0DCNL68WX' },
  irongate: { ...P(137, 'Plow & Hearth Montebello Arch Metal Garden Arbor Double Gate, 7 ft, Gunmetal Black', 'Plow & Hearth', 25199, 'Patio & Garden', 4.3, 530, ['Powder-coated steel', 'Arched double gate', '7 ft tall']), amazon: true, url: 'https://www.amazon.com/dp/B00AISU5DQ' },
  lantern: { ...P(181, 'Solar Path Lantern, Black Metal with Frosted Glass, Set of 4', 'Brightech', 5999, 'Patio & Garden', 4.5, 3870, ['Solar powered, auto on at dusk', 'Weatherproof metal frame', '14 in tall']), amazon: true },
  postcard: { ...P(190, 'Greetings from Maple Street Postcards, Black & Gold, Pack of 8', 'Maple Market', 999, 'Cards & Gifts', 4.7, 412, ['Heavy 16 pt card stock', 'Gold foil-style art, blank back for writing', '6 x 4 in, custom prints available']) },
  birthdaycard: { ...P(191, 'Happy Birthday Folded Greeting Card with Envelope', 'Maple Market', 599, 'Cards & Gifts', 4.8, 1290, ['5 x 7 in, blank inside left', 'Black with gold lettering', 'Custom front and inside prints']) },
  thankscard: { ...P(192, 'Thank You Folded Greeting Card with Envelope', 'Maple Market', 549, 'Cards & Gifts', 4.8, 987, ['5 x 7 in folded card', 'Black and gold art', 'Custom front and inside prints']) },
  holidaycard: { ...P(193, "Season's Greetings Holiday Card with Envelope", 'Maple Market', 599, 'Cards & Gifts', 4.7, 655, ['5 x 7 in folded card', 'Gold lettering on black', 'Custom front and inside prints']) },
  flowers: { ...P(138, 'Mixed Annual Flower Bed Collection, Red, Yellow, Pink & Purple, 6 Plants', 'Proven Winners', 4999, 'Patio & Garden', 4.5, 2140, ['Full sun', 'Blooms spring to frost', 'Ready to plant']), amazon: true },
  curvesofa: { ...P(139, 'Curved Boucle Channel-Tufted Modular Sectional Sofa, Cream', 'Castlery', 289900, 'Furniture', 4.6, 1320, ['Bouclé upholstery', 'Channel-tufted modules', '3 accent pillows included']), amazon: true },
  boucleottoman: { ...P(140, 'Round Boucle Ottoman with Wood Legs, Cream', 'Christopher Knight Home', 12999, 'Furniture', 4.5, 2870, ['Bouclé upholstery', 'Solid wood legs', '18 in tall']), amazon: true },
  diamondrug: { ...P(141, 'Beige Diamond Trellis Tassel Area Rug, 8 x 10 ft', 'nuLOOM', 21999, 'Home & Kitchen', 4.5, 6410, ['Hand-loomed look', 'Tassel fringe', 'Low pile, easy clean']), amazon: true },
};

export const AMAZON_TAG = 'littlewavestu-20';
export const amazonUrl = (p) => {
  const u = new URL(p.url || 'https://www.amazon.com/s?k=' + encodeURIComponent(p.title));
  if (/(^|\.)amazon\.[a-z.]+$/.test(u.hostname)) u.searchParams.set('tag', AMAZON_TAG);
  return u.toString();
};

// Trim profiles (x = out from the wall, y = up), extruded along +z. Crown hangs from y = 0 down.
export function moldingGeometry(kind, len) {
  const s = new THREE.Shape();
  if (kind === 'crown') { s.moveTo(0, -0.085); s.lineTo(0.012, -0.085); s.lineTo(0.014, -0.072); s.quadraticCurveTo(0.02, -0.022, 0.07, -0.014); s.lineTo(0.08, -0.008); s.lineTo(0.085, 0); s.lineTo(0, 0); }
  else { s.moveTo(0, 0); s.lineTo(0.017, 0); s.lineTo(0.017, 0.07); s.quadraticCurveTo(0.017, 0.088, 0.007, 0.094); s.lineTo(0.007, 0.104); s.lineTo(0, 0.106); }
  return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 6 });
}
export const trimMaterial = () => new THREE.MeshStandardMaterial({ color: 0xf6f5f1, roughness: 0.42 });

export const money = (cents) => '$' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const M = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...opts });
let stoolWood; const stoolWoodTex = () => { if (!stoolWood) { stoolWood = new THREE.TextureLoader().load('textures/stoolwood.jpg'); stoolWood.colorSpace = THREE.SRGBColorSpace; stoolWood.wrapS = stoolWood.wrapT = THREE.RepeatWrapping; } return stoolWood; };
function box(g, w, h, d, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? M(c) : c);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function cyl(g, rt, rb, h, c, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? M(c) : c);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function sphere(g, r, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), typeof c === 'number' ? M(c) : c);
  m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}
function rb(g, w, h, d, c, x = 0, y = 0, z = 0, r = 0.05) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), typeof c === 'number' ? M(c) : c);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function lathe(g, pts, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 40), typeof c === 'number' ? M(c) : c);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
const smegBlue = () => M(0xa9cfdc, { roughness: 0.22, metalness: 0.05 }), chrome = () => M(0xe4e6e8, { metalness: 1, roughness: 0.12 });
const smegBadge = (g, x, y, z, w = 0.09) => box(g, w, 0.022, 0.006, chrome(), x, y, z);
const metal = (c) => M(c, { metalness: 0.85, roughness: 0.28 });
const glass = (c, o = 0.55) => M(c, { transparent: true, opacity: o, roughness: 0.05 });


// ---------- wall art ----------
const artCache = {};
function artTex(key, w, h, draw) {
  if (artCache[key]) return artCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (artCache[key] = t);
}

// ---------- bouclé sofa, ottoman and tassel rug ----------
let boucleTex = null;
const boucle = (color = 0xe9e4da) => {
  boucleTex ||= artTex('boucle', 128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const v = 90 + Math.random() * 120 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 0.8 + Math.random() * 1.6, 0, 7); g.fill(); } });
  boucleTex.wrapS = boucleTex.wrapT = THREE.RepeatWrapping; boucleTex.repeat.set(3, 3);
  return M(color, { roughness: 1, bumpMap: boucleTex, bumpScale: 1.5 });
};
const waves = (pal, tilt = 0.15, freq = 5) => (g, w, h) => {
  g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
  const yAt = (x, base, k) => base + Math.sin(x / w * freq + k * 1.3) * h * 0.09 + Math.sin(x / w * freq * 2.3 + k) * h * 0.025 - (x / w - 0.5) * h * tilt;
  for (let i = 1; i < pal.length; i++) { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, yAt(x, h * i / pal.length, i)); g.lineTo(w, h); g.closePath(); g.fillStyle = pal[i]; g.fill(); }
  for (let k = 0; k < 220; k++) { const y0 = (k / 220) * h * 1.3 - h * 0.15; g.beginPath(); for (let x = 0; x <= w; x += 6) { const y = yAt(x, y0, k / 40); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.13)'; g.lineWidth = 1.5 + (k % 3); g.stroke(); }
};
const artPlane = (g, w, h, tex, y, z, opts = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M(0xffffff, { map: tex, bumpMap: tex, bumpScale: 1.5, roughness: 0.95, ...opts })); m.position.set(0, y, z); m.receiveShadow = true; g.add(m); return m; };
const canvasArt = (g, w, h, tex, frame = 0x151515) => { box(g, w + 0.07, h + 0.07, 0.045, M(frame, { roughness: 0.45, metalness: 0.2 })); box(g, w, h, 0.05, 0xece6da, 0, 0.035, 0.005); artPlane(g, w, h, tex, h / 2 + 0.035, 0.032); };
const BW = {
  mount: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(1, '#888'); g.fillStyle = gr; g.fillRect(0, 0, w, h); [['#6a6a6a', 0.45], ['#3c3c3c', 0.6], ['#161616', 0.78]].forEach(([c, b], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * b - Math.abs(Math.sin(x / w * (3 + i) + i)) * h * 0.18); g.lineTo(w, h); g.fill(); }); },
  fog: (g, w, h) => { g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) { const x = (i * 37 + r * 13) % w, tw = 8 + (i % 4) * 4, th = h * (0.15 + ((i * 7) % 5) * 0.05); g.fillStyle = ['#8a8a8a', '#4a4a4a', '#141414'][r]; g.beginPath(); g.moveTo(x, h * (0.55 + r * 0.15) - th); g.lineTo(x - tw, h); g.lineTo(x + tw, h); g.fill(); } },
  dune: (g, w, h) => { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(0, h * 0.3, w, h); gr.addColorStop(0, ['#555', '#333', '#1a1a1a', '#0a0a0a'][i]); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (0.35 + i * 0.15) + Math.sin(x / w * 3 + i * 2) * h * 0.08); g.lineTo(w, h); g.fill(); } },
  sea: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(0.55, '#b5b5b5'); gr.addColorStop(0.56, '#3a3a3a'); gr.addColorStop(1, '#101010'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 60; i++) g.fillRect((i * 53) % w, h * 0.6 + ((i * 29) % (h * 0.38)), 18, 2); },
  tree: (g, w, h) => { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; const br = (x, y, a, l, d) => { if (d > 7) return; const x2 = x + Math.cos(a) * l, y2 = y - Math.sin(a) * l; g.lineWidth = 9 - d; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); br(x2, y2, a + 0.45, l * 0.72, d + 1); br(x2, y2, a - 0.38, l * 0.7, d + 1); }; br(w / 2, h, Math.PI / 2, h * 0.28, 0); },
  face: (g, w, h) => { g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.5, h * 0.4, 5, w * 0.5, h * 0.45, w * 0.45); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(w * 0.5, h * 0.42, w * 0.22, h * 0.28, 0, 0, 7); g.fill(); g.fillStyle = '#5a5a5a'; g.fillRect(w * 0.38, h * 0.68, w * 0.24, h * 0.35); },
};
const photoTex = (k) => artTex('bw-' + k, 256, 320, BW[k]);
function gallerySet(g, frames, frameM) {
  for (const [x, y, w, h, k] of frames) {
    box(g, w, h, 0.035, frameM, x, y);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), M(0xf7f5f0, { roughness: 0.9 })); mat.position.set(x, y + h / 2, 0.0185); g.add(mat);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry((w - 0.05) * 0.62, (h - 0.05) * 0.62), M(0xffffff, { map: photoTex(k), roughness: 0.4 })); ph.position.set(x, y + h / 2, 0.019); g.add(ph);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), M(0xffffff, { transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0.6 })); gl.position.set(x, y + h / 2, 0.02); g.add(gl);
  }
}

// Printable cards: each face is a flat image in cards/ (swap the JPEGs to customize). userData.anim(t) plays the open/flip loop.
const cardTex = new Map(), cardLoader = new THREE.TextureLoader();
function cardMat(url) { let t = cardTex.get(url); if (!t) { t = cardLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cardTex.set(url, t); } return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); }
function cardFace(parent, w, h, mat, x, y, z, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; parent.add(m); return m; }
const ease = (o) => o * o * (3 - 2 * o), pulse = (p, a, b, c) => (p < a ? p / a : p < b ? 1 : p < c ? 1 - (p - b) / (c - b) : 0);
function greetingCard(g, k) {
  const w = 0.127, h = 0.178, tilt = new THREE.Group(); tilt.rotation.x = -0.12; g.add(tilt);
  cardFace(tilt, w, h, cardMat(`cards/${k}-inside.jpg`), 0, h / 2, 0, 0); cardFace(tilt, w, h, M(0xf6f0e4, { roughness: 0.85 }), 0, h / 2, -0.001, Math.PI);
  const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, 0.002); hinge.rotation.y = -0.35; tilt.add(hinge);
  cardFace(hinge, w, h, cardMat(`cards/${k}-front.jpg`), w / 2, h / 2, 0.001, 0); cardFace(hinge, w, h, M(0xf6f0e4, { roughness: 0.85 }), w / 2, h / 2, 0, Math.PI);
  hinge.userData.anim = (t) => { hinge.rotation.y = -0.35 - ease(pulse((t % 6) / 6, 0.15, 0.6, 0.75)) * 2.3; };
}
function postcard(g) {
  const w = 0.152, h = 0.102, p = new THREE.Group(); p.position.y = h / 2 + 0.004; p.rotation.x = -0.12; g.add(p);
  cardFace(p, w, h, cardMat('cards/postcard-front.jpg'), 0, 0, 0.0005, 0); cardFace(p, w, h, cardMat('cards/postcard-back.jpg'), 0, 0, -0.0005, Math.PI);
  p.userData.anim = (t) => { p.rotation.y = ease(pulse((t % 6) / 6, 0.15, 0.5, 0.65)) * Math.PI; };
}

// Simple stand-in models built from primitives. Each sits on y=0 and faces +z.
// ---------- Christmas shop helpers ----------
const xTex = {};
const xCanvas = (k, w, h, draw) => xTex[k] || (xTex[k] = (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
const plaidTex = () => xCanvas('plaid', 128, 128, (x, w) => { x.fillStyle = '#a3182a'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(20,60,35,.75)'; for (const o of [16, 80]) { x.fillRect(o, 0, 26, w); x.fillRect(0, o, w, 26); } x.fillStyle = 'rgba(0,0,0,.35)'; for (const o of [56, 120]) { x.fillRect(o, 0, 4, w); x.fillRect(0, o, w, 4); } x.fillStyle = 'rgba(255,255,255,.5)'; for (const o of [6, 66]) { x.fillRect(o, 0, 2, w); x.fillRect(0, o, w, 2); } });
let xs = 1; const xr = () => { xs = (xs * 16807) % 2147483647; return (xs - 1) / 2147483646; };
// instanced dots: one mesh for many small spheres (ornaments, lights, berries, needle tufts)
function dots(g, pts, r, mat, seg = 8, sy = 1) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), typeof mat === 'number' ? M(mat) : mat, pts.length), o = new THREE.Object3D();
  pts.forEach(([x, y, z, s = 1], i) => { o.position.set(x, y, z); o.scale.set(s, s * sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); return m;
}
// Christmas bulbs twinkle: each light fades in and out on its own phase (seeded from its position), like stars.
export const twinkleTime = { value: 0 };
export function twinkle(mat) {
  mat.customProgramCacheKey = () => 'twinkle-' + mat.type;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = twinkleTime;
    sh.vertexShader = 'uniform float uTime;\nvarying float vTw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      ip += modelMatrix[3].xyz;
      float ph = fract(sin(dot(ip, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vTw = 0.12 + 0.88 * pow(0.5 + 0.5 * sin(uTime * (0.7 + ph * 1.8) + ph * 6.2832), 2.0);`);
    sh.fragmentShader = 'varying float vTw;\n' + (mat.isMeshBasicMaterial
      ? sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTw;')
      : sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vTw; diffuseColor.rgb *= 0.55 + 0.45 * vTw;'));
  };
  return mat;
}
const ledM = () => twinkle(M(0xffe2a0, { emissive: 0xffc35a, emissiveIntensity: 2.2 }));
// cone-layered fir; returns surface points for ornaments
function fir(g, H, R, color, seed, layers = 7) {
  xs = seed; const pts = [], mat = M(color, { roughness: 0.95, flatShading: true });
  for (let i = 0; i < layers; i++) {
    const t = i / layers, y0 = 0.25 + t * (H - 0.45), lr = R * (1 - t * 0.85), lh = (H - 0.25) / layers * 1.9;
    const c = new THREE.Mesh(new THREE.ConeGeometry(lr, lh, 13, 1), mat); c.position.y = y0 + lh / 2; c.rotation.y = xr() * 6.28; c.castShadow = true; g.add(c);
    for (let k = 0; k < 16 - i * 1.6; k++) { const a = xr() * 6.283, f = 0.15 + xr() * 0.55, rr = lr * (1 - f) * 1.04; pts.push([Math.sin(a) * rr, y0 + lh * f, Math.cos(a) * rr]); }
  }
  return pts;
}
function xmug(g, x, z, side, inner, handle, r = 0.045, h = 0.1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 24, 1, true), side); m.position.set(x, h / 2, z); m.castShadow = true; g.add(m);
  const t = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 24), M(inner, { roughness: 0.3 })); t.rotation.x = -Math.PI / 2; t.position.set(x, h - 0.008, z); g.add(t);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(h * 0.27, 0.008, 8, 16), typeof handle === 'number' ? M(handle, { roughness: 0.3 }) : handle); hd.position.set(x + r + 0.01, h * 0.52, z); g.add(hd);
}
// Real Etsy listings: the listing photo, cropped to the product, is the printed face of a simple 3D shape.
const etsyMat = (id, [u0, u1, v0, v1], o = {}) => {
  const k = `etsy/${id}.jpg#${u0},${v0}`; let t = cardTex.get(k);
  if (!t) { t = cardLoader.load(`etsy/${id}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(u1 - u0, v1 - v0); t.offset.set(u0, v0); cardTex.set(k, t); }
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, ...o });
};
function etsyMug(g, id, crop, inner) {
  const r = 0.045, h = 0.1; xmug(g, 0, 0, M(0xffffff, { roughness: 0.3 }), inner, inner, r, h);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.004, r * 0.924, h * 0.86, 32, 1, true, -1.45, 2.9), etsyMat(id, crop, { roughness: 0.3 }));
  f.position.y = h / 2; f.castShadow = true; g.add(f);
}
// a slab with the photo on one face (single-material meshes: hover highlight clones each mesh's material)
function etsySlab(g, id, crop, w, h, d, body, y, tilt, top = false) {
  const p = new THREE.Group(); p.position.y = y; p.rotation.x = tilt; g.add(p);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(body, { roughness: 1 })); m.castShadow = true; p.add(m);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, top ? d * 0.98 : h * 0.98), etsyMat(id, crop, { roughness: 0.9 }));
  if (top) { f.rotation.x = -Math.PI / 2; f.position.y = h / 2 + 0.001; } else f.position.z = d / 2 + 0.001;
  p.add(f);
}
const etsyMagnet = (g, id, crop) => etsySlab(g, id, crop, 0.12, 0.078, 0.005, 0xf4f1ea, 0.04, -0.18);
const etsyPatch = (g, id, crop) => etsySlab(g, id, crop, 0.13, 0.087, 0.006, 0x2a2a2a, 0.045, -0.18);
const etsyPillow = (g, id, crop) => etsySlab(g, id, crop, 0.42, 0.42, 0.12, 0xd9d3c7, 0.21, -0.1);
const etsyPetbed = (g, id, crop) => etsySlab(g, id, crop, 0.76, 0.14, 0.64, 0x223a5e, 0.07, 0, true);
const mugTex = (k, bg, draw) => M(0xffffff, { roughness: 0.3, map: xCanvas(k, 256, 96, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) draw(x, 32 + i * 64, h / 2); }) });

export const builders = {
  postcard: (g) => postcard(g),
  birthdaycard: (g) => greetingCard(g, 'birthday'),
  thankscard: (g) => greetingCard(g, 'thanks'),
  holidaycard: (g) => greetingCard(g, 'holiday'),
  waveart: (g) => canvasArt(g, 1.8, 0.9, artTex('wave', 1024, 512, waves(['#f4efe6', '#e2d8c8', '#b9ad9b', '#7d7468', '#3f3a35', '#22201e']))),
  sagewave: (g) => canvasArt(g, 1.6, 0.8, artTex('sage', 1024, 512, waves(['#eee8dc', '#a9b6ad', '#7f948b', '#d9c6a5', '#b79a74', '#f2ece1'], -0.25, 6))),
  plasterart: (g) => canvasArt(g, 1.6, 0.8, artTex('plaster', 1024, 512, waves(['#f7f2e8', '#e3d6c3', '#f4eee4', '#d6c6ae', '#faf6ef'], 0.4, 4)), 0x6b5a48),
  woodart: (g) => {
    const t = artTex('wood', 360, 512, (c, w, h) => { c.fillStyle = '#3b2618'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${i % 2 ? '90,60,38' : '28,18,10'},0.35)`; c.lineWidth = 1 + (i % 3); const x = (i * 13.7) % w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.7, x + 3, h); c.stroke(); }
      c.strokeStyle = '#6b4a30'; c.lineWidth = 7; c.beginPath(); c.arc(w * 0.38, 0, w * 0.5, 0.15, Math.PI - 0.6); c.stroke(); c.strokeRect(w * 0.12, h * 0.62, w * 0.76, 2); c.beginPath(); c.arc(w * 0.3, h * 0.62, w * 0.32, 0, Math.PI); c.stroke(); c.beginPath(); c.moveTo(w * 0.62, h * 0.25); c.lineTo(w * 0.62, h * 0.95); c.stroke(); c.beginPath(); c.arc(w * 1.1, h * 0.55, w * 0.42, Math.PI * 0.6, Math.PI * 1.4); c.stroke(); });
    box(g, 0.74, 1.04, 0.05, M(0x24170e, { roughness: 0.7 })); artPlane(g, 0.68, 0.98, t, 0.52, 0.026, { roughness: 0.75 });
  },
  wireart: (g) => {
    const gold = M(0xd4af37, { metalness: 0.9, roughness: 0.28, emissive: 0x3a2a08, emissiveIntensity: 0.4 });
    for (let k = 0; k < 16; k++) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = -0.95 + u * 1.9, env = Math.sin(u * Math.PI); pts.push(new THREE.Vector3(x, 0.4 + env * (Math.sin(u * 7 + k * 0.22) * 0.16 + (k - 8) * 0.018), 0.02 + env * 0.05 * Math.sin(u * 5 + k * 0.4))); }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.005, 5), gold); m.castShadow = true; g.add(m); }
  },
  geoart: (g) => {
    const dark = M(0x2a2b2d, { roughness: 0.55, metalness: 0.3 }), bronze = M(0x6e5a44, { roughness: 0.45, metalness: 0.5 }), led = M(0xffd9a0, { emissive: 0xffb860, emissiveIntensity: 2.2 });
    for (const px of [-0.66, 0, 0.66]) { box(g, 0.6, 0.9, 0.03, led, px, 0, -0.005); box(g, 0.56, 0.86, 0.05, dark, px, 0.02, 0.01);
      [[-0.12, 0.55, 0.26, 0.3, bronze], [0.1, 0.18, 0.3, 0.38, dark], [-0.1, 0.1, 0.2, 0.22, bronze], [0.12, 0.6, 0.18, 0.22, dark]].forEach(([x, y, w, h, m], i) => { box(g, w + 0.02, h + 0.02, 0.02, led, px + x, y - 0.01, 0.04); box(g, w, h, 0.05 + i * 0.01, m, px + x, y, 0.05); }); }
  },
  triptych: (g) => {
    const frame = M(0x5a3d29, { roughness: 0.55 });
    [['arch', -0.62], ['blob', 0], ['moon', 0.62]].forEach(([k, x]) => {
      const t = artTex('tri-' + k, 256, 384, (c, w, h) => { c.fillStyle = '#efe9df'; c.fillRect(0, 0, w, h); c.lineWidth = 10; c.strokeStyle = '#fbf8f3'; c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 8; c.shadowOffsetX = 3; c.shadowOffsetY = 3;
        if (k === 'arch') { c.beginPath(); c.arc(w / 2, h * 0.25, w * 0.25, Math.PI, 0); c.lineTo(w * 0.75, h * 0.3); c.stroke(); c.beginPath(); c.arc(w / 2, h * 0.45, w * 0.08, 0, 7); c.stroke(); c.beginPath(); c.arc(w / 2, h * 0.75, w * 0.25, Math.PI, 0); c.moveTo(w * 0.25, h * 0.75); c.lineTo(w * 0.25, h * 0.9); c.moveTo(w * 0.75, h * 0.75); c.lineTo(w * 0.75, h * 0.9); c.stroke(); }
        else if (k === 'blob') { for (let i = 0; i < 9; i++) { c.lineWidth = 4; c.beginPath(); c.ellipse(w / 2, h * 0.3, w * (0.06 + i * 0.03), h * (0.05 + i * 0.02), 0.3, 0, 7); c.stroke(); c.beginPath(); c.ellipse(w / 2, h * 0.7, w * (0.06 + i * 0.03), h * (0.05 + i * 0.02), -0.3, 0, 7); c.stroke(); } }
        else { c.beginPath(); c.arc(-w * 0.1, h / 2, w * 0.45, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(w * 1.1, h / 2, w * 0.45, Math.PI - 0.9, Math.PI + 0.9); c.stroke(); } });
      box(g, 0.52, 0.76, 0.04, frame, x); artPlane(g, 0.47, 0.71, t, 0.38, 0.021);
    });
  },
  vines: (g) => canvasArt(g, 1.3, 0.65, artTex('vines', 1024, 512, (c, w, h) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, h);
    for (let v = 0; v < 46; v++) { const x0 = (v * 22.3) % w, len = h * (0.35 + ((v * 7) % 6) * 0.1); for (let y = 0; y < len; y += 9) { const x = x0 + Math.sin(y / 30 + v) * 6; c.fillStyle = ['#6f8f6a', '#8fae86', '#4f6f4c', '#a4bf9a'][(v + y) % 4]; c.beginPath(); c.ellipse(x + (y % 18 ? 5 : -5), y, 5, 3, (y % 18 ? 0.6 : -0.6), 0, 7); c.fill(); } } }), 0xb08a3c),
  gallery: (g) => gallerySet(g, [[-0.6, 0, 0.6, 0.8, 'face'], [0.05, 0.42, 0.42, 0.5, 'mount'], [0.55, 0.42, 0.42, 0.5, 'tree'], [0.05, -0.12, 0.42, 0.48, 'fog'], [0.55, -0.12, 0.42, 0.48, 'sea']].map(([x, y, w, h, k]) => [x, y + 0.12, w, h, k]), M(0x111111, { roughness: 0.4 })),
  galleryoak: (g) => gallerySet(g, [[-0.6, 0.32, 0.55, 0.55, 'mount'], [0.08, 0.3, 0.6, 0.72, 'face'], [0.6, 0.72, 0.26, 0.3, 'tree'], [0.6, 0.32, 0.3, 0.34, 'sea'], [-0.2, -0.32, 0.75, 0.56, 'fog'], [0.55, -0.32, 0.45, 0.52, 'dune']].map(([x, y, w, h, k]) => [x, y + 0.32, w, h, k]), M(0xa87446, { roughness: 0.45, metalness: 0.3 })),
  speaker: (g) => { cyl(g, 0.11, 0.12, 0.26, 0x2d2d33); cyl(g, 0.105, 0.105, 0.01, M(0x00c8ff, { emissive: 0x00aaff, emissiveIntensity: 1.5 }), 0, 0.26); },
  headphones: (g) => {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 24, Math.PI), M(0x222222)); b.position.y = 0.04; b.rotation.x = -Math.PI / 2.3; g.add(b);
    for (const a of [-0.11, 0.11]) { const c = cyl(g, 0.05, 0.05, 0.04, 0x333333, a); c.rotation.z = Math.PI / 2; c.position.y = 0.05; }
  },
  charger: (g) => { box(g, 0.07, 0.07, 0.04, 0xf5f5f5); box(g, 0.01, 0.02, 0.005, 0x777777, -0.015, 0.025, 0.022); },
  cookware: (g) => { cyl(g, 0.16, 0.15, 0.16, metal(0xc8c8c8)); cyl(g, 0.165, 0.165, 0.015, metal(0xaaaaaa), 0, 0.16); box(g, 0.22, 0.02, 0.03, 0x222222, 0.26, 0.12); cyl(g, 0.017, 0.017, 0.04, 0x222222, 0, 0.175); },
  kettle: (g) => {
    cyl(g, 0.09, 0.11, 0.22, metal(0xeeeeee)); cyl(g, 0.11, 0.11, 0.02, 0x222222);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 16, Math.PI), M(0x222222)); h.rotation.z = -Math.PI / 2; h.position.set(0.1, 0.13, 0); g.add(h);
  },
  sheets: (g) => { box(g, 0.45, 0.06, 0.35, 0xa8c6e5); box(g, 0.45, 0.06, 0.35, 0xffffff, 0, 0.06); box(g, 0.45, 0.06, 0.35, 0xa8c6e5, 0, 0.12); },
  shoes: (g) => { for (const a of [-0.09, 0.09]) { box(g, 0.11, 0.08, 0.28, 0x333333, a); box(g, 0.11, 0.06, 0.12, 0xff6b35, a, 0.08, -0.07); box(g, 0.115, 0.02, 0.29, 0xffffff, a); } },
  jacket: (g) => {
    box(g, 0.45, 0.6, 0.18, 0x1f3a5f);
    for (const a of [-0.29, 0.29]) { const s = box(g, 0.12, 0.55, 0.14, 0x1f3a5f, a, 0.02); s.rotation.z = a > 0 ? 0.12 : -0.12; }
    for (let i = 0; i < 4; i++) box(g, 0.46, 0.015, 0.185, 0x16304f, 0, 0.12 + i * 0.13);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), M(0x888888)); hook.position.y = 0.66; g.add(hook);
  },
  serum: (g) => { cyl(g, 0.025, 0.025, 0.09, glass(0xd4881e, 0.9)); cyl(g, 0.012, 0.018, 0.04, 0x111111, 0, 0.09); },
  toothbrush: (g) => { cyl(g, 0.04, 0.045, 0.06, 0xffffff); cyl(g, 0.015, 0.015, 0.2, 0x2e86de, 0, 0.06); },
  coffee: (g) => { box(g, 0.18, 0.28, 0.09, 0x5d3a1a); box(g, 0.12, 0.08, 0.002, 0xe8d5b0, 0, 0.12, 0.046); },
  nuts: (g) => { cyl(g, 0.08, 0.08, 0.18, glass(0xe5c07b, 0.9)); cyl(g, 0.082, 0.082, 0.04, 0x1f4e9c, 0, 0.18); },
  tv: (g) => { box(g, 0.34, 0.03, 0.2, 0x222222); box(g, 0.06, 0.1, 0.04, 0x222222, 0, 0.03); box(g, 1.3, 0.78, 0.045, 0x0a0a0c, 0, 0.1); box(g, 1.25, 0.72, 0.05, 0x16263f, 0, 0.13); },
  habits: (g) => { box(g, 0.18, 0.25, 0.05, 0xf4f1ea); box(g, 0.18, 0.06, 0.051, 0x111111, 0, 0.12); },
  money: (g) => { box(g, 0.16, 0.22, 0.05, 0x2e7d32); box(g, 0.16, 0.04, 0.051, 0xf1c40f, 0, 0.1); },
  lego: (g) => { box(g, 0.45, 0.3, 0.12, 0xf7c600); box(g, 0.3, 0.15, 0.005, 0xd62d20, 0, 0.1, 0.062); for (let i = 0; i < 3; i++) cyl(g, 0.03, 0.03, 0.03, 0xd62d20, -0.1 + i * 0.1, 0.3); },
  game: (g) => { box(g, 0.42, 0.07, 0.42, 0xc0392b); box(g, 0.3, 0.005, 0.3, 0xf1c40f, 0, 0.07); },
  yoga: (g) => { box(g, 0.6, 0.008, 1.7, 0x7e57c2); const r = cyl(g, 0.07, 0.07, 0.6, 0x7e57c2, 0, 0.07, -0.85); r.rotation.z = Math.PI / 2; r.position.y = 0.07; },
  dumbbells: (g) => {
    for (const a of [-0.22, 0.22]) {
      const b = cyl(g, 0.015, 0.015, 0.32, 0x888888, a); b.rotation.x = Math.PI / 2; b.position.y = 0.07;
      for (const z of [-0.11, 0.11]) { const p = cyl(g, 0.07, 0.07, 0.08, 0x1a1a1a, a, 0, z); p.rotation.x = Math.PI / 2; p.position.y = 0.07; }
    }
  },
  dogfood: (g) => { box(g, 0.42, 0.6, 0.18, 0x1d4e89); box(g, 0.3, 0.2, 0.005, 0xffffff, 0, 0.3, 0.092); },
  litter: (g) => {
    box(g, 0.6, 0.25, 0.45, 0x9aa0a6);
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xd8dce0)); d.scale.set(1, 0.8, 0.75); d.position.y = 0.25; d.castShadow = true; g.add(d);
  },
  pens: (g) => { cyl(g, 0.05, 0.045, 0.1, 0x444444); [0xe74c3c, 0x3498db, 0x2ecc71, 0x9b59b6, 0xf1c40f].forEach((c, i) => { const p = cyl(g, 0.006, 0.006, 0.15, c, Math.cos(i * 1.3) * 0.025, 0.02, Math.sin(i * 1.3) * 0.025); p.rotation.z = (i - 2) * 0.08; }); },
  chair: (g) => {
    cyl(g, 0.03, 0.03, 0.45, 0x333333);
    for (let i = 0; i < 5; i++) { const l = box(g, 0.32, 0.03, 0.04, 0x222222); l.rotation.y = i * Math.PI * 2 / 5; l.position.set(Math.cos(i * 1.256) * 0.15, 0.02, -Math.sin(i * 1.256) * 0.15); }
    box(g, 0.5, 0.08, 0.48, 0x2b2b2b, 0, 0.45); box(g, 0.48, 0.6, 0.05, M(0x3a3a3a, { roughness: 0.95 }), 0, 0.55, -0.24);
    for (const a of [-0.27, 0.27]) box(g, 0.04, 0.2, 0.3, 0x222222, a, 0.5);
  },
  toaster: (g) => { box(g, 0.28, 0.18, 0.16, metal(0xd0d0d0)); for (const a of [-0.05, 0.05]) box(g, 0.2, 0.005, 0.03, 0x111111, 0, 0.18, a); box(g, 0.02, 0.04, 0.02, 0x111111, 0.15, 0.1); },
  blender: (g) => { box(g, 0.16, 0.12, 0.16, 0x222222); cyl(g, 0.06, 0.075, 0.26, glass(0xddeeff, 0.5), 0, 0.12); cyl(g, 0.065, 0.065, 0.03, 0x222222, 0, 0.38); },
  mugs: (g) => {
    [0xe76f51, 0x2a9d8f, 0xe9c46a, 0x264653].forEach((c, i) => {
      const x = (i % 2) * 0.12 - 0.06, z = Math.floor(i / 2) * 0.12 - 0.06; cyl(g, 0.045, 0.045, 0.1, c, x, 0, z);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 12), M(c)); h.position.set(x + 0.05, 0.05, z); g.add(h);
    });
  },
  lamp: (g) => { cyl(g, 0.08, 0.1, 0.03, 0xf0e6d6); sphere(g, 0.09, 0x6c8ea4, 0, 0.13); cyl(g, 0.012, 0.012, 0.15, 0xc9a227, 0, 0.2); cyl(g, 0.11, 0.17, 0.2, M(0xf6efe0, { emissive: 0xffe6b0, emissiveIntensity: 0.6 }), 0, 0.33); },
  candle: (g) => { cyl(g, 0.05, 0.05, 0.1, glass(0xfff4d6, 0.8)); cyl(g, 0.004, 0.004, 0.02, 0x222222, 0, 0.1); sphere(g, 0.012, M(0xffb347, { emissive: 0xff9900, emissiveIntensity: 2 }), 0, 0.125); },
  vase: (g) => { const v = new THREE.Mesh(new THREE.LatheGeometry([0.04, 0.08, 0.1, 0.08, 0.04, 0.035, 0.045].map((r, i) => new THREE.Vector2(r, i * 0.045)), 20), M(0xd9c5b2, { roughness: 0.9 })); v.castShadow = true; g.add(v); for (let i = 0; i < 3; i++) { const s = cyl(g, 0.004, 0.004, 0.2, 0x6b8e23, (i - 1) * 0.02, 0.27); s.rotation.z = (i - 1) * 0.25; } },
  pillow: (g) => { const p = box(g, 0.42, 0.42, 0.12, M(0xb5838d, { roughness: 1 })); p.scale.set(1, 1, 1); p.rotation.x = -0.25; p.position.y = 0.2; },
  frame: (g) => { const f = box(g, 0.22, 0.28, 0.02, 0x5b3a1e); f.rotation.x = -0.15; const p = box(g, 0.17, 0.22, 0.004, M(0x8fb8de), 0, 0.03, 0.012); p.rotation.x = -0.15; },
  mouse: (g) => { const m = sphere(g, 0.05, 0x333333, 0, 0.02, 0); m.scale.set(0.65, 0.4, 1); },
  laptopstand: (g) => { box(g, 0.28, 0.01, 0.22, metal(0xb8bcc2), 0, 0.12); const l = box(g, 0.02, 0.12, 0.2, metal(0xb8bcc2), -0.12); l.rotation.x = 0.0; box(g, 0.02, 0.12, 0.2, metal(0xb8bcc2), 0.12); box(g, 0.3, 0.012, 0.21, 0x2b2b2b, 0, 0.13); },
  plantpot: (g) => { cyl(g, 0.1, 0.08, 0.16, 0xf2efe8); for (let i = 0; i < 6; i++) { const l = box(g, 0.03, 0.35 + (i % 3) * 0.06, 0.01, 0x3e7b3a, Math.cos(i) * 0.04, 0.14, Math.sin(i) * 0.04); l.rotation.set(Math.sin(i) * 0.2, i, Math.cos(i) * 0.2); } },
  basketball: (g) => { sphere(g, 0.12, M(0xe86a17, { roughness: 0.9 }), 0, 0.12); const r = new THREE.Mesh(new THREE.TorusGeometry(0.121, 0.004, 6, 30), M(0x222222)); r.position.y = 0.12; g.add(r); },
  glasses: (g) => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.08; cyl(g, 0.03, 0.03, 0.005, glass(0xffffff, 0.6), x); cyl(g, 0.004, 0.004, 0.09, glass(0xffffff, 0.6), x, 0.005); cyl(g, 0.035, 0.022, 0.08, glass(0xf3f0ff, 0.45), x, 0.095); } },
  board: (g) => { box(g, 0.42, 0.025, 0.28, 0xc8a165); box(g, 0.3, 0.002, 0.16, 0xb48a4f, 0, 0.025); },
  bottle: (g) => { cyl(g, 0.045, 0.045, 0.26, metal(0x2a9d8f)); cyl(g, 0.03, 0.03, 0.04, 0x222222, 0, 0.26); },
  plush: (g) => { sphere(g, 0.12, 0xa0522d, 0, 0.12); sphere(g, 0.085, 0xa0522d, 0, 0.29); for (const a of [-0.06, 0.06]) sphere(g, 0.03, 0x8b4513, a, 0.36); sphere(g, 0.03, 0xdeb887, 0, 0.28, 0.07); },
  puzzle: (g) => { box(g, 0.35, 0.06, 0.25, 0x1e88e5); box(g, 0.25, 0.002, 0.15, 0xffca28, 0, 0.06); },
  crown: (g) => { const m = new THREE.Mesh(moldingGeometry('crown', 0.7), trimMaterial()); m.rotation.y = Math.PI / 2; m.position.set(-0.35, 0.09, 0); m.castShadow = true; g.add(m); },
  baseboard: (g) => { const m = new THREE.Mesh(moldingGeometry('base', 0.7), trimMaterial()); m.rotation.y = Math.PI / 2; m.position.set(-0.35, 0, 0); m.castShadow = true; g.add(m); },
  curvesofa: (g) => { // channel-tufted modules on an arc, open side facing +z
    const cream = boucle(), R = 1.7, A = 0.87, N = 9;
    for (let i = 0; i < N; i++) {
      const t = -A + 2 * A * i / (N - 1), seg = new THREE.Group(); seg.position.set(R * Math.sin(t), 0, R - R * Math.cos(t)); seg.rotation.y = -t; g.add(seg);
      rb(seg, 0.4, 0.2, 0.82, cream, 0, 0.02, 0.02, 0.04); rb(seg, 0.38, 0.24, 0.8, cream, 0, 0.2, 0.04, 0.11);
      rb(seg, 0.44, 0.44, 0.3, cream, 0, 0.36, -0.3, 0.14);
    }
    for (const sd of [-1, 1]) { const t = sd * (A + 0.2), arm = new THREE.Group(); arm.position.set(R * Math.sin(t), 0, R - R * Math.cos(t)); arm.rotation.y = -t; g.add(arm); rb(arm, 0.3, 0.64, 0.86, cream, 0, 0.02, 0, 0.15); }
    [[-0.62, 0x3f5a3a, 0.4], [-0.42, 0xd8c7ad, 0.3], [0.55, 0xc49a2c, -0.4]].forEach(([t, c, tilt]) => {
      const pw = rb(g, 0.36, 0.34, 0.12, M(c, { roughness: 1 }), R * Math.sin(t), 0.44, R - R * Math.cos(t) + 0.1 * Math.cos(t), 0.05); pw.rotation.set(-0.25, -t, tilt * 0.4);
      pw.position.x -= 0.1 * Math.sin(t); });
  },
  boucleottoman: (g) => {
    const oak = M(0xffffff, { roughness: 0.6, map: stoolWoodTex() });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, l = cyl(g, 0.018, 0.012, 0.16, oak, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, 10); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 16), boucle()); top.scale.set(1, 0.55, 1); top.position.y = 0.3; top.castShadow = true; g.add(top);
    cyl(g, 0.255, 0.24, 0.12, boucle(), 0, 0.16, 0, 28);
  },
  diamondrug: (g) => {
    const tex = artTex('diamondrug', 512, 410, (c, w, h) => {
      c.fillStyle = '#c9b597'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,250,240' : '120,100,80'},.07)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      c.strokeStyle = 'rgba(245,238,225,.9)'; c.lineWidth = 3; const sx = 64, sy = 82;
      for (let x = -h; x < w + h; x += sx) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h * sx / sy / 2, h); c.stroke(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x - h * sx / sy / 2, h); c.stroke(); }
      c.strokeStyle = 'rgba(245,238,225,.8)'; c.lineWidth = 5; c.strokeRect(16, 16, w - 32, h - 32);
    });
    const W2 = 3.0, D2 = 2.4, rug = new THREE.Mesh(new THREE.BoxGeometry(W2, 0.012, D2), M(0xffffff, { map: tex, roughness: 1 })); rug.position.y = 0.006; rug.receiveShadow = true; g.add(rug);
    const fr = M(0xeee6d6, { roughness: 1 });
    for (const sd of [-1, 1]) for (let z = -D2 / 2 + 0.05; z <= D2 / 2 - 0.04; z += 0.07) { const t = box(g, 0.13, 0.008, 0.035, fr, sd * (W2 / 2 + 0.06), 0, z); t.rotation.y = Math.sin(z * 37) * 0.25; t.castShadow = false; }
  },
  irongate: (g) => {
    const iron = M(0x121214, { roughness: 0.4, metalness: 0.7 });
    for (const sd of [-1, 1]) {
      for (let i = 0; i <= 6; i++) { const x = sd * (0.04 + i * 0.1), h = 1.2 + Math.sin(i / 6 * Math.PI / 2) * 0.25; cyl(g, 0.012, 0.012, h, iron, x, 0.05, 0, 8); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), iron); sp.position.set(x, 0.09 + h, 0); g.add(sp); }
      for (const y of [0.1, 0.45, 1.1]) box(g, 0.64, 0.03, 0.03, iron, sd * 0.34, y, 0);
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 18), iron); r.position.set(sd * (0.14 + i * 0.2), 0.8, 0); g.add(r); }
    }
  },
  lantern: (g) => {
    box(g, 0.22, 0.04, 0.22, 0x121214, 0, 0, 0); box(g, 0.15, 0.24, 0.15, 0xffe2a0, 0, 0.04, 0);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.025, 0.26, 0.025, 0x121214, a * 0.085, 0.04, b * 0.085);
    cyl(g, 0.02, 0.16, 0.1, 0x121214, 0, 0.3, 0, 4).rotation.y = Math.PI / 4;
  },
  flowers: (g) => {
    box(g, 0.9, 0.1, 0.45, 0x4a3426); const cols = [0xd1373f, 0xf2c94c, 0xf2a7c3, 0x8e6bbf];
    for (let i = 0; i < 14; i++) { const x = -0.38 + (i % 7) * 0.127, z = i < 7 ? -0.1 : 0.1, h = 0.14 + (i * 37 % 5) * 0.02; cyl(g, 0.006, 0.006, h, 0x3f7a35, x, 0.1, z, 6); sphere(g, 0.045, cols[i % 4], x, 0.1 + h, z); const lf = sphere(g, 0.035, 0x4f8f3f, x + 0.02, 0.14, z); lf.scale.set(1.4, 0.4, 1); }
  },
  smegfridge: (g) => {
    const b = smegBlue(), c = chrome(); rb(g, 0.6, 1.9, 0.66, b, 0, 0.06, 0, 0.09); box(g, 0.56, 0.06, 0.6, c, 0, 0, 0);
    box(g, 0.58, 0.008, 0.01, 0x55656b, 0, 1.42, 0.333); smegBadge(g, 0, 1.33, 0.333, 0.12);
    for (const [y, h] of [[1.52, 0.22], [0.95, 0.36]]) { rb(g, 0.035, h, 0.035, c, 0.24, y, 0.35, 0.017); for (const e of [0, h - 0.03]) box(g, 0.035, 0.03, 0.05, c, 0.24, y + e, 0.33); }
  },
  smegkettle: (g) => {
    const b = smegBlue(), c = chrome(); cyl(g, 0.11, 0.115, 0.022, c, 0, 0, 0, 40);
    lathe(g, [[0, 0], [0.1, 0], [0.108, 0.04], [0.1, 0.14], [0.072, 0.2], [0.05, 0.215], [0, 0.22]], b, 0, 0.022);
    lathe(g, [[0, 0], [0.05, 0], [0.04, 0.012], [0, 0.016]], c, 0, 0.237); sphere(g, 0.016, c, 0, 0.26);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.12, 16), b); sp.position.set(-0.115, 0.17, 0); sp.rotation.z = 0.9; sp.castShadow = true; g.add(sp);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 10, 24, Math.PI), b); h.rotation.z = -Math.PI / 2; h.position.set(0.095, 0.14, 0); h.castShadow = true; g.add(h);
    smegBadge(g, 0, 0.1, 0.106, 0.05);
  },
  smegtoaster: (g) => {
    const b = smegBlue(), c = chrome(); box(g, 0.3, 0.02, 0.19, c, 0, 0, 0); rb(g, 0.31, 0.19, 0.2, b, 0, 0.015, 0, 0.06);
    for (const a of [-0.035, 0.035]) box(g, 0.22, 0.004, 0.028, 0x1a1a1a, 0, 0.203, a); smegBadge(g, 0, 0.09, 0.1);
    box(g, 0.02, 0.03, 0.05, c, 0.165, 0.13, 0); cyl(g, 0.016, 0.016, 0.012, c, 0.162, 0.06, 0.05).rotation.z = Math.PI / 2;
  },
  smegmixer: (g) => {
    const b = smegBlue(), c = chrome(); rb(g, 0.36, 0.06, 0.22, b, 0, 0, 0, 0.03); rb(g, 0.12, 0.27, 0.16, b, 0.12, 0.05, 0, 0.05);
    rb(g, 0.36, 0.13, 0.15, b, 0.02, 0.3, 0, 0.065); box(g, 0.03, 0.03, 0.155, c, -0.09, 0.355, 0); smegBadge(g, 0.05, 0.36, 0.077, 0.07);
    const bowl = lathe(g, [[0, 0], [0.045, 0], [0.09, 0.05], [0.105, 0.14], [0.11, 0.15]], chrome(), -0.07, 0.06); bowl.material.side = THREE.DoubleSide;
    cyl(g, 0.006, 0.006, 0.12, c, -0.07, 0.17, 0); cyl(g, 0.018, 0.018, 0.03, c, 0.21, 0.31, 0).rotation.x = Math.PI / 2;
  },
  xmastree: (g) => {
    cyl(g, 0.34, 0.3, 0.3, metal(0xc9a24a)); const pts = fir(g, 2.3, 0.9, 0x24452c, 7);
    xs = 11; const orn = [0xb87333, 0xd8d8dc, 0xf3ecdc, 0xc98f7a];
    orn.forEach((c, j) => dots(g, pts.filter((_, i) => i % 5 === j).map(([x, y, z]) => [x, y, z, 0.8 + xr() * 0.6]), 0.045, M(c, { metalness: c === 0xf3ecdc ? 0.1 : 0.8, roughness: 0.25 })));
    dots(g, pts.filter((_, i) => i % 5 === 4).map(([x, y, z]) => [x * 1.02, y + 0.05, z * 1.02]), 0.014, ledM(), 6);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), metal(0xe3c164)); star.position.y = 2.36; star.scale.set(1, 1.4, 0.4); g.add(star);
  },
  flockedtree: (g) => {
    cyl(g, 0.4, 0.33, 0.36, M(0xa98257, { roughness: 1 }));
    for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.37 - i * 0.012, 0.012, 6, 28), M(0x8a6a44, { roughness: 1 })); t.rotation.x = Math.PI / 2; t.position.y = 0.06 + i * 0.07; g.add(t); }
    const gp = new THREE.Group(); gp.position.y = 0.12; g.add(gp); const pts = fir(gp, 2.0, 0.8, 0x3f5a3f, 23);
    xs = 31; dots(gp, pts.flatMap(([x, y, z]) => [[x, y + 0.03, z, 1 + xr()], [x * 0.9, y + 0.1, z * 0.9, 0.8 + xr()]]), 0.07, M(0xf4f6f4, { roughness: 1 }), 6, 0.45);
    dots(gp, pts.filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x * 1.04, y - 0.03, z * 1.04]), 0.04, M(0xd8dade, { metalness: 0.85, roughness: 0.2 }));
  },
  slimtree: (g) => {
    cyl(g, 0.2, 0.22, 0.28, M(0xb59a74, { roughness: 1 })); const gp = new THREE.Group(); gp.position.y = 0.1; g.add(gp); const pts = fir(gp, 2.1, 0.42, 0x2d4c31, 41, 8);
    xs = 43; dots(gp, pts.flatMap(([x, y, z]) => [[x * 1.03, y + 0.02, z * 1.03], [x * 0.98, y + 0.12, z * 0.98]]), 0.013, ledM(), 6);
    dots(gp, pts.filter((_, i) => i % 2).map(([x, y, z]) => [x * 1.05, y - 0.04, z * 1.05, 0.8 + xr() * 0.5]), 0.022, M(0xb3121c, { roughness: 0.25 }));
  },
  wreath: (g) => {
    const cy = 0.45, ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 32), M(0x2b4a2c, { roughness: 1, flatShading: true })); ring.position.y = cy; g.add(ring);
    xs = 5; const tuft = [], berry = [], cone = [];
    for (let i = 0; i < 90; i++) { const a = xr() * 6.283, rr = 0.36 + (xr() - 0.5) * 0.17; tuft.push([Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.04 + xr() * 0.05, 0.8 + xr() * 0.6]); if (i % 4 === 0) berry.push([Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.1]); if (i % 15 === 0) cone.push([Math.cos(a + 0.2) * rr, cy + Math.sin(a + 0.2) * rr, 0.09]); }
    dots(g, tuft.filter((_, i) => i % 2), 0.05, M(0x3c6a3a, { roughness: 1, flatShading: true }), 5, 0.6); dots(g, tuft.filter((_, i) => !(i % 2)), 0.05, M(0x5b7d52, { roughness: 1, flatShading: true }), 5, 0.6);
    dots(g, berry, 0.017, M(0xb8121c, { roughness: 0.25 })); dots(g, cone, 0.04, M(0x6b4a2e, { roughness: 1, flatShading: true }), 5, 1.4);
    const pm = M(0xffffff, { roughness: 0.9, map: plaidTex() }), bow = new THREE.Group(); bow.position.set(0, cy - 0.33, 0.12); g.add(bow);
    for (const s of [-1, 1]) { const l = rb(bow, 0.2, 0.12, 0.05, pm, s * 0.11, -0.06, 0, 0.03); l.rotation.z = s * 0.35; const t = box(bow, 0.07, 0.26, 0.012, pm, s * 0.06, -0.3, -0.01); t.rotation.z = s * 0.25; }
    rb(bow, 0.07, 0.08, 0.06, pm, 0, -0.04, 0.01, 0.02);
  },
  beadgarland: (g) => {
    const X = 1.2, Y = 2.55, path = [];
    for (let y = 0; y <= Y; y += 0.07) path.push([-X, y], [X, y]);
    for (let x = -X; x <= X; x += 0.07) path.push([x, Y + 0.05]);
    xs = 9; const tones = [0x2b4a2c, 0x3d6a3b, 0x56784d], tu = [[], [], []], cone = [];
    path.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) tu[(i + k) % 3].push([x + (xr() - 0.5) * 0.28, y + (xr() - 0.5) * 0.2, 0.1 + xr() * 0.12, 0.9 + xr() * 0.7]); if (i % 9 === 0) cone.push([x + (xr() - 0.5) * 0.2, y, 0.22]); });
    tu.forEach((p, i) => dots(g, p, 0.075, M(tones[i], { roughness: 1, flatShading: true }), 5, 0.65)); dots(g, cone, 0.045, M(0x6b4a2e, { roughness: 1, flatShading: true }), 5, 1.4);
    const beads = [], swag = (ax, ay, bx, by, sag) => { for (let t = 0; t <= 1; t += 0.035) beads.push([ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * sag, 0.27]); };
    for (let i = 0; i < 4; i++) { const a = -X + (i * 2 * X) / 4, b = -X + ((i + 1) * 2 * X) / 4; swag(a, Y, b, Y, 0.22); swag(a, Y - 0.05, b, Y - 0.05, 0.4); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y0 = Y - i * 0.6; swag(s * X, y0, s * X * 0.82, y0 - 0.6, 0.12); }
    dots(g, beads, 0.024, M(0xa8121b, { roughness: 0.3 }));
  },
  berrystems: (g) => {
    lathe(g, [[0.001, 0], [0.08, 0], [0.09, 0.03], [0.07, 0.06], [0.12, 0.18], [0.11, 0.24], [0.1, 0.25]], M(0xf3f0ea, { roughness: 0.3 }));
    xs = 3; const tips = [];
    for (let i = 0; i < 9; i++) { const a = xr() * 6.283, lean = 0.1 + xr() * 0.25, L = 0.32 + xr() * 0.22, st = cyl(g, 0.004, 0.005, L, 0x4a3324, 0, 0.2, 0, 5); st.position.set(Math.sin(a) * lean * L * 0.5, 0.2 + L / 2, Math.cos(a) * lean * L * 0.5); st.rotation.set(Math.cos(a) * lean, 0, -Math.sin(a) * lean);
      for (let k = 0; k < 6; k++) { const f = 0.45 + k * 0.1; tips.push([Math.sin(a) * lean * L * f + (xr() - 0.5) * 0.04, 0.2 + L * f, Math.cos(a) * lean * L * f + (xr() - 0.5) * 0.04]); } }
    dots(g, tips, 0.014, M(0xc0141e, { roughness: 0.25 }));
    dots(g, Array.from({ length: 14 }, () => [(xr() - 0.5) * 0.2, 0.26 + xr() * 0.05, (xr() - 0.5) * 0.2]), 0.04, M(0x40633d, { roughness: 1, flatShading: true }), 5, 0.6);
  },
  blueurn: (g) => {
    const pm = M(0xffffff, { roughness: 0.2, map: xCanvas('chino', 256, 128, (x, w, h) => { x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1f3f8a'; x.fillStyle = '#244a9a'; x.lineWidth = 3; x.fillRect(0, 6, w, 8); x.fillRect(0, h - 14, w, 8); for (let i = 0; i < 5; i++) { const cx = 26 + i * 52; x.beginPath(); x.arc(cx, h / 2, 16, 0, 6.283); x.stroke(); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047; x.moveTo(cx, h / 2); x.lineTo(cx + Math.cos(a) * 12, h / 2 + Math.sin(a) * 12); } x.stroke(); x.beginPath(); x.moveTo(cx + 18, h / 2 + 22); x.quadraticCurveTo(cx + 26, h / 2 - 26, cx + 34, h / 2 + 22); x.stroke(); } }) });
    lathe(g, [[0.001, 0], [0.12, 0], [0.13, 0.04], [0.2, 0.18], [0.21, 0.32], [0.18, 0.4], [0.2, 0.43], [0.19, 0.44]], pm);
    const gp = new THREE.Group(); gp.position.y = 0.38; g.add(gp); const pts = fir(gp, 0.75, 0.24, 0x355d36, 61, 4);
    dots(gp, pts.map(([x, y, z]) => [x * 1.05, y, z * 1.05]), 0.016, M(0xc0141e, { roughness: 0.25 }));
  },
  giftbag: (g) => {
    const pm = M(0xffffff, { roughness: 0.85, map: plaidTex() }), tm = M(0xfbfaf6, { roughness: 1 }), jm = M(0xc9b08a, { roughness: 1 });
    for (const [x, w, h, r] of [[-0.12, 0.24, 0.32, 0.12], [0.13, 0.2, 0.26, -0.18]]) {
      const b = new THREE.Group(); b.position.x = x; b.rotation.y = r; g.add(b); box(b, w, h, 0.12, pm);
      for (const s of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(w * 0.22, 0.005, 6, 16, Math.PI), jm); hd.position.set(0, h, s * 0.03); b.add(hd); }
      for (let k = 0; k < 3; k++) { const t = box(b, w * 0.5, 0.08, 0.004, tm, (k - 1) * w * 0.2, h - 0.03, 0); t.rotation.z = (k - 1) * 0.4; }
    }
  },
  wickerbasket: (g) => {
    const wm = M(0xffffff, { roughness: 1, map: xCanvas('weave', 128, 64, (x, w, h) => { x.fillStyle = '#9c7a4e'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { x.fillStyle = (r + c) % 2 ? '#c7a574' : '#b08c5c'; x.fillRect(c * 8 + 1, r * 8 + 1, 6, 6); } }) });
    wm.map.repeat.set(3, 1); lathe(g, [[0.001, 0], [0.16, 0], [0.2, 0.06], [0.22, 0.16], [0.225, 0.17]], wm);
    const lm = M(0x8a6a44, { roughness: 1 }); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.012, 6, 32), lm); rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; g.add(rim);
    xs = 17; const o = []; for (let i = 0; i < 24; i++) { const a = xr() * 6.283, r = Math.sqrt(xr()) * 0.15; o.push([Math.sin(a) * r, 0.15 + xr() * 0.06, Math.cos(a) * r]); }
    dots(g, o, 0.05, M(0xb3101b, { roughness: 0.15, metalness: 0.4 }), 12);
  },
  bearglass: (g) => {
    const gm = glass(0xe9f3f6, 0.35), dm = M(0xffffff, { transparent: true, roughness: 0.3, map: xCanvas('bear', 256, 96, (x, w, h) => { for (let i = 0; i < 4; i++) { const cx = 32 + i * 64, cy = 52; x.fillStyle = '#8a5a34'; for (const [dx, dy, r] of [[-11, -16, 7], [11, -16, 7], [0, -2, 15], [0, 22, 14]]) { x.beginPath(); x.arc(cx + dx, cy + dy, r, 0, 6.283); x.fill(); } x.fillStyle = '#d8b48a'; x.beginPath(); x.arc(cx, cy + 2, 6, 0, 6.283); x.fill(); x.fillStyle = '#c0141e'; x.fillRect(cx - 14, cy + 10, 28, 6); x.fillRect(cx + 6, cy + 12, 6, 14); x.fillStyle = '#111'; x.fillRect(cx - 6, cy - 6, 3, 3); x.fillRect(cx + 3, cy - 6, 3, 3); } }) });
    [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]].forEach(([x, z]) => { cyl(g, 0.042, 0.036, 0.13, gm, x, 0, z, 20); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0365, 0.09, 20, 1, true), dm); d.position.set(x, 0.065, z); g.add(d); });
  },
  etsyfirecat: (g) => etsyMug(g, '4623595396', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  etsycatmagnet: (g) => etsyMagnet(g, '4623581839', [0.253, 0.756, 0.339, 0.661]),
  etsyjeepmug: (g) => etsyMug(g, '4623561640', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  etsybearmug: (g) => etsyMug(g, '4623546241', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  etsybearmug2: (g) => etsyMug(g, '4623536815', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  etsydogsmug: (g) => etsyMug(g, '4623568501', [0.263, 0.737, 0.158, 0.763], 0x141414),
  etsyhanukkahmug: (g) => etsyMug(g, '4618561217', [0.290, 0.750, 0.210, 0.710], 0xd08a92),
  etsybearpatch: (g) => etsyPatch(g, '4618555185', [0.112, 0.886, 0.239, 0.758]),
  etsypillow: (g) => etsyPillow(g, '4618338656', [0.158, 0.825, 0.158, 0.849]),
  etsypetbed: (g) => etsyPetbed(g, '4618331753', [0.065, 0.939, 0.104, 0.839]),
  etsyteddymug: (g) => etsyMug(g, '4618294292', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  etsysiamesemug: (g) => etsyMug(g, '4618278179', [0.263, 0.737, 0.158, 0.763], 0xd08a92),
  santamug: (g) => {
    const m = mugTex('santa', '#f6f3ec', (x, cx, cy) => { x.fillStyle = '#f2c9a8'; x.beginPath(); x.arc(cx, cy, 15, 0, 6.283); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy + 14, 15, 0, 3.14); x.fill(); x.fillStyle = '#c0141e'; x.beginPath(); x.moveTo(cx - 17, cy - 6); x.lineTo(cx + 17, cy - 6); x.lineTo(cx + 10, cy - 34); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - 18, cy - 9, 36, 6); x.beginPath(); x.arc(cx + 10, cy - 36, 5, 0, 6.283); x.fill(); x.fillStyle = '#222'; x.fillRect(cx - 7, cy - 1, 3, 3); x.fillRect(cx + 4, cy - 1, 3, 3); x.fillStyle = '#e88'; x.beginPath(); x.arc(cx, cy + 4, 3, 0, 6.283); x.fill(); });
    xmug(g, -0.06, 0, m, 0x2f6b3a, 0xf6f3ec); xmug(g, 0.07, 0.03, m, 0x2f6b3a, 0xf6f3ec);
  },
  gingermug: (g) => {
    const m = mugTex('ginger', '#f7f4ec', (x, cx, cy) => { x.fillStyle = '#9a5b2e'; x.beginPath(); x.arc(cx, cy - 18, 9, 0, 6.283); x.fill(); x.fillRect(cx - 8, cy - 10, 16, 22); x.fillRect(cx - 20, cy - 8, 40, 7); x.fillRect(cx - 9, cy + 10, 7, 16); x.fillRect(cx + 2, cy + 10, 7, 16); x.fillStyle = '#fff'; for (const [dx, dy] of [[-3, -20], [3, -20], [0, -4], [0, 4]]) { x.beginPath(); x.arc(cx + dx, cy + dy, 1.8, 0, 6.283); x.fill(); } x.fillStyle = '#c0141e'; x.fillRect(cx - 8, cy - 10, 16, 3); });
    xmug(g, -0.06, 0, m, 0xb3121c, 0x9a5b2e, 0.048, 0.11); xmug(g, 0.07, 0.03, m, 0xb3121c, 0x9a5b2e, 0.048, 0.11);
  },
  ornamug: (g) => {
    const m = mugTex('orn', '#b3121c', (x, cx, cy) => { x.fillStyle = '#f4efe2'; x.beginPath(); x.arc(cx, cy + 4, 14, 0, 6.283); x.fill(); x.fillStyle = '#c9a24a'; x.fillRect(cx - 4, cy - 16, 8, 6); x.strokeStyle = '#f4efe2'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - 16); x.lineTo(cx, cy - 48); x.stroke(); x.fillStyle = '#2a8a8a'; x.fillRect(cx - 14, cy, 28, 6); });
    xmug(g, -0.06, 0, m, 0x2a8a8a, 0xb3121c); xmug(g, 0.07, 0.03, m, 0x2a8a8a, 0xb3121c);
  },
  candymug: (g) => {
    const m = mugTex('snow', '#a9d3e8', (x, cx, cy) => { x.strokeStyle = '#fff'; x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const a = k * 1.047; x.beginPath(); x.moveTo(cx - Math.cos(a) * 16, cy - Math.sin(a) * 16); x.lineTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 30, cy - 26, 3, 0, 6.283); x.fill(); x.beginPath(); x.arc(cx - 24, cy + 30, 2.5, 0, 6.283); x.fill(); });
    const cane = M(0xffffff, { roughness: 0.3, map: xCanvas('cane', 64, 8, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0141e'; for (let i = 0; i < 8; i++) x.fillRect(i * 8, 0, 4, h); }) });
    xmug(g, -0.06, 0, m, 0xf6f3ec, cane); xmug(g, 0.07, 0.03, m, 0xf6f3ec, cane);
  },
  berryplate: (g) => {
    const top = M(0xffffff, { roughness: 0.25, map: xCanvas('berryrim', 256, 256, (x, w) => { x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, w); for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.283, r = 104; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + 0.6); x.fillStyle = i % 2 ? '#2f6b3a' : '#4a8a4a'; x.beginPath(); x.ellipse(0, 0, 12, 5, 0, 0, 6.283); x.fill(); x.restore(); if (i % 3 === 0) { x.fillStyle = '#c0141e'; x.beginPath(); x.arc(128 + Math.cos(a + 0.08) * (r - 12), 128 + Math.sin(a + 0.08) * (r - 12), 5, 0, 6.283); x.fill(); } } }) }), side = M(0xfbfaf6, { roughness: 0.25 });
    for (let i = 0; i < 4; i++) { cyl(g, 0.14, 0.11, 0.014, side, 0, i * 0.016, 0, 40); const t = new THREE.Mesh(new THREE.CircleGeometry(0.139, 40), top); t.rotation.x = -Math.PI / 2; t.position.y = 0.0145 + i * 0.016; g.add(t); }
  },
  plaidthrow: (g) => { const pm = M(0xffffff, { roughness: 1, map: plaidTex() }); rb(g, 0.36, 0.1, 0.26, pm, 0, 0, 0, 0.04); rb(g, 0.34, 0.012, 0.25, M(0xf3eee2, { roughness: 1 }), 0, 0.098, 0, 0.005); },
  santafig: (g) => {
    const red = M(0xa3141c, { roughness: 0.6 }), wh = M(0xf6f2ea, { roughness: 1 });
    cyl(g, 0.045, 0.11, 0.26, red); const t = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 6, 20), wh); t.rotation.x = Math.PI / 2; t.position.y = 0.012; g.add(t);
    sphere(g, 0.045, 0xf0c7a4, 0, 0.3, 0); const bd = sphere(g, 0.045, wh, 0, 0.268, 0.02); bd.scale.set(1, 1.3, 0.8);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 14), red); h.position.y = 0.39; h.rotation.z = 0.25; g.add(h); cyl(g, 0.05, 0.05, 0.02, wh, 0, 0.33, 0, 14); sphere(g, 0.016, wh, -0.03, 0.45, 0);
    sphere(g, 0.055, 0x7a5a3a, 0.09, 0.14, -0.04);
  },
  glasstree: (g) => {
    [[0.45, 0.08, -0.11, 0xd9dbe0], [0.34, 0.065, 0.04, 0x2f6b4a], [0.25, 0.055, 0.15, 0xa3141c]].forEach(([h, r, x, c]) => { cyl(g, 0.03, 0.03, 0.03, metal(0xc9a24a), x, 0, 0, 12); const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), M(c, { metalness: 0.9, roughness: 0.12 })); m.position.set(x, 0.03 + h / 2, 0); m.castShadow = true; g.add(m); });
  },
  nutcracker: (g) => {
    const red = M(0xb3121c, { roughness: 0.4 }), blk = M(0x15161a, { roughness: 0.35 }), gold = metal(0xd0a84a);
    cyl(g, 0.07, 0.075, 0.03, blk); for (const x of [-0.025, 0.025]) cyl(g, 0.018, 0.018, 0.13, M(0xf4efe4), x, 0.03, 0, 10);
    cyl(g, 0.05, 0.055, 0.12, red, 0, 0.16, 0); cyl(g, 0.056, 0.056, 0.015, gold, 0, 0.17, 0); for (const x of [-0.06, 0.06]) { cyl(g, 0.014, 0.014, 0.1, red, x, 0.18, 0, 8); box(g, 0.035, 0.012, 0.04, gold, x, 0.28, 0); }
    cyl(g, 0.04, 0.04, 0.07, 0xf0c7a4, 0, 0.28, 0); box(g, 0.06, 0.035, 0.02, M(0xf6f2ea, { roughness: 1 }), 0, 0.28, 0.035); cyl(g, 0.042, 0.04, 0.1, blk, 0, 0.35, 0); cyl(g, 0.043, 0.043, 0.012, gold, 0, 0.36, 0); sphere(g, 0.012, gold, 0, 0.455, 0);
  },
  poinsettia: (g) => {
    cyl(g, 0.1, 0.075, 0.14, metal(0xc9a24a)); const o = new THREE.Object3D(), mk = (n, c, rr, len, y, tilt) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 4), M(c, { roughness: 0.7 }), n); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + y * 9; o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); o.rotation.set(0, -a, tilt); o.scale.set(len, 0.008, len * 0.4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m); };
    mk(9, 0x2f5a32, 0.09, 0.08, 0.15, 0.15); mk(10, 0xb3121c, 0.07, 0.075, 0.2, 0.3); mk(7, 0xc8141e, 0.04, 0.06, 0.24, 0.45); dots(g, Array.from({ length: 6 }, (_, i) => [Math.cos(i) * 0.015, 0.26, Math.sin(i) * 0.015]), 0.008, M(0xe8c23a));
  },
  hangball: (g) => {
    const st = M(0xffffff, { roughness: 0.35, map: xCanvas('stripe', 128, 64, (x, w, h) => { x.fillStyle = '#f5f1e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3121c'; for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 12, h); }) });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), st); b.position.y = 0.16; g.add(b); cyl(g, 0.03, 0.03, 0.04, metal(0xc9a24a), 0, 0.31, 0, 12);
    const rbn = M(0xa3141c, { roughness: 0.8 }); box(g, 0.04, 0.55, 0.004, rbn, 0, 0.35, 0); for (const s of [-1, 1]) { const l = rb(g, 0.11, 0.06, 0.02, rbn, s * 0.05, 0.34, 0, 0.015); l.rotation.z = s * 0.4; }
  },
  finial: (g) => {
    lathe(g, [[0.001, 0], [0.012, 0.06], [0.03, 0.16], [0.07, 0.26], [0.085, 0.3], [0.06, 0.36], [0.03, 0.42], [0.035, 0.45], [0.02, 0.47]], M(0xc9a24a, { metalness: 0.9, roughness: 0.2 }));
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), M(0xb3121c, { metalness: 0.5, roughness: 0.2 })); r.position.y = 0.29; r.scale.y = 0.6; g.add(r);
    box(g, 0.03, 0.43, 0.004, M(0xa3141c, { roughness: 0.8 }), 0, 0.47, 0);
  },
  starlantern: (g) => {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.11 : 0.26; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 1 }); geo.translate(0, 0, -0.025);
    const m = new THREE.Mesh(geo, M(0xfff6e2, { emissive: 0xffd99a, emissiveIntensity: 0.9, roughness: 0.9 })); m.position.y = 0.3; g.add(m); cyl(g, 0.003, 0.003, 0.25, 0x222222, 0, 0.55, 0, 4);
  },
  reindeer: (g) => {
    const wm = M(0xf1ece1, { roughness: 0.55 }), gm = metal(0xd0a84a), cap = (r, l, x, y, z, rz) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), wm); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
    cap(0.17, 0.5, 0, 0.82, 0, Math.PI / 2); cap(0.07, 0.32, 0.36, 1.08, 0, -0.6); cap(0.065, 0.14, 0.5, 1.26, 0, -1.25);
    for (const [x, z] of [[-0.26, -0.09], [-0.26, 0.09], [0.24, -0.09], [0.24, 0.09]]) { cyl(g, 0.032, 0.04, 0.66, wm, x, 0.04, z, 10); cyl(g, 0.042, 0.045, 0.05, gm, x, 0, z, 10); }
    box(g, 0.5, 0.05, 0.36, gm, 0, 0.9, 0).scale.set(1, 1, 1.02);
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(0.44, 1.33, s * 0.05); a.rotation.set(s * -0.35, 0, 0.35); g.add(a); cyl(a, 0.012, 0.018, 0.34, gm, 0, 0, 0, 6); for (const [y, l] of [[0.12, 0.13], [0.22, 0.11], [0.3, 0.09]]) { const t = cyl(a, 0.008, 0.012, l, gm, 0, y, 0, 6); t.rotation.z = -0.9; t.position.x = l / 2 * 0.8; } }
    for (const s of [-1, 1]) sphere(g, 0.012, 0x222222, 0.55, 1.28, s * 0.045); const tl = cap(0.03, 0.06, -0.42, 0.95, 0, 0.6); tl.scale.set(1, 1, 1);
  },
  litgarland: (g) => {
    xs = 13; const tones = [0x2b4a2c, 0x3d6a3b, 0x56784d], tu = [[], [], []], li = [], rd = [], gd = [];
    for (let i = 0; i < 64; i++) { const x = -1.5 + (i / 63) * 3; for (let k = 0; k < 3; k++) tu[(i + k) % 3].push([x + (xr() - 0.5) * 0.12, (xr() - 0.5) * 0.18, 0.08 + xr() * 0.12, 0.9 + xr() * 0.6]); li.push([x + (xr() - 0.5) * 0.1, (xr() - 0.5) * 0.2, 0.2 + xr() * 0.04]); if (i % 4 === 0) (i % 8 ? gd : rd).push([x, -0.05 + (xr() - 0.5) * 0.12, 0.22]); }
    tu.forEach((p, i) => dots(g, p, 0.07, M(tones[i], { roughness: 1, flatShading: true }), 5, 0.65));
    dots(g, li, 0.012, ledM(), 6); dots(g, rd, 0.04, M(0xb3121c, { metalness: 0.4, roughness: 0.2 }), 10); dots(g, gd, 0.035, metal(0xd0a84a), 10);
  },
  drape: (g) => {
    const red = M(0xb3121c, { roughness: 0.85, side: THREE.DoubleSide }), wh = M(0xf6f2ea, { roughness: 0.9, side: THREE.DoubleSide });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, R = 3; const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * R * 0.5, -0.75, Math.sin(a) * R * 0.5), new THREE.Vector3(Math.cos(a) * R, -0.02, Math.sin(a) * R)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.12, 8), k % 2 ? wh : red); m.scale.y = 0.6; g.add(m); }
    sphere(g, 0.14, red, 0, -0.06, 0); for (const s of [-1, 1]) { const l = rb(g, 0.3, 0.14, 0.06, red, s * 0.16, -0.2, 0, 0.04); l.rotation.z = s * 0.5; }
  },
  giftbox: (g) => {
    const rib = metal(0xd8b04a), wr = (w, h, d, c, x, y, z, ry) => { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); box(b, w, h, d, M(c, { roughness: 0.55 })); box(b, 0.04, h + 0.004, d + 0.004, rib); box(b, w + 0.004, h + 0.004, 0.04, rib); for (const s of [-1, 1]) { const l = rb(b, 0.09, 0.05, 0.025, rib, s * 0.05, h, 0, 0.012); l.rotation.z = s * 0.5; } };
    wr(0.42, 0.3, 0.42, 0xb3121c, 0, 0, 0, 0); wr(0.3, 0.24, 0.3, 0x24522f, 0, 0.3, 0, 0.5); wr(0.2, 0.16, 0.2, 0xf4f0e6, 0.36, 0, 0.1, -0.3);
  },
  ornbin: (g) => {
    const wm = M(0xffffff, { roughness: 1, map: xCanvas('weave', 128, 64, (x, w, h) => { x.fillStyle = '#9c7a4e'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { x.fillStyle = (r + c) % 2 ? '#c7a574' : '#b08c5c'; x.fillRect(c * 8 + 1, r * 8 + 1, 6, 6); } }) });
    box(g, 0.38, 0.3, 0.38, wm); xs = 29; const o = [[], [], []]; for (let i = 0; i < 30; i++) o[i % 3].push([(xr() - 0.5) * 0.3, 0.29 + xr() * 0.06, (xr() - 0.5) * 0.3]);
    dots(g, o[0], 0.05, M(0xb3101b, { roughness: 0.15, metalness: 0.4 }), 10); dots(g, o[1], 0.045, metal(0xd0a84a), 10); dots(g, o[2], 0.045, M(0x2f6b4a, { metalness: 0.6, roughness: 0.2 }), 10);
  },
  proespresso: (g) => {
    const c = chrome(), blk = M(0x0d0d0f, { roughness: 0.25, metalness: 0.3 }), brass = M(0xc8a24a, { roughness: 0.3, metalness: 1 }), cup = M(0xf4f1ea, { roughness: 0.3 });
    for (const x of [-0.32, 0.32]) for (const z of [-0.2, 0.2]) cyl(g, 0.025, 0.03, 0.04, blk, x, 0, z, 12);
    rb(g, 0.72, 0.32, 0.48, c, 0, 0.04, 0, 0.03);
    for (const x of [-0.365, 0.365]) rb(g, 0.02, 0.32, 0.48, blk, x, 0.04, 0, 0.008);
    box(g, 0.68, 0.025, 0.008, brass, 0, 0.31, 0.241); box(g, 0.68, 0.012, 0.008, brass, 0, 0.06, 0.241);
    box(g, 0.66, 0.012, 0.42, c, 0, 0.36, 0); for (const x of [-0.33, 0.33]) box(g, 0.012, 0.05, 0.42, c, x, 0.36, 0);
    for (let i = 0; i < 5; i++) { cyl(g, 0.03, 0.024, 0.05, cup, -0.24 + i * 0.12, 0.372, -0.05, 14); }
    box(g, 0.64, 0.025, 0.16, c, 0, 0.04, 0.32); box(g, 0.6, 0.004, 0.13, blk, 0, 0.065, 0.32);
    for (const x of [-0.17, 0.17]) {
      cyl(g, 0.05, 0.055, 0.06, c, x, 0.2, 0.27); cyl(g, 0.042, 0.038, 0.03, c, x, 0.165, 0.28);
      box(g, 0.026, 0.026, 0.17, blk, x, 0.168, 0.4);
      cyl(g, 0.032, 0.026, 0.06, cup, x, 0.069, 0.29, 14);
      const gauge = cyl(g, 0.032, 0.032, 0.012, brass, x * 0.45, 0.235, 0.24, 20); gauge.rotation.x = Math.PI / 2;
      const face = cyl(g, 0.026, 0.026, 0.004, 0xfaf7ee, x * 0.45, 0.235, 0.248, 20); face.rotation.x = Math.PI / 2;
      box(g, 0.05, 0.03, 0.012, blk, x, 0.27, 0.246);
      const wand = cyl(g, 0.006, 0.006, 0.2, c, x * 1.85, 0.1, 0.27, 8); wand.rotation.z = x > 0 ? -0.12 : 0.12;
      const knob = cyl(g, 0.018, 0.018, 0.03, brass, x * 1.85, 0.27, 0.255, 12); knob.rotation.x = Math.PI / 2;
    }
  },
  smegespresso: (g) => {
    const b = smegBlue(), c = chrome(); rb(g, 0.19, 0.3, 0.27, b, 0, 0, 0, 0.05); box(g, 0.17, 0.012, 0.22, c, 0, 0.3, 0);
    box(g, 0.17, 0.02, 0.09, c, 0, 0.012, 0.15); cyl(g, 0.035, 0.035, 0.03, c, 0, 0.16, 0.16); box(g, 0.025, 0.02, 0.11, 0x161616, 0, 0.16, 0.24);
    for (const x of [-0.055, 0.055]) cyl(g, 0.018, 0.018, 0.012, c, x, 0.24, 0.135).rotation.x = Math.PI / 2; smegBadge(g, 0, 0.27, 0.136, 0.06);
    const w = cyl(g, 0.005, 0.005, 0.12, c, 0.08, 0.1, 0.16); w.rotation.z = 0.15;
  },
  dogbed: (g) => { cyl(g, 0.45, 0.45, 0.08, 0x6d6875, 0, 0, 0, 28); const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 28), M(0x8d8597, { roughness: 1 })); r.rotation.x = Math.PI / 2; r.position.y = 0.1; r.castShadow = true; g.add(r); },
};

// Poly Haven (CC0) models sold as decor; size is [w, h, d] in metres after scaling the GLB to height h.
const polyhaven = [
  { key: 'phsofa', id: 'B0DEMO0142', model: 'models/decor/sofa_01.glb', size: [1.9, 0.82, 0.95], title: 'Mid-Century Modern 3-Seat Sofa, Grey Fabric with Wood Legs', brand: 'Rivet', cents: 89900, cat: 'Furniture', stars: 4.4, reviews: 3120, bullets: ['Solid wood frame and legs', 'Removable cushions', '75 in wide'], amazon: true },
  { key: 'phstool', id: 'B0DEMO0143', model: 'models/decor/wooden_stool_02.glb', size: [0.45, 0.3, 0.45], title: 'Rustic Solid Wood Footstool', brand: 'Christopher Knight Home', cents: 6999, cat: 'Furniture', stars: 4.6, reviews: 1840, bullets: ['Solid acacia wood', 'Handcrafted', 'Doubles as plant stand'], amazon: true },
  { key: 'phcat', id: 'B0DEMO0144', model: 'models/decor/cat_wood.glb', size: [0.4, 0.45, 0.45], title: 'Hand-Carved Wooden Sitting Cat Sculpture', brand: 'Novica', cents: 5900, cat: 'Home Decor', stars: 4.7, reviews: 640, bullets: ['Carved walnut finish', '18 in tall', 'Indoor decor'], amazon: true },
  { key: 'phshark', id: 'B0DEMO0145', model: 'models/decor/bronze_shark_statue.glb', size: [0.9, 0.5, 0.6], title: 'Bronze Shark Statue Sculpture', brand: 'Design Toscano', cents: 18900, cat: 'Home Decor', stars: 4.5, reviews: 410, bullets: ['Cast bronze finish', 'Hand-painted patina', 'Indoor/outdoor'], amazon: true },
  { key: 'phlion', id: 'B0DEMO0146', model: 'models/decor/lion_head.glb', size: [0.42, 0.6, 0.5], title: 'Classical Lion Head Bust Sculpture', brand: 'Design Toscano', cents: 12900, cat: 'Home Decor', stars: 4.6, reviews: 520, bullets: ['Stone-look resin', '24 in tall', 'Museum replica'], amazon: true },
  { key: 'phhorsehead', id: 'B0DEMO0147', model: 'models/decor/horse_head.glb', size: [0.42, 0.55, 0.55], title: 'Equestrian Horse Head Bust Statue', brand: 'Sagebrook Home', cents: 11900, cat: 'Home Decor', stars: 4.5, reviews: 380, bullets: ['Hand-finished resin', '22 in tall', 'Tabletop or floor'], amazon: true },
  { key: 'phhorse', id: 'B0DEMO0148', model: 'models/decor/horse_statue_01.glb', size: [0.35, 0.5, 0.25], title: 'Prancing Horse Statue', brand: 'Sagebrook Home', cents: 7900, cat: 'Home Decor', stars: 4.6, reviews: 290, bullets: ['Antique bronze finish', '20 in tall', 'Marble-look base'], amazon: true },
  { key: 'phvase', id: 'B0DEMO0149', model: 'models/decor/ceramic_vase_02.glb', size: [0.32, 0.45, 0.32], title: 'Large Glazed Ceramic Floor Vase', brand: 'Threshold', cents: 4900, cat: 'Home Decor', stars: 4.7, reviews: 2210, bullets: ['Hand-glazed ceramic', '18 in tall', 'Watertight'], amazon: true },
];

// Envato Elements plants and decor: licensed for this project only, so the GLBs are stored XOR-scrambled as .bin (see fetchModel).
const E = (n, key, size, title, brand, cents, cat, stars, reviews, bullets, extra = {}) => ({ key, id: 'B0DEMO' + String(n).padStart(4, '0'), model: 'vendor/models/p/' + key + '.bin', size, title, brand, cents, cat, stars, reviews, bullets, amazon: true, ...extra });
const envato = [
  E(173, 'envtrough', [1.6, 0.7, 0.45], 'Long Wooden Planter with Snake Plants', 'Costa Farms', 14900, 'Patio & Garden', 4.6, 2140, ['Live sansevieria', 'Weathered pine trough', '63 in long']),
  E(174, 'envroses', [0.7, 0.75, 0.7], 'Red Knock Out Rose Bush, 3 Gallon', 'Star Roses', 3999, 'Patio & Garden', 4.7, 5830, ['Blooms spring to frost', 'Disease resistant', 'Full sun'], { rx: -Math.PI / 2, model: 'vendor/models/p/envroses_lo.bin' }),
  E(180, 'envoak', [5, 5.5, 5], 'Shade Oak Tree, 15 Gallon', 'Brighter Blooms', 24900, 'Patio & Garden', 4.3, 420, ['Fast growing', 'Wide shade canopy', 'Ships 6-7 ft']),

  // Replacements for code-built products (same catalog entry, real model).
  ...[['headphones', [0.22, 0.2, 0.12]], ['lamp', [0.3, 0.45, 0.25], 'Adjustable Arm Desk Lamp, Matte Black'], ['candle', [0.09, 0.14, 0.09], 'White Soy Candle in Ribbed Glass'],
    ['vase', [0.11, 0.32, 0.11], 'Tall Hand-Spun Ceramic Vase, Blue'], ['frame', [0.26, 0.2, 0.17], 'Wood Picture Frame, 8x10'], ['dumbbells', [0.33, 0.11, 0.12], 'Hex Rubber Dumbbell, 15 lb', 'dumbbell', 2999],
    ['shoes', [0.12, 0.12, 0.27], "Men's Leather Hiking Boots", 'shoe'], ['plush', [0.27, 0.32, 0.18], 'Classic Plush Teddy Bear, 13 in', 'teddy']]
    .map(([key, size, title, file, cents]) => ({ key, size, title, cents, keep: true, model: 'vendor/models/p/x' + (file || key) + '.bin' })),
  E(182, 'mokapot', [0.2, 0.22, 0.14], 'Stovetop Espresso Moka Pot, 6 Cup, Sage Green', 'Bialetti', 3999, 'Home & Kitchen', 4.6, 9120, ['Cast aluminum', 'Makes 6 espresso cups', 'Gas & electric stoves'], { model: 'vendor/models/p/xmokapot.bin' }),
  E(183, 'jar', [0.14, 0.19, 0.14], 'Hexagon Embossed Ceramic Canister with Acacia Lid', 'Hearth & Hand', 2499, 'Home & Kitchen', 4.7, 1460, ['Food-safe glaze', 'Acacia wood lid', '64 oz'], { model: 'vendor/models/p/xjar.bin' }),
  E(184, 'sculpture', [0.24, 0.3, 0.24], 'Marble-Look Bulbous Vase Sculpture', 'Sagebrook Home', 6900, 'Home Decor', 4.5, 330, ['Resin with marble finish', '12 in tall', 'Tabletop decor'], { model: 'vendor/models/p/xsculpture.bin' }),
  E(185, 'weightbench', [0.95, 1.1, 1.6], 'Adjustable Weight Bench with Leg Extension & Barbell Rack', 'Marcy', 21999, 'Sports & Outdoors', 4.4, 5210, ['600 lb capacity', 'Leg developer', 'Incline/decline back'], { model: 'vendor/models/p/xbench.bin' }),
  E(186, 'tiki', [0.18, 1.7, 0.18], 'Bamboo Tiki Torch, 5 ft', 'TIKI Brand', 2499, 'Patio & Garden', 4.5, 7640, ['Natural bamboo', '12 oz fuel canister', 'Ground stake'], { model: 'vendor/models/p/xtiki.bin' }),
  E(187, 'atv', [1.2, 1.15, 1.95], 'Sport ATV Quad Bike, 450 cc, Red', 'Can-Am', 899900, 'Sports & Outdoors', 4.6, 210, ['449 cc single cylinder', 'Electric start', 'Independent suspension'], { model: 'vendor/models/p/xatv.bin' }),
  E(194, 'golfcart', [1.25, 1.8, 2.45], 'Electric Golf Cart, 2-Seat Utility Vehicle, Beige', 'Club Car', 949900, 'Sports & Outdoors', 4.6, 188, ['48 V electric drive', 'Canopy roof and windshield', 'Rear cargo deck'], { model: 'vendor/models/p/xgolfcart.bin' }),
  E(240, 'mortar', [0.17, 0.16, 0.14], 'Carrara Marble Mortar and Pestle Set', 'Fox Run', 3499, 'Home & Kitchen', 4.7, 6420, ['Solid white Carrara marble', 'Unpolished grinding bowl', '2 cup capacity'], { model: 'vendor/models/p/xmortar.bin' }),
  E(195, 'deliverybike', [0.6, 1.1, 1.85], 'Delivery Bike with Front Basket and Whitewall Tires', 'Worksman', 64900, 'Sports & Outdoors', 4.5, 342, ['Steel cargo frame', 'Front basket rack', 'Whitewall balloon tires'], { model: 'vendor/models/p/xbike.bin' }),
];

// Vehicles from the street, listed under Cars on the Products page. Prices are approximate MSRP / collector values.
const V = (n, kind, title, brand, cents, h, bullets) => ({ key: 'car_' + kind, id: 'B0DEMO' + String(n).padStart(4, '0'), model: 'vendor/models/' + kind + '.glb', size: [1.9, h, 4.4], title, brand, cents, cat: 'Cars', stars: 4.8, reviews: 100 + n % 7 * 37, bullets });
const vehicles = [
  V(160, 'ferrari', 'Ferrari 458 Italia', 'Ferrari', 23934000, 1.2, ['4.5 L V8, 562 hp', '0-60 mph in 3.0 s', 'Mid-engine coupe']),
  V(161, 'porsche', 'Porsche 911 Carrera 4S', 'Porsche', 13900000, 1.3, ['3.0 L twin-turbo flat-six, 443 hp', 'All-wheel drive', 'Black paint']),
  V(162, 'gwagon', 'Mercedes-Benz G63 AMG', 'Mercedes-AMG', 18000000, 2.0, ['4.0 L V8 biturbo, 577 hp', 'Three locking differentials', 'Seats 5']),
  V(163, 'lambo', 'Lamborghini Centenario LP-770', 'Lamborghini', 190000000, 1.15, ['6.5 L V12, 759 hp', 'Limited to 40 coupes', 'Carbon-fibre body']),
  V(164, 'bmw', 'BMW M4 CSL', 'BMW M', 14000000, 1.4, ['3.0 L twin-turbo inline-six, 543 hp', '240 lb lighter than the M4 Competition', 'Limited run']),
  V(165, 'supra', 'Toyota Supra Mk IV (1994)', 'Toyota', 8000000, 1.25, ['2JZ-GTE twin-turbo inline-six', 'Collector classic', 'Targa roof']),
  V(166, 'jaguar', 'Jaguar XJ220 (1991)', 'Jaguar', 50000000, 1.15, ['3.5 L twin-turbo V6, 542 hp', '213 mph top speed', '275 built']),
  V(167, 'mustang', '1965 Ford Mustang Convertible', 'Ford', 4500000, 1.35, ['289 V8', 'Restored classic', 'Power soft top']),
  V(168, 'honda', 'Honda NR750 Motorcycle (1994)', 'Honda', 6000000, 1.1, ['Oval-piston 748 cc V4', 'Carbon-fibre bodywork', 'About 300 made']),
];

// GLB products: an invisible box of the real size is the click target right away, and the GLB fills in once loaded.
const gltf = new GLTFLoader(), glbCache = {}, draco = new DRACOLoader(); draco.setDecoderPath('vendor/addons/libs/draco/gltf/'); gltf.setDRACOLoader(draco);
const XK = 'sh0p3d-xk-2026';
export const fetchModel = (u) => track(!u.endsWith('.bin') ? gltf.loadAsync(u) : fetch(u).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.arrayBuffer(); }).then((buf) => { const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) a[i] ^= XK.charCodeAt(i % XK.length); return gltf.parseAsync(buf, ''); }));
// Deferred GLB loads: world items wait until the player is near (or inside their house); main.js drains `lazy`.
let defer = null;
export const lazy = [], setDefer = (d) => { defer = d; };
export const modelOf = {}; // product key → GLB path, for GLB-backed products
for (const s of [...scanned, ...polyhaven, ...envato, ...vehicles]) {
  modelOf[s.key] = s.model;
  catalog[s.key] = s.keep ? { ...catalog[s.key], ...(s.title ? { title: s.title } : {}), ...(s.cents ? { cents: s.cents } : {}) } : { id: s.id, title: s.title, brand: s.brand, cents: s.cents, cat: s.cat, stars: s.stars || 0, reviews: s.reviews || 0, bullets: s.bullets || [], amazon: !!s.amazon, url: s.url };
  builders[s.key] = (g) => {
    const [w, h, d] = s.size;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ visible: false }));
    hit.position.y = h / 2; g.add(hit);
    const load = () => (glbCache[s.model] ||= fetchModel(s.model)).then(({ scene: src }) => {
      const scene = src.clone(true); if (s.rx) scene.rotation.x = s.rx;
      const b = new THREE.Box3().setFromObject(scene), k = h / (b.max.y - b.min.y || 1), c = b.getCenter(new THREE.Vector3());
      scene.scale.setScalar(k); scene.position.set(-c.x * k, -b.min.y * k, -c.z * k);
      scene.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); o.userData.root = g;
        o.userData.e0 = { c: o.material.emissive.getHex(), i: o.material.emissiveIntensity };
      });
      return warm(scene).then(() => g.add(scene));
    }).catch((e) => console.warn('scanned model failed', s.model, e));
    if (defer) lazy.push({ g, load, ...defer }); else load();
  };
}

export function buildItem(key) {
  const g = new THREE.Group();
  (builders[key] || builders.game)(g);
  g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.userData.e0 = { c: o.material.emissive.getHex(), i: o.material.emissiveIntensity }; } });
  g.userData = { key, product: catalog[key] };
  return g;
}
