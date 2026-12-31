from pathlib import Path
import gzip,base64
page=Path('index.html').read_text()
source=Path('map.bundle.js').read_text()
encoded=base64.b64encode(gzip.compress(Path('magapo.glb').read_bytes(),mtime=0)).decode()
license=Path('THREE-LICENSE.txt').read_text()
assert '</script' not in source.lower()
payload='<script>/*'+license+'*/\nwindow.mapBytes="'+encoded+'";\n'+source+'\n</script>'
Path('Magapo-Preview.html').write_text(page.replace('<script src="map.bundle.js"></script>',payload))
