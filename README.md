# Magapo Spring Resort · site study

Open Magapo-Preview.html directly in a WebGL 2 browser, or serve the folder over HTTP and open index.html. The preview makes no booking requests. The links in the guided tour open third-party footage.

## Evidence and limits

The model is a hand-built approximation, with the long pool edge as its local X axis. In resort.py Z is height. In magapo.glb Y is height and the other axes are X and −Y. One unit represents approximately one metre. The outline of the landscaped ground is an illustration. It does not represent a property boundary.

| Reference | Features | Check on site |
| --- | --- | --- |
| [Satellite view](https://www.google.com/maps/@13.60741,123.329185,20z/data=!3m1!1e3) and [visitor photos](https://magapo-spring-resort.wheree.com/) | Main pool axis, outline, blue edging and surrounding vegetation | Measure both diagonals, every corner and the notch. Confirm where paving begins. |
| [Poolside](https://www.youtube.com/watch?v=0R0kSa0lofk&t=357s) and [stairs](https://www.youtube.com/watch?v=0R0kSa0lofk&t=402s) | Radial roofs, railings, roughly six steps | Verify cottage count, IDs, dimensions and deck heights. The 1.02 m rise assumes 17 cm per riser. |
| [Bridge](https://www.youtube.com/watch?v=V_gsiMoHVIk&t=189s) and [walkway](https://www.youtube.com/watch?v=V_gsiMoHVIk&t=253s) | Bamboo decking and raised path with railings | Verify their current locations and connections. |
| [Slide under construction](https://www.youtube.com/watch?v=0R0kSa0lofk&t=268s) | Coloured slide | Record current play equipment and pool count. |

This version depicts three swimming areas and a pond. The reported five-pool layout could not be mapped confidently. The six selectable cottages, their categories and positions are examples. Entrance, reception, parking, changing facilities, concealed buildings and remaining pools need a continuous walkthrough. No depths or accessibility routes are verified. Do not use this study for navigation or live reservations.

## Rebuild

Run resort.py in a fresh empty Blender 5.2 scene to regenerate the editable objects. Back up manual work first. Rerunning replaces objects tagged magapo. The hosted scene is revision 2 of the private Blender project.

For the optimised web model, run the following in this directory with Python 3 and Node installed.

```sh
python3 -B build.py
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
npx esbuild map.js --bundle --minify --format=iife --outfile=map.bundle.js
python3 offline.py
```

The Python build writes a compact GLB from the same geometry as Blender. It does not read manual edits from a .blend file. Transfer corrections to resort.py and update the guided stops in map.js. Three.js uses mesh bounds for the six reservation targets. Update the count check and preview names if inventory changes. See THREE-LICENSE.txt.
