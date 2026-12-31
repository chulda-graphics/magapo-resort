"""Magapo field draft. Metres estimated, +Y towards the far pool deck.
Run in an empty Blender scene. In plain Python the same mesh data builds the web asset."""
from math import sin,cos,pi,sqrt,hypot
from random import Random
R=Random(1432)
u=R.uniform
TAU=pi*2
groups={}
def group(name):
 global mesh
 mesh=groups.setdefault(name,[])
def tri(a,b,c,col): mesh.append((a,b,c,col))
def quad(a,b,c,d,col):
 tri(a,b,c,col);tri(a,c,d,col)
def cap(p,col):
 m=tuple(sum(v)/len(p) for v in zip(*p))
 for a,b in zip(p,p[1:]+p[:1]):tri(m,a,b,col)
def connect(a,b,col):
 for i in range(len(a)):quad(a[i-1],a[i],b[i],b[i-1],col)
def ellipse(x,y,z,w,d,n=32):
 return [(x+w*cos(i*TAU/n),y+d*sin(i*TAU/n),z) for i in range(n)]
def slab(p,z,h,top,side=None):
 a=[(x,y,z) for x,y in p];b=[(x,y,z+h) for x,y in p]
 cap(b,top);connect(a,b,side or top);cap(a[::-1],side or top)
def box(x,y,z,w,d,h,col):
 a=w/2;b=d/2
 slab([(x-a,y-b),(x+a,y-b),(x+a,y+b),(x-a,y+b)],z,h,col)
def disk(x,y,z,w,d,h,col,n=24):slab([p[:2] for p in ellipse(x,y,z,w,d,n)],z,h,col)
def beam(a,b,r,col,n=6,end=None):
 x,y,z=[j-i for i,j in zip(a,b)];s=hypot(x,y);l=hypot(s,z)
 if l<.0001:return
 v=(-y/s,x/s,0) if s else (1,0,0)
 w=(-z*v[1]/l,z*v[0]/l,(x*v[1]-y*v[0])/l)
 def loop(p,t):return [tuple(p[k]+t*(cos(i*TAU/n)*v[k]+sin(i*TAU/n)*w[k]) for k in range(3)) for i in range(n)]
 f=loop(a,r);g=loop(b,r if end is None else end)
 connect(f,g,col);cap(g,col);cap(f[::-1],col)
def line(points,r,col,n=6):
 for a,b in zip(points,points[1:]):beam(a,b,r,col,n)
def lump(x,y,z,w,d,h,col,n=7):
 lo=ellipse(x,y,z-h*.35,w*.77,d*.77,n)
 mid=ellipse(x,y,z,w,d,n)
 hi=ellipse(x+w*.1,y,z+h*.62,w*.62,d*.62,n)
 connect(lo,mid,col);connect(mid,hi,col)
 for j in range(n):
  tri(hi[j-1],hi[j],(x,y,z+h),col)
  tri(lo[j],lo[j-1],(x,y,z-h*.75),col)
wood='593522';light='97613a';dark='3c2b20';tile='267ac2';aqua='1ab9d0'
group('Ground • illustrative extent')
boundary=[]
for i in range(120):
 a=TAU*i/120;f=1+.027*sin(7*a)+.015*cos(13*a)
 boundary.append((32*cos(a)*f,20*sin(a)*f))
slab(boundary,-2.3,2.18,'739055','806246')
slab(boundary,-.13,.13,'839b52','55683e')
# Low northern bank, six visible risers. Actual levels to be measured.
group('Upper garden')
slab([(-18,6.9),(-10.7,6.9),(-10.1,7.86),(11,7.86),(13,10),(10,15),(0,18),(-15,15),(-19,11)],0,1.02,'799249','85634b')
for j in range(6):
 box(-12,4.98+.35*j,0,2.4,.351,.17*(j+1),'ce9a65')
 for k in range(1,4):box(-13.2+.6*k,4.98+.35*j,.17*(j+1),.014,.34,.007,'765536')
for x in [-13.15,-10.85]:
 for j in [0,2,5]:beam((x,4.98+.35*j,.17*(j+1)),(x,4.98+.35*j,1.08+.17*j),.065,wood)
 beam((x,4.8,1),(x,6.9,2.02),.079,light)
# Estimated plan aligned to the long pool edge, not cadastral coordinates.
group('Main court • stone paving')
court=[(-13,-5),(-6,-5.1),(3,-6.4),(10,-5.9),(12.35,-3.4),(12.35,3.1),(10,5.8),(-8,6.72),(-13.4,4.1)]
slab(court,0,.085,'958875')
def inside(x,y,p):
 return sum((b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a for (a,b),(c,d) in zip(p,p[1:]+p[:1]))%2
pool=[(-10.1,-3.4),(1.8,-3.1),(1.9,-4.5),(9.8,-4),(11.1,2.8),(-.1,3.8),(-4.6,2.5),(-5.7,4.4),(-11.5,1.9)]
for j in range(-10,12):
 for i in range(-21,22):
  x=(i+(j%2)*.5)*.71;y=j*.62
  if inside(x,y,court) and not inside(x,y,pool):
   p=ellipse(x,y,.093,.402,.402,6)
   cap([(x+.98*(a-x),y+.98*(b-y),z) for a,b,z in p],R.choice(['b4a994','c1b39d','b1a48d','c5b498','ac9c85']))
def basin(name,p,z,color):
 group(name+' • coping')
 for (x,y),(a,b) in zip(p,p[1:]+p[:1]):
  n=max(1,round(hypot(a-x,b-y)/.29))
  for i in range(n):
   def pt(t):return (x+(a-x)*t/n,y+(b-y)*t/n,z+.03)
   beam(pt(i+.012),pt(i+.988),.194,R.choice(['297bc0','308edc','266bb4','429ad9']),4)
 group(name+' • water')
 if name=='Spring pool':
  # Split the corner at the recess so water does not cover the notch.
  cap([(x,y,z) for x,y in [p[0],p[1],(1.9,3.62142857),*p[5:]]],color)
  cap([(x,y,z) for x,y in [p[1],*p[2:5],(1.9,3.62142857)]],color)
 else:cap([(x,y,z) for x,y in p],color)
basin('Spring pool',pool,.137,aqua)
for x,y,w,d,name in [(18,-.3,4.65,3.5,'Shallow pool'),(16,-8.4,4.4,3.25,'Play pool')]:
 group(name+' • surround')
 disk(x,y,.004,w+.83,d+.82,.086,'b5ab90',48)
 basin(name,[p[:2] for p in ellipse(x,y,0,w,d,48)],.127,'50cbda')
# Provisional shelter anchors. Central support, timber seats and radial roofing.
shelters=[(-15.9,.3,0,1.27),(-7.65,5.47,.09,1),(-1.4,5.52,.09,1),(5.3,5.36,.09,1),(14,7,0,1.16),(21.6,5.6,0,1.08)]
def cottage(i,x,y,z,s):
 group('Cottage %02d • provisional'%(i+1))
 disk(x,y,z,2.14*s,2.14*s,.22,'795139',8)
 for j in range(-7,8):
  t=j*.24*s
  box(x,y+t,z+.22,2*sqrt((1.93*s)**2-t*t),.229*s,.038,R.choice(['956643','986b47','825638']))
 beam((x,y,z),(x,y,z+3.6),.18,wood,10)
 disk(x,y,z+.98,.89,.89,.13,light,12)
 for j in range(8):
  a=TAU*j/8;b=TAU*(j+1)/8
  def p(t,r,h):return (x+s*cos(t)*r,y+s*sin(t)*r,z+h)
  beam(p(a,0,2.27),p(a,1.52,2.88),.066,dark)
  if j in [5,6]:continue
  for h in [.64,.735]:beam(p(a,1.49,h),p(b,1.49,h),.116,light)
  beam(p(a,1.7,.24),p(a,1.7,1.34),.079,wood)
  beam(p(a,1.7,1.32),p(b,1.7,1.32),.075,light)
  beam(p(a,1.7,.55),p(b,1.7,1.29),.052,wood)
  beam(p(a,1.7,1.29),p(b,1.7,.55),.052,wood)
 top=z+2.69+1.4*s
 for j in range(8):
  a=j*TAU/8;b=a+TAU/8
  e=p(a,2.58,2.68);f=p(b,2.58,2.68);peak=(x,y,top)
  tri(e,f,peak,'704f40' if i==0 else '665952')
  beam(e,f,.085,dark)
  beam(e,peak,.077,'927766')
  for k in range(1,11):
   q=tuple(A+(B-A)*k/11 for A,B in zip(e,f))
   beam(q,peak,.035,'89766b',4,.012)
  for k in range(1,7):
   def rise(v):return tuple(A+(B-A)*k/7 for A,B in zip(v,peak))
   beam(rise(e),rise(f),.025,'503c36',4)
 beam((x,y,top-.08),(x,y,top+.17),.09,wood)
for i,t in enumerate(shelters):cottage(i,*t)
group('Pond • estimated location')
disk(-13,-10.2,.006,7.9,4.35,.045,'626645',56)
group('Pond • water')
cap(ellipse(-13,-10.2,.059,7.62,4.11,64),'467f71')
group('Bamboo bridge')
for k in range(61):
 y=-14.86+k*.155;h=.14+.31*sin(pi*k/60)
 beam((-13.87,y,h),(-12.13,y,h),.083,R.choice(['b08a53','b9935a','95754c']))
 for x in [-13.76,-12.24]:
  if k%10==0:
   beam((x,y,.04),(x,y,h+1.02),.078,wood)
   if k:beam((x,y-1.55,1.16+.31*sin(pi*(k-10)/60)),(x,y,h+1.02),.064,light)
  if k:beam((x,y-.155,h-.1),(x,y,h-.1),.081,wood)
group('Garden paths')
for a,b in [((-13,-5.55),(-13,-3.74)),((-13,-14.9),(-4,-16)),((-4,-16),(1,-6)),((7,-6),(11,-9)),((11,-9),(11,-4)),((11,-4),(15,-4.6)),((13,3.7),(22,3.7)),((-13,8.6),(6,8.6))]:
 x,y=a;v,w=b
 n=int(hypot(v-x,w-y)/.68)
 for j in range(n):
  t=j/n;z=1.025 if y>7 else .015
  box(x+t*(v-x),y+t*(w-y),z,1.15 if abs(w-y)>abs(v-x) else .57,.57 if abs(w-y)>abs(v-x) else 1.15,.038,'b87057')
group('Kids • spiral slide and platform')
disk(16,-8.4,.14,1.05,1.05,2.15,'e1b76d')
for k in range(8):
 a=TAU*k/8
 beam((16+.94*cos(a),-8.4+.94*sin(a),2.29),(16+.94*cos(a),-8.4+.94*sin(a),3.17),.052,'b74a36')
triangles=['eecc39','ec623f','1c70ba','67b636']
for i in range(2):
 prev=None
 for k in range(31):
  a=pi*i+k*.073;r=.94+k*.058
  row=[]
  for j in range(9):
   b=pi*j/8;d=r+.49*cos(b)
   row.append((16+cos(a)*d,-8.4+sin(a)*d,2.78-1.92*k/30-.48*sin(b)))
  if prev:
   for j in range(8):quad(prev[j],prev[j+1],row[j+1],row[j],triangles[(i+k//8)%4])
  if k in [10,22]:beam((16+r*cos(a),-8.4+r*sin(a),.14),row[4],.064,wood)
  prev=row
for k in range(8):
 a=k*pi/4
 tri((16,-8.4,3.92),(16+1.3*cos(a),-8.4+1.3*sin(a),3.18),(16+1.3*cos(a+.7854),-8.4+1.3*sin(a+.7854),3.18),triangles[k%4])
group('Falls and raised walk • suggested position')
for j in range(21):
 x=23+u(.7,2.4);y=u(-4,2)
 lump(x,y,.7,1.15,1,u(1,3.3),'605f51')
for j in range(12):
 y=-1.3+j*.145
 line([(24,y,3.45),(23.5,y,3.34),(22.9,y,2.56),(22.25,y,.18)],u(.055,.109),R.choice(['b2e4e1','e7f6e6','83c8ce']))
for j in range(16):
 x=11+j*.66
 box(x,-4.51,.09,.647,1.38,.095,'967958')
 for y in [-5.14,-3.88]:
  if j%3==0:
   beam((x,y,0),(x,y,1.14),.09,wood)
   if j:
    beam((x-1.98,y,1.1),(x,y,1.1),.075,light)
    beam((x-1.98,y,.24),(x,y,1.08),.05,wood)
    beam((x-1.98,y,1.08),(x,y,.24),.05,wood)
# Planting is indicative of density, not an inventory of trees.
def palm(x,y,z,h):
 a=u(0,TAU);v=cos(a)*h*.13;w=sin(a)*h*.13
 for k in range(9):
  def pt(j):return (x+v*sin(j*.18),y+w*sin(j*.18),z+h*j/9)
  beam(pt(k),pt(k+1),h*(.024-.00089*k),['90744c','785b3e','967f5e'][k%3],7)
 x,y,z=pt(9)
 for j in range(12):
  a=j*2.4;dx=cos(a);dy=sin(a);size=h*u(.34,.52);up=u(.23,1.0)
  def frond(t,b):
   spread=b*size*.118*sin(pi*t)**.65
   return (x+dx*size*t+dy*spread,y+dy*size*t-dx*spread,z+size*(up*t-t*t)-abs(spread)*.67)
  col=R.choice(['34642a','408532','6a9832','88ab3a','458438','316e36'])
  for k in range(9):
   t=k/9;q=(k+1)/9
   for b in [-1,1]:
    quad(frond(t,0),frond(q,0),frond(q,b),frond(t+.014,b*.84),col)
def tree(x,y,z,h):
 beam((x,y,z),(x,y,z+h*.79),h*.032,'665237',7,h*.019)
 for j in range(6):
  a=j*2.4;x1=x+h*.211*cos(a);y1=y+h*.211*sin(a)
  t=z+h*u(.66,.89)
  beam((x,y,z+h*.4),(x1,y1,t),.085,'675232',5)
  lump(x1,y1,t,h*.254,h*.239,h*.25,R.choice(['255b37','315e2c','467933','487633','628c39','356834']))
group('Woodland • canopy')
for i in range(98):
 a=i*TAU/98;x=cos(a)*u(26,30);y=sin(a)*u(15.8,18.9)
 if abs(x+12)<3 and y<0:continue
 h=u(4.2,9.5) if y>0 else u(1.35,3.4)
 tree(x,y,0,h)
group('Coconut grove')
for x,y,h in [(-20,5,9),(-19,-3,9),(-10,9,10),(-5,11,9),(1,10,11),(9,9,9),(11,5,7),(18,10,10),(25,6,9),(24,-8,7),(-21,-8,6),(-8,-6.7,7),(9.8,-7.8,6),(-17,12,10),(-23,9,7),(22,10,9)]:
 palm(x,y,1.02 if 7<y<14 and -17<=x<=10 else 0,h)
group('Ferns and garden beds')
for x,y in [(-10,-6),(-7,-6),(5,-7),(8,-8),(19,-13),(23,-6),(-17,-4),(-20,1),(9,5),(-9,9),(6,10),(-2,10),(17,8),(-18,5),(22,3)]:
 for j in range(13):
  v=x+u(-1.55,1.55);w=y+u(-.7,.7);z=1.02 if 7<y<14 and x<10 else 0
  lump(v,w,z+.33,.51,.53,u(.44,.97),R.choice(['307041','58792b','729327','668543','3d662a']),5)
  if j%2:lump(v,w,z+1,.18,.16,.19,R.choice(['fabc43','df6471','cc3b38']),5)

group('Garden understorey')
for k in range(62):
 a=k*TAU/62
 x=cos(a)*u(23,27);y=sin(a)*u(13.6,16.7)
 if y<-10 and -16<x<6:continue
 if x>10 and -12<y<7:continue
 z=1.02 if -12<x<10 and y>9 else 0
 for j in range(3):
  lump(x+u(-.8,.8),y+u(-.7,.7),z+.58,1.05,.96,u(.7,1.6),R.choice(['5d852e','356439','557c38','6d943b']),6)

try:
 import bpy
except ImportError:
 pass
else:
 import bpy,mathutils
 for obj in list(bpy.context.scene.objects):
  if obj.get('magapo'):bpy.data.objects.remove(obj,do_unlink=True)
 def linear(s):return tuple((int(s[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1.,)
 for name,faces in groups.items():
  verts=[];idx=[];ids={}
  for a,b,c,col in faces:
   face=[]
   for p in (a,b,c):
    if p not in ids:ids[p]=len(verts);verts.append(p)
    face.append(ids[p])
   idx.append(face)
  m=bpy.data.meshes.new(name);m.from_pydata(verts,[],idx);m.update()
  obj=bpy.data.objects.new(name,m);obj['magapo']=True;bpy.context.collection.objects.link(obj)
  origin=sum((mathutils.Vector(v) for v in verts),mathutils.Vector())/len(verts)
  m.transform(mathutils.Matrix.Translation(-origin));obj.location=origin
  palette=list(dict.fromkeys(f[3] for f in faces))
  for col in palette:
   mat=bpy.data.materials.get('MR_'+col)
   if not mat:
    mat=bpy.data.materials.new('MR_'+col);mat.diffuse_color=linear(col);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=linear(col)
    bs.inputs['Roughness'].default_value=.24 if 'water' in name else .81
   m.materials.append(mat)
  m.polygons.foreach_set('material_index',[palette.index(f[3]) for f in faces])
 sc=bpy.context.scene
 sc.world=bpy.data.worlds.new('Tropical daylight');sc.world.color=(.68,.79,.91)
 sun=bpy.data.lights.new('Morning sun','SUN');sun.energy=3.5;sun.angle=.15
 ob=bpy.data.objects.new('Morning sun',sun);ob.rotation_euler=(.46,-.54,-.12);ob['magapo']=True;sc.collection.objects.link(ob)
 camera=bpy.data.cameras.new('Resort overview');ob=bpy.data.objects.new('Resort overview',camera);sc.collection.objects.link(ob);ob['magapo']=True
 ob.location=(9,-55,55);ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
 camera.type='ORTHO';camera.ortho_scale=71;sc.camera=ob
 sc.render.resolution_x=1280;sc.render.resolution_y=800;sc.render.resolution_percentage=100
 result={'groups':len(groups),'triangles':sum(map(len,groups.values()))}
