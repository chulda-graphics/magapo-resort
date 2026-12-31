# Magapo Spring Resort · site study

Open Magapo-Preview.html directly in a WebGL 2 browser, or serve the folder over HTTP and open index.html. Click a roof or a numbered marker for its reservation form. Drafts are stored locally by provisional cottage ID. No requests are transmitted, no availability is checked and no inventory is held.

The aerial revision moved the provisional markers. A saved cottage number is not a confirmed physical unit. Use Full map for the north-up overview. Walkthrough starts at the south-west end of the long pool. Use WASD or the on-screen direction buttons to move, drag to look, and press Escape or Map to leave. Left and right arrows turn and up and down move. Opening the booking form pauses movement.

![Poolside material study](poolside.png)

This study uses the walkthrough geometry and textures with a separate software renderer. Lighting, water and shadows will differ in WebGL. The overhead study below looks towards the round pool, with the stream on the left. Its lighting is also rendered separately.

![Pool sequence](overview.png)

The textures folder contains generated surface, planting and sky images. Visitor photographs and video informed the palette, blue tiled coping, concrete paving, radial shelter roofs, log rails and planting. The surrounding skyline, garden beds and orientation of the openings towards the pool are estimates. The GLB supplies geometry. Three.js adds the texture mapping, instanced foliage, lighting and water reflections at runtime. Blender uses its own procedural materials.

## Evidence and limits

The model is a hand-built approximation, with the long pool edge as its local X axis. In resort.py Z is height. In magapo.glb Y is height and the other axes are X and −Y. One unit represents approximately one metre. The outline of the landscaped ground is an illustration. It does not represent a property boundary.

| Reference | Features | Check on site |
| --- | --- | --- |
| [Anyway Highway, 3 February 2025](https://www.facebook.com/watch/?v=664270762592707) | 0:58–1:03 and 1:19–1:26 show the pool sequence and stream. At 2:02 the railing and corner are visible from the opposite direction. | Confirm pool lengths and levels. The 22 m baseline is an estimate. |
| [Pili City, 25 January 2021](https://www.facebook.com/PiliCity2022/posts/magapo-natural-water-resort-zone-2-currypilicamarines-sur-aerial-shoot-entrnce-a/2490500894589690/) | The garden-side bay, two long shelters and curving steps are visible in the [oblique view](https://www.facebook.com/photo/?fbid=2490499144589865&set=pcb.2490500894589690). | Check current shelter footprints and stair connections. |
| [Satellite view](https://www.google.com/maps/@13.60741,123.329185,20z/data=!3m1!1e3) and [visitor photos](https://magapo-spring-resort.wheree.com/) | Main pool axis, outline, blue edging and surrounding vegetation | Measure both diagonals, every corner and the notch. Confirm where paving begins. |
| [Poolside](https://www.youtube.com/watch?v=0R0kSa0lofk&t=357s) and [stairs](https://www.youtube.com/watch?v=0R0kSa0lofk&t=402s) | Radial roofs, railings, roughly six steps | Verify cottage count, IDs, dimensions and deck heights. The 1.02 m rise assumes 17 cm per riser. |
| [Bridge](https://www.youtube.com/watch?v=V_gsiMoHVIk&t=189s) and [walkway](https://www.youtube.com/watch?v=V_gsiMoHVIk&t=253s) | Bamboo decking and raised path with railings | Verify their current locations and connections. |
| [Slide under construction](https://www.youtube.com/watch?v=0R0kSa0lofk&t=268s) | Coloured slide | Record current play equipment and pool count. |

The long pool points north-east. The approximate scale comes from the map's 10 m bar. The crossing is roughly 45–50 m west of the pool centre. From the south-west end, the sequence is a rectangular pool, a round pool, the long pool with a side bay, then a bent basin leading towards the play area. The play pool outline and the bridge approach remain especially uncertain. The previously guessed waterfall has been omitted pending a location check. The model shows five swimming areas and a pond. Features beneath trees, the six numbered cottages, building uses, exact path connections and all height changes require field verification. Neither the extent nor the appearance of the grounds is surveyed. Do not use this draft for directions or live reservations.

## Rebuild

Run resort.py in a fresh empty Blender 5.2 scene to regenerate the editable objects. Back up manual work first. Rerunning replaces objects tagged magapo. The hosted scene is revision 5 of the private Blender project.

For the optimised web model, run the following in this directory with Python 3 and Node installed.

```sh
python3 -B build.py
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
npx esbuild map.js --bundle --minify --format=iife --outfile=map.bundle.js
python3 offline.py
```

The Python build writes a compact GLB from the same geometry as Blender. It does not read manual edits from a .blend file. Transfer corrections to resort.py and regenerate layout.json with build.py. Update ground() in map.js for changes to the bridge, raised walk, stairs, garden and decking. Collision checks for water, trunks, buildings, shelters and outer edges use layout.json. Three.js uses mesh bounds for the six reservation targets. Update the count check and preview names if inventory changes. See THREE-LICENSE.txt.
