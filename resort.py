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
# Map local XY basis is rotated 39 degrees east of the screen horizontal.
# Open context edges are not property boundaries.
boundary=[(-69,8),(-57,1),(-34,-10),(-13,-18),(15,-15),(33,7),(44,28),(40,40),(23,43),(3,38),(-20,44),(-47,43),(-67,25)]
slab(boundary,-1.5,1.44,'668249','73573b')
slab(boundary,-.065,.065,'758e46','4f692f')
blocks=[]
paths=[]
trunks=[]
pools=[]
def stretch(p,width,col,z=.026):
 for (x,y),(v,w) in zip(p,p[1:]):
  l=hypot(v-x,w-y);a=(w-y)*width/(2*l);b=(x-v)*width/(2*l)
  cap([(x+a,y+b,z),(v+a,w+b,z),(v-a,w-b,z),(x-a,y-b,z)],col)
  cap(ellipse(x,y,z,width/2,width/2,12),col)
  paths.append((x,y,v,w,width))
group('Approach and garden paths')
stretch([(-53,37),(-49,35),(-35,34),(-22,31),(-12,27),(-8,18),(-9.5,13),(-7,8)],2.55,'baa376')
stretch([(-61,9),(-54,10),(-37,15),(-26,17),(-16,19),(-7,18),(7,18),(16,20),(28,33)],1.85,'c2ad82')
stretch([(-28,16),(-29,6),(-28,2.3),(-21,2.3),(-15,2.4),(-11,4),(9,5.8),(16,6),(19,16),(24,25)],2.15,'c5ac83',.032)
stretch([(-27,-6),(-27,2),(-13,2.25)],1.45,'c9a678')
stretch([(-30,-6),(-29,2)],1.6,'c2ae90')
stretch([(-31,32),(-29,24),(-26,17)],1.3,'b87656')
group('Upper garden')
slab([(-18,6.9),(-9,6.9),(-9,14),(-18,14)],0,1.02,'789348','866752')
for j in range(6):
 box(-12,4.98+.35*j,0,2.4,.351,.17*(j+1),'ce9a65')
 for k in range(1,4):box(-13.2+.6*k,4.98+.35*j,.17*(j+1),.014,.34,.007,'765536')
for x in [-13.15,-10.85]:
 for j in [0,2,5]:beam((x,4.98+.35*j,.17*(j+1)),(x,4.98+.35*j,1.08+.17*j),.065,wood)
 beam((x,4.8,1),(x,6.9,2.02),.079,light)
# Estimated plan aligned to the long pool edge, not cadastral coordinates.
group('Main court • stone paving')
court=[(-13,-6.3),(11.9,-6.3),(12.4,6.4),(-9,7.4),(-11,4.6),(-13,4.6)]
slab(court,0,.085,'958875')
def inside(x,y,p):
 return sum((b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a for (a,b),(c,d) in zip(p,p[1:]+p[:1]))%2
# Looking towards the round pool, the rectangular bay is on the garden side.
pool=[(-11,-4.4),(10,-4.4),(11,-3.5),(11,4.85),(8,4.32),(6,4.25),(1,4.95),(-4.6,3.0),(-4.6,5.64),(-8.75,5.64),(-8.75,3.55),(-11,3.55)]
# Keep deterministic vegetation placements while replacing the oversized honeycomb deck.
for j in range(-10,12):
 for i in range(-21,22):
  x=(i+(j%2)*.5)*.71;y=j*.62
  if inside(x,y,court) and not inside(x,y,pool):R.randrange(5)
def basin(name,p,z,color):
 pools.append(p)
 group(name+' • coping')
 for (x,y),(a,b) in zip(p,p[1:]+p[:1]):
  n=max(1,round(hypot(a-x,b-y)/.29))
  for i in range(n):
   def pt(t):return (x+(a-x)*t/n,y+(b-y)*t/n,z+.03)
   # Broad flat glazed coping, narrow cement joints and recessed waterline.
   dx=(a-x)/hypot(a-x,b-y);dy=(b-y)/hypot(a-x,b-y)
   def edge(k,o):
    X,Y,Z=pt(k)
    return (X-o*dy,Y+o*dx)
   def border(t):return [edge(i+t,-.32),edge(i+1-t,-.32),edge(i+1-t,.055),edge(i+t,.055)]
   slab(border(-.008),.055,.093,'67757a')
   slab(border(.012),.065,.096,R.choice(['2a76ac','2b81c1','2574b3','3586c0']))
 group(name+' • water')
 # Ear clipping keeps the recessed corners dry on both irregular shorelines.
 def turn(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 q=[(x,y,z) for x,y in p]
 while len(q)>3:
  for i,b in enumerate(q):
   a=q[i-1];c=q[(i+1)%len(q)]
   if turn(a,b,c)<=0:continue
   if any(min(turn(a,b,v),turn(b,c,v),turn(c,a,v))>=-1e-9 for v in q if v not in (a,b,c)):continue
   tri(a,b,c,color);q.pop(i);break
  else:raise ValueError(name)
 tri(*q,color)
basin('Spring pool',pool,.137,aqua)
# Estimated from the 2025 overhead pass, normalised to the existing 22 m baseline.
for x,y,w,d,name in [(-22.95,-1.9,3.22,3.46,'Shallow pool'),(-15.8,-1.25,3.08,3.08,'Round pool'),(33,26,6.6,4.45,'Play pool')]:
 group(name+' • surround')
 def footprint(a,b):
  if name=='Shallow pool':return [(x-a,y-b),(x+a,y-b),(x+a,y+b),(x-a,y+b)]
  angle=1.01 if x>0 else 0
  return [(x+v*cos(angle)-q*sin(angle),y+v*sin(angle)+q*cos(angle)) for v,q,_ in ellipse(0,0,0,a,b,36)]
 slab(footprint(w+.62,d+.6),.004,.08,'ab9f88')
 basin(name,footprint(w,d),.127,'50cbda')
bend=[(16.4,5.65),(21.6,-2.1),(23,-2.35),(29.7,4.3),(34,12.2),(33.8,13.4),(27,18.55),(26.05,18.3),(24.3,13.1),(22,9.6),(17,6.9)]
group('Bend surround')
for a,b in zip(bend,bend[1:]+bend[:1]):stretch([a,b],1.46,'968472',.081)
basin('Shaded pool',bend,.127,'267cc0')
# Provisional cottage inventory. Roof centres under canopy remain uncertain.
shelters=[(-15.7,-7.3,0,.91),(-10.5,-7.85,0,.94),(-5.35,-7.93,0,.88),(6.25,8.5,0,.94),(11.2,8.88,0,.94),(17.5,11.3,0,1.02)]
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
  beam(p(a,0,2.27),p(a,2.12,2.88),.071,dark)
  if j in ([1,2] if i<3 else [5,6]):continue
  for r in [1.28,1.49,1.69]:beam(p(a,r,.66),p(b,r,.66),.106,light,8)
  beam(p(a,1.46,.23),p(a,1.46,.65),.091,dark)
  beam(p(a,1.51,.63),p(a,1.78,1.27),.065,wood)
  beam(p(a,1.66,1.1),p(b,1.66,1.1),.071,wood)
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
  beam(e,peak,.053,'755140')
  for k in range(1,5):
   q=tuple(A+(B-A)*k/5 for A,B in zip(e,f))
   beam(q,peak,.013,'695049',4,.007)
  for k in range(1,7):
   def rise(v):return tuple(A+(B-A)*k/7 for A,B in zip(v,peak))
   beam(rise(e),rise(f),.012,'492e21',4)
 beam((x,y,top-.08),(x,y,top+.17),.09,wood)
for i,t in enumerate(shelters):cottage(i,*t)
group('Pond edge')
pond=[(-57,5),(-38,8),(-34,19),(-43,23),(-56,20)]
slab(pond,0,.046,'5e6243')
group('Pond • water')
cap([(x,y,.063) for x,y in pond],'496f57')
group('Bamboo bridge')
for k in range(148):
 t=k/147;x=-57.8+22.05*t;y=9.05+6.5*t;h=.15+.24*sin(pi*t)
 beam((x+.21,y-.78,h),(x-.21,y+.78,h),.082,R.choice(['a3834e','b4935d','956c4d']))
 for side in [-1,1]:
  def post(j):
   f=j/147
   return (-57.8+22.05*f-.21*side,9.05+6.5*f+.73*side,1.16+.24*sin(pi*f))
  if k%7==0:
   px,py,pz=post(k);beam((px,py,0),post(k),.068,wood)
   if k:beam(post(k-7),post(k),.059,light)
def pavilion(x,y,w,d,h,color):
 group('Roof at %d %d'%(x,y))
 blocks.append([x,y,w,d])
 box(x,y,0,w,d,h,'ab9673')
 for sign in (-1,1):
  for i in range(6):
   box(x+w*((i+.5)/6-.5),y+sign*d/2,h*.27,w*.115,.07,h*.48,'382e24')
  quad((x-w*.56,y+sign*d*.58,h),(x+w*.56,y+sign*d*.58,h),(x+w*.4,y,h+1.6),(x-w*.4,y,h+1.6),color)
  tri((x+sign*w*.56,y-d*.58,h),(x+sign*w*.56,y+d*.58,h),(x+sign*w*.4,y,h+1.6),color)
  for i in range(20):
   f=i/19-.5
   beam((x+w*f*1.12,y+sign*d*.58,h),(x+w*f*.8,y,h+1.6),.03,'937766',4)
pavilion(-11.5,31.3,11.5,6.5,3.4,'593c37')
pavilion(-24.6,14.1,5.7,3.8,2.4,'866751')

pavilion(-32,29,5.8,4.1,2.65,'785a42')
# Open span through the bridge shelter
group('Bridge pavilion')
for x in [-56,-52]:
 for y in [8.45,12.25]:beam((x,y,.08),(x,y,3),.106,wood)
p=ellipse(-54,10.35,2.9,3.55,3.22,8)
for j in range(8):tri(p[j-1],p[j],(-54,10.35,4.7),'866e55')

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
def shift(name,dx,dy):
 def pt(p):return (p[0]+dx,p[1]+dy,p[2])
 groups[name]=[(pt(a),pt(b),pt(c),col) for a,b,c,col in groups[name]]
shift('Kids • spiral slide and platform',17,34.4)
rails=[]
group('Bamboo • pool link')
stretch([(11,5.15),(16.15,5.85),(22.15,10.8),(25.5,19.5),(30,24)],1.48,'ac916a',.084)
for a,b in [((11.5,4.3),(15.75,4.95)),((16,4.75),(20.75,-2.5)),((11.5,6.1),(15.75,6.67))]:
 n=round(hypot(b[0]-a[0],b[1]-a[1])/1.5)
 def pt(i,h):return (a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,h)
 for i in range(n+1):
  beam(pt(i,0),pt(i,1.1),.066,wood)
  if i:
   for low,high in [(1,1),(.24,1),(1,.24)]:beam(pt(i-1,low),pt(i,high),.05,light)
 rails.append([*a,*b])
group('Rocks • stream bed')
stream=[(-30,-10.8),(-16,-15.5),(8,-15),(16,-10),(13,-7.7),(0,-8.5),(-11,-10.6),(-24,-7.3)]
slab(stream,0,.04,'83705b')
group('Pond stream • water')
stretch([(-26,-9.7),(-14,-13),(2,-11.1),(13,-9.8)],2.25,'61868a',.07)
group('Rocks • stream boulders')
for i in range(310):
 x=u(-29,16);y=u(-15.4,-7.4)
 if inside(x,y,stream):
  r=u(.14,1.04)
  lump(x,y,.06,r,r*u(.55,1.2),r*u(.48,1.25),R.choice(['887963','635c55','777164','98928a']),9)
# Open-sided garden shelters with continuous benches.
for x,y,w,d in [(-18.9,4.5,9.8,3.25),(-2.8,13.75,12.5,3.65)]:
 group('Roof • garden shelter %d'%x)
 blocks.append([x,y,w,d])
 box(x,y,0,w,d,.24,'897862')
 for sign in [-1,1]:
  Y=y+sign*d*.46
  for i in range(6):
   X=x+w*(i/5-.5)
   beam((X,Y,.22),(X,Y,2.64),.09,wood)
  box(x,Y,.69,w,.38,.12,light)
  box(x,Y,1.22,w,.095,.11,wood)
  quad((x-w*.54,y+sign*d*.61,2.58),(x+w*.54,y+sign*d*.61,2.58),(x+w*.54,y,3.65),(x-w*.54,y,3.65),'70635c')
group('Garden steps')
for j in range(22):
 t=j/21
 box(-6-2.4*t-1.25*sin(pi*t),6.75+t*5.1,.033,1.05,.21,.06,'cb9c69')
# Planting is indicative of density, not an inventory of trees.
def palm(x,y,z,h):
 trunks.append((x,y,.32))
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
 trunks.append((x,y,.43))
 beam((x,y,z),(x,y,z+h*.79),h*.032,'665237',7,h*.019)
 for j in range(6):
  a=j*2.4;x1=x+h*.211*cos(a);y1=y+h*.211*sin(a)
  t=z+h*u(.66,.89)
  beam((x,y,z+h*.4),(x1,y1,t),.085,'675232',5)
  lump(x1,y1,t,h*.254,h*.239,h*.25,R.choice(['255b37','315e2c','467933','487633','628c39','356834']))
group('Woodland • canopy')
def clear(x,y):
 if not inside(x,y,boundary) or -16<x<14 and -11<y<15:return False
 if inside(x,y,stream) or -28<x<-10 and -11<y<6 or 11<x<35 and -4<y<19:return False
 if -60<x<-33 and 3<y<24:return False
 if 16<x<30 and 1<y<5:return False
 if any(abs(x-a)<w/2+2 and abs(y-b)<d/2+2 for a,b,w,d in blocks):return False
 for a,b,v,w,width in paths:
  t=max(0,min(1,((x-a)*(v-a)+(y-b)*(w-b))/((a-v)**2+(b-w)**2)))
  if hypot(x-a-t*(v-a),y-b-t*(w-b))<2.15:return False
 return all(not inside(x,y,p) and min(hypot(x-a,y-b) for a,b in p)>2.3 for p in pools)
for i in range(280):
 x=u(-66,42);y=u(-16,42)
 if clear(x,y):tree(x,y,0,u(4,9.2) if y>3 else u(2.5,5.4))
group('Coconut grove')
for x,y in [(-24,6),(-9,15.4),(-5,16.8),(4,13),(9,12),(14,10),(19,22),(-13,-5.6),(-2,-9),(10,-9),(13,-3),(-19.4,-7.6),(-31,-2),(-16,16)]:
 palm(x,y,0,u(6,10))
for j in range(70):
 x=u(-65,41);y=u(-12,39)
 if clear(x,y):palm(x,y,0,u(6,10))
group('Ferns and garden beds')
for x,y in [(-10,-9),(-7,-10),(-18,-8),(9,-7),(30,19),(34,9),(-17,7),(-20,7),(8,8),(-10,11),(-2,11),(15,9),(-32,6),(-31,19),(-46,23),(-28,27),(20,22),(25,31)]:
 for j in range(12):
  v=x+u(-1.55,1.55);w=y+u(-.7,.7);z=1.02 if -18<v<-9 and 7<w<14 else 0
  lump(v,w,z+.32,.56,.52,u(.44,.95),R.choice(['307041','58792b','729327','668543','3d662a']),5)
  if j%2:lump(v,w,z+1,.14,.14,.16,R.choice(['fabc43','df6471','cc3b38']),5)

# Timber trim at the terrace, low wall and planting pockets. Heights are estimates.
group('Terrace • stone facing')
for x0,x1 in [(-18,-13.23),(-10.77,-9)]:
 for j in range(4):
  for k in range(9):
   left=max(x0,x0+(k-.5*(j%2))*.67);right=min(x1,x0+(k+1-.5*(j%2))*.67)
   if right>left:box((left+right)/2,6.898,.255*j,right-left-.009,.07,.243,R.choice(['9e8b74','756951','917860']))
 box((x0+x1)/2,6.92,.996,x1-x0,.26,.072,'806044')
group('Stepping stones • approach')
for i in range(26):
 t=i/25
 box(-31+2*t,32-8*t,.032,.96,.257,.036,'a75b50')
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
 # Render-time variation for the editable Blender copy. The web viewer uses
 # separately packed photographic material studies for these same surfaces.
 for mat in bpy.data.materials:
  if not mat.name.startswith("MR_") or not mat.users or not mat.use_nodes:continue
  nodes=mat.node_tree.nodes; link=mat.node_tree.links.new
  bs=nodes.get("Principled BSDF")
  if not bs or bs.inputs["Base Color"].is_linked:continue
  water=mat.name[3:9] in ['1ab9d0','50cbda','496f57']
  coords=nodes.new('ShaderNodeTexCoord');coords.location=(-950,0)
  noise=nodes.new('ShaderNodeTexNoise');noise.location=(-660,0)
  noise.inputs['Scale'].default_value=6 if water else 14
  noise.inputs['Detail'].default_value=5
  link(coords.outputs['Object'],noise.inputs['Vector'])
  ramp=nodes.new('ShaderNodeValToRGB');ramp.location=(-390,0)
  for el,mult in zip(ramp.color_ramp.elements,[.36,1.37]):
   el.color=tuple(min(1,v*mult) for v in mat.diffuse_color[:3])+(1.,)
  link(noise.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
  bump=nodes.new('ShaderNodeBump');bump.location=(-390,-260)
  bump.inputs['Strength'].default_value=.28
  bump.inputs['Distance'].default_value=.023 if water else .012
  link(noise.outputs['Fac'],bump.inputs['Height']);link(bump.outputs['Normal'],bs.inputs['Normal'])
  if water:bs.inputs['Roughness'].default_value=.095
 sc=bpy.context.scene
 sc.world=bpy.data.worlds.new('Tropical daylight');sc.world.color=(.68,.79,.91)
 sun=bpy.data.lights.new('Morning sun','SUN');sun.energy=4.25;sun.angle=.15
 ob=bpy.data.objects.new('Morning sun',sun);ob.rotation_euler=(.46,-.54,-.12);ob['magapo']=True;sc.collection.objects.link(ob)
 camera=bpy.data.cameras.new('Resort overview');ob=bpy.data.objects.new('Resort overview',camera);sc.collection.objects.link(ob);ob['magapo']=True
 ob.location=(-57,-42,115);ob.rotation_euler=(mathutils.Vector((-10,12,0))-ob.location).to_track_quat('-Z','Y').to_euler()
 camera.type='ORTHO';camera.ortho_scale=142;sc.camera=ob
 sc.render.resolution_x=1280;sc.render.resolution_y=800;sc.render.resolution_percentage=100
 result={'groups':len(groups),'triangles':sum(map(len,groups.values()))}
