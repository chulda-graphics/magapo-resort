from pathlib import Path
import gzip,base64,json
page=Path('index.html').read_text()
source=Path('map.bundle.js').read_text()
encoded=base64.b64encode(gzip.compress(Path('magapo.glb').read_bytes(),mtime=0)).decode()
license=Path('THREE-LICENSE.txt').read_text()
assert '</script' not in source.lower()
maps={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(Path('textures').glob('*.webp'))}
assert len(maps)==9
payload='<script>/*'+license+'*/\nwindow.mapTextures='+json.dumps(maps)+';window.mapBytes="'+encoded+'";\n'+source+'\n</script>'
Path('Magapo-Preview.html').write_text(page.replace('<script src="map.bundle.js"></script>',payload))
