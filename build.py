"""Write a compact GLB from the same geometry as the Blender scene."""
import json,struct,gzip,base64
from pathlib import Path
from resort import groups,boundary,pond,blocks,trunks,pools,shelters,stream,rails
nav=dict(rails=rails,stream=stream,boundary=boundary,pond=pond,blocks=blocks,trunks=trunks,pools=pools,shelters=shelters)
Path('layout.json').write_text(json.dumps(nav,separators=(',',':'))+'\n')
data=bytearray()
doc=dict(asset=dict(version='2.0',generator='Magapo Resort'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[dict(doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.84))])
def field(rows,fmt,kind,component,target,**kwargs):
 while len(data)%4:data.append(0)
 start=len(data)
 pack=struct.Struct('<'+fmt).pack
 for row in rows:data.extend(pack(*row))
 doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start,target=target))
 doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,componentType=component,count=len(rows),type=kind,**kwargs))
 return len(doc['accessors'])-1
for name,faces in groups.items():
 verts={};indices=[]
 for a,b,c,col in faces:
  for x,y,z in (a,b,c):
   point=(round(x,3),round(z,3),round(-y,3),col)
   indices.append((verts.setdefault(point,len(verts)),))
 assert len(verts)<65536
 points=[v[:3] for v in verts]
 colors=[tuple(round((int(v[-1][j:j+2],16)/255)**2.2*255) for j in (0,2,4))+(255,) for v in verts]
 pos=field(points,'3f','VEC3',5126,34962,min=list(map(min,zip(*points))),max=list(map(max,zip(*points))))
 rgb=field(colors,'4B','VEC4',5121,34962,normalized=True)
 idx=field(indices,'H','SCALAR',5123,34963)
 doc['scenes'][0]['nodes'].append(len(doc['nodes']))
 doc['nodes'].append(dict(name=name,mesh=len(doc['meshes'])))
 doc['meshes'].append(dict(name=name,primitives=[dict(attributes=dict(POSITION=pos,COLOR_0=rgb),indices=idx,material=0)]))
while len(data)%4:data.append(0)
doc['buffers']=[dict(byteLength=len(data))]
header=json.dumps(doc,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
out=struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(data),len(header),b'JSON')+header+struct.pack('<I4s',len(data),b'BIN\0')+data
Path('magapo.glb').write_bytes(out)
print('GLB',len(out),'gzip',len(gzip.compress(out)))
