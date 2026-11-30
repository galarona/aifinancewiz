# ShopBudget 3D: walk-in neighborhood

A browser version of ShopBudget's shopping experience. You walk down a street, pick a house, walk up the path and through the front door, and buy the things sitting on shelves, tables and counters. Every product card shows the price, reviews and what the purchase does to your monthly and category budgets.

Plain JavaScript + [three.js](https://threejs.org) (vendored in `vendor/`, MIT). No build step, no API keys: houses, furniture and most products are generated in code; real products can be added from video (below).

## Run
```bash
cd web
python3 -m http.server 8765
# open http://localhost:8765
```
- **Walk:** WASD / arrow keys, drag to look. Speed: the +/− buttons on the right, the +/− keys, or hold Shift. Phone: left thumb walks, right thumb looks.
- **Shop:** look at or hover an item (it glows), click/tap it, then Add to Cart.
- A faint list in the bottom-left corner shows the products currently in view inside a house. Kitchens carry Smeg retro appliances; every room has white baseboards and crown molding, and their cards have a **Buy on Amazon** button (an Amazon search for the product name).
- **Products:** scrolling list of every item for sale as spinning 3D previews; tap one for its card (drag the card's preview to turn it).
- **Houses:** jump to any house. **Start tour / Full tour:** scripted walk-through (the site opens in aerial view with a big Start tour button). **Tour house:** shown instead of Full tour while you face a house from the street; tours just that house. Tap anything in aerial view to drop into walk view and walk to it. **Aerial:** roofs off, whole neighborhood.
- `?tour=1` starts the tour on load.

## Publish
It's a static site: upload the `web/` folder to any static host (GitHub Pages, Netlify, S3, Cloudflare Pages).

## Add a house or change a floorplan
Houses are data in `js/houses.js`: name (shown on the wood-and-metal yard sign and the header badge), footprint, rooms with a floor finish (`plank`, `herringbone`, `marble`, `plush`, `travertine`, `wood`, `tile`, `carpet`, `rubber`); a room `theme` accent color that tints that room's furniture finishes, an `interiorWall` limewash color, an `exterior` palette (`wall` texture and `cap` color shared by the front stone wall, gate pillars and waterfall walls), interior walls with door gaps, feature walls (`accents`: `navy` wainscoting, `moulding`, `slat`, `stone` fireplace), windows, roof style, colors, a driveway `car` (`ferrari`, `porsche`, `gwagon`, `defender`), and furniture. Furniture types include `wallunit` (LED-lit walnut), `wavy`, `treeshelf`, `staggered`, `floating` (live-edge) and fluted `shelf` bookcases, a waterfall marble `island` with stools and a stick pendant, a fluted black `tvstand`, `artpanel` backlit stone wall art, and `plant` with `kind` = `blossom`, `maple`, `bonsai`, `weeping`, `palm` or `bird` (bird of paradise). Each house also picks a `mailbox` style (`classic` black-and-gold post, `modern` slatted with glowing `num`, or stone `pillar`). Shoppable wall art is placed with `{ t: 'item', key, x, z, y, r }` using `waveart`, `sagewave`, `plasterart`, `woodart`, `wireart` (gold wire), `geoart` (backlit panels), `triptych`, `vines`, `gallery` (black frames) or `galleryoak`. The street has black hydrants, speed bumps with SLOW markings and black curbside bins.

Record the tour video with `python3 tools/record_tour.py --out tour.mp4` (add `--speed 3` for a 3x-speed cut; `--skip 5.5 --max-seconds 6.5` renders just a short section).

The sign script font is Great Vibes (SIL Open Font License, `vendor/fonts/OFL.txt`).
Furniture with surfaces (`shelf`, `table`, `dining`, `counter`, `island`, `desk`, `dresser`, `tvstand`, `bed`, `bench`, `rack`) takes an `items` list of
product keys from `js/products.js` and places them on its surfaces; shelves take one list per shelf. Add a house by adding an entry with a new `cx`
(street position) and it gets a walkway, mailbox, sign and front door automatically.

## Products: names, prices and Buy links (edit by hand)
All product info lives in plain JavaScript in `js/products.js`; you can edit it in any text editor. Save, reload the page, and the walk-in houses, the **Products** list and the product cards all pick up the change. Each product has a short **key** (e.g. `flowers`) that links three things:

| What | Where | Example |
|---|---|---|
| Name, brand, price, category, stars, reviews, bullet points, Buy link | `catalog` in `js/products.js` (code-built items) or `polyhaven` list (GLB models) | `flowers: { ...P(138, 'Mixed Annual Flower Bed…', 'Proven Winners', 4999, 'Patio & Garden', 4.5, 2140, ['Full sun', …]), amazon: true }` |
| The 3D model | `builders` in `js/products.js` (shapes built in code) or a `model: 'models/…/x.glb'` path | `model: 'models/decor/ceramic_vase_02.glb'` |
| Where it stands | `js/houses.js` | `{ t: 'item', key: 'phvase', x: -6.6, z: -1.0 }` or a key in a shelf/table `items` list |

`P(n, title, brand, cents, category, stars, reviews, bullets)` fields:
- `n`: unique number; it becomes the product id `B0DEMO0138`. Use the next free number.
- `cents`: price in cents, so `4999` is $49.99.
- `stars`, `reviews`: the rating and review count shown on the card.
- `bullets`: the feature list on the card.
- `amazon: true` shows **Buy on Amazon**. By default it opens an Amazon search for the title; add `url: 'https://www.amazon.com/dp/…'` to link one exact listing.

**Change an item:** edit its title, price or `url` in place. Keep the key the same, or update every place it's used in `js/houses.js`.

**Add an item that has a GLB model** (Poly Haven, Sketchfab, Blender export…): copy the file into `models/decor/` (add a line to `models/decor/CREDITS.md` if its license needs credit) and add one line to the `polyhaven` list:
```js
{ key: 'mylamp', id: 'B0DEMO0150', model: 'models/decor/my_lamp.glb', size: [0.4, 1.6, 0.4], title: 'Brass Arc Floor Lamp', brand: 'Brightech', cents: 12999, cat: 'Home Decor', stars: 4.5, reviews: 980, bullets: ['Dimmable LED', '63 in tall'], amazon: true, url: 'https://www.amazon.com/dp/…' },
```
`size` is `[width, height, depth]` in metres; the model is scaled to that height and the box is what you tap. Then place it: `{ t: 'item', key: 'mylamp', x: 2, z: -4, r: 90 }` in a room's furniture list in `js/houses.js` (`r` = turn in degrees, `y` = height off the floor, `collide: true` to make it solid).

**Add an item from a 360° video:** use `tools/video_to_3d.py` (below); it writes the model and the product entry for you.

**Refresh the numbered previews:** `python3 tools/build_gallery.py` rebuilds `gallery.json` for `gallery.html` and the in-app **Products** list. Existing numbers stay the same; new models get the next number.

## Real products from video
`tools/video_to_3d.py` turns a 360° video (or a folder of photos) of a real object into a textured GLB and adds it to the store, with no per-product code:
```bash
python3 tools/video_to_3d.py kettle.mp4 --key realkettle --title "Smeg Retro Electric Kettle" --brand Smeg \
  --price 199.95 --height-cm 25 --bullet "1.7 L" --amazon
```
It picks the sharpest frames, cuts out the background (`rembg`), reconstructs the object, stands it upright, scales it to `--height-cm`, and writes `models/scanned/<key>.glb` plus an entry in `models/scanned/index.json` / `js/scanned.js`. Then put `'<key>'` in any furniture `items` list in `js/houses.js`. `--quality draft|medium|high` trades time for detail; `--mesh model.obj` imports a model you already have (e.g. from Polycam or Blender).
- **Mac (best quality):** Apple Object Capture via `tools/photogrammetry.swift` (macOS 12+, Apple silicon), used automatically.
- **Windows / Linux:** COLMAP + OpenMVS, either installed on PATH or pulled as Docker images (`colmap/colmap`, `openmvs/openmvs-ubuntu`). An NVIDIA GPU makes it minutes instead of hours.
- Setup: `pip install trimesh pillow numpy "rembg[cpu]"` and ffmpeg.
- Filming: walk slowly around the object twice (at its height and from above), keep it large in frame, soft even light, plain background. Glossy enamel and chrome confuse reconstruction; dulling spray or a polarizing filter helps.

## Files
| File | What |
|---|---|
| `js/products.js` | Catalog (mirrors the app's demo catalog) and simple 3D stand-in models per product |
| `js/houses.js` | Floorplans for the 3 enterable houses and the decorative houses |
| `js/world.js` | Builds the street, houses, furniture, doors and colliders from the data |
| `js/main.js` | Rendering, controls, picking, product card, cart/budget HUD, minimap |
| `js/tour.js` | Scripted tour steps |
| `tools/video_to_3d.py` | 360° video → textured GLB product (Object Capture or COLMAP + OpenMVS) |
| `js/scanned.js`, `models/scanned/` | Products made by `video_to_3d.py` (generated) |
| `gallery.html`, `tools/build_gallery.py`, `js/modelviews.js` | Numbered spinning preview of every model (generated `gallery.json`) and the shared preview renderer also used by the in-app Products list |
| `tools/record_tour.py` | Renders the tour frame by frame to MP4 (Playwright + ffmpeg) |

The street is a divided boulevard: a planted median with trees, shrubs and flowers, stone-tile sidewalks with tree pits every 5 m, and each house entrance has stone gate pillars with lanterns and open iron gates under an iron arch. The street, median and neighbor houses repeat for 520 m so it fades into the horizon, and behind the houses is a hilly golf resort with six holes (fairways, greens, flags, bunkers), a cart path and golf carts driving it.
