import layout from './layout.json'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const $=s=>document.querySelector(s), icons={
map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',
walk:'M14 4a1.5 1.5 0 1 0 0-.1M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5m-6-8-2 5-4 2',
arrow:'M5 19 19 5M6 5h13v13',close:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
hut:'M2 11 12 3 22 11ZM6 11v9m12 0v-9M3 20h18M9 20v-5h6v5',
pool:'M2 12q2-3 5 0t5 0 5 0 5 0M2 18q2-3 5 0t5 0 5 0 5 0M6 8V4q0-3 3-1M13 8V4q0-3 3-1',
bridge:'M2 9q10-8 20 0M2 15q10-8 20 0M4 5v14M20 5v14M9 5v6m6-6v6'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('i').forEach(i=>i.outerHTML=icon(i.dataset.icon))
$('#loading').append($('.brand').cloneNode(true))

const cv=$('canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,500)
const waterTime={value:0},picking=new THREE.Raycaster()
let renderer,ready=false,selected=-1,W,H,last=0,dirty=true
const cabins=[],meshes=[],home=[-.681,1.20,2.05,1,2.5,0]
let cam=home.slice(),goal=home.slice()
const pins=layout.shelters.map((p,i)=>{
 const b=document.createElement('button')
 b.className='pin';b.textContent=String(i+1).padStart(2,'0');b.hidden=true
 b.setAttribute('aria-label','Book cottage '+(i+1));b.onclick=()=>book(i)
 $('#pins').append(b);return b
})
function schedule(){dirty=true}
function resize(){
 W=innerWidth;H=innerHeight;camera.aspect=W/H;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(W,H,false);schedule()
}
function view(){
 reflectDirty=true
 let [a,b,zoom,x,y,h]=cam
 let span=Math.max(122/camera.aspect,112),r=span/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*zoom)
 camera.position.set(x+r*Math.sin(a)*Math.cos(b),h+r*Math.sin(b),-y+r*Math.cos(a)*Math.cos(b))
 camera.lookAt(x,h,-y);camera.updateMatrixWorld()
 $('#place svg').style.transform='rotate('+((a+.681)*180/Math.PI-20)+'deg)'
 const used=[]
 pins.forEach((el,i)=>{
  let [x,y,z]=cabins[i];z+=2.1
  const v=new THREE.Vector3(x,z,-y).project(camera)
  let px=(1+v.x)*W/2,py=(1-v.y)*H/2
  let stem=21
  el.hidden=false
  const w=el.offsetWidth/2
  const clearPin=t=>py-t>=(H<500?80:118)&&py-t<=H-106&&!used.some(([a,b,r])=>Math.abs(a-px)<r+w+1&&Math.abs(b-py+t)<42)
  stem=[21,65,109,14,152].find(clearPin)??21
  const yy=py-stem
  if(v.z< -1||v.z>1||px<w+6||px>W-w-6||yy<(H<500?80:118)||yy>H-106||used.some(([a,b,r])=>Math.abs(a-px)<r+w+1&&Math.abs(b-yy)<42)){el.hidden=true;return}
  used.push([px,yy,w]);el.style.setProperty('--stem',stem+'px');el.style.left=px+'px';el.style.top=yy+'px'
 })
}
function frame(ms){
 if(!ready||document.hidden)return
 const dt=Math.min(70,ms-last)
 if(walking&&!modal.open)move(Math.min(50,ms-(frame.previous??ms))/1000);frame.previous=ms
 if(!dirty&&(reduced||dt<42))return
 last=ms
 if(dirty&&walking){look();dirty=false}
 else if(dirty){
  cam=cam.map((v,i)=>reduced||Math.abs(goal[i]-v)<.0004?goal[i]:v+(goal[i]-v)*(1-Math.exp(-dt*.009)))
  dirty=cam.some((v,i)=>v!==goal[i]);view()
 }
 reflect()
 waterTime.value=reduced?0:ms*.001
 renderer.render(scene,camera)
}
// The albedo maps are original material studies, not measured site data.
const tex={}, reflection=new THREE.WebGLRenderTarget(768,512,{type:THREE.HalfFloatType,depthBuffer:true})
const mirror=new THREE.PerspectiveCamera(),mirrorMatrix=new THREE.Matrix4()
let sky,fringe,reflectDirty=true
const waters=[], plants=[]
async function loadSurfaces(){
 const loader=new THREE.TextureLoader()
 await Promise.all(['sky','surface0','surface1','surface2','surface3','plant0','plant1','plant2','plant3'].map(async key=>{
  const t=await loader.loadAsync(window.mapTextures?.[key]||'textures/'+key+'.webp')
  t.colorSpace=THREE.SRGBColorSpace
  t.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||4)
  if(key.startsWith('surface'))t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping
  tex[key]=t
 }))
 window.mapTextures=null
 sky=tex.sky;sky.mapping=THREE.EquirectangularReflectionMapping
 scene.environment=sky;scene.environmentIntensity=.42
}
function finish(m){
 const name=m.name
 if(/^(Woodland|Coconut|Ferns)/.test(name)){m.visible=false;return}
 m.castShadow=m.receiveShadow=true
 const cottage=name.startsWith('Cottage'),stone=/^(Main|Terrace|Rocks|Approach|Upper)|surround/.test(name)
 const deck=/^(Roof|Bridge|Bamboo)/.test(name)
 const lawn=name.startsWith('Ground')
 const coping=name.endsWith('coping')
 if(!cottage&&!stone&&!deck&&!lawn){
  m.material=m.material.clone();m.material.flatShading=true;m.material.roughness=coping?.25:.66
  if(!m.geometry.attributes.normal)m.geometry.computeVertexNormals()
  return
 }
 const old=m.geometry,g=old.index?old.toNonIndexed():old
 if(old!==g)old.dispose()
 m.geometry=g;g.computeVertexNormals()
 const {position:p,normal:n,color:col}=g.attributes
 const uv=new Float32Array(p.count*2),idx=[[],[],[],[]]
 const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3()
 for(let i=0;i<p.count;i+=3){
  A.fromBufferAttribute(p,i);B.fromBufferAttribute(p,i+1);C.fromBufferAttribute(p,i+2)
  const y=(A.y+B.y+C.y)/3,ny=Math.abs(n.getY(i))
  const roof=cottage&&y>2.68&&B.sub(A).cross(C.sub(A)).lengthSq()>.55
  let type=roof?3:lawn&&ny>.75&&y>-.01?2:stone||lawn?1:0
  if(name.startsWith('Upper')&&y>1&&ny>.9&&A.z< -6.95)type=2
  if(name.startsWith('Roof'))type=y>2.76&&ny>.15?3:1
  if(name.startsWith('Bridge')&&y>2.8)type=3
  const scale=[1.92,3.05,2.95,3.35][type]
  const horizontal=ny>.58
  const sx=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
  for(let j=i;j<i+3;j++){
   const x=p.getX(j),z=p.getZ(j),h=p.getY(j)
   let a=horizontal?x:(sx?z:x),b=horizontal?-z:h
   if(roof){
    const norm=Math.hypot(n.getX(i),n.getZ(i))||1
    a=(x*n.getZ(i)-z*n.getX(i))/norm;b=h*1.97
   }else if(type===0&&!horizontal){let q=a;a=b;b=q}
   uv[2*j]=a/scale;uv[2*j+1]=b/scale
   const shade=type===0?.65+col.getX(j)*1.55:type===2?.88+.08*Math.cos(x*1.7+z):.95
   const ao=cottage&&h<2.6?.77:1
   col.setXYZ(j,shade*ao,shade*ao,shade*ao)
   idx[type].push(j)
  }
 }
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2))
 g.clearGroups();let offset=0
 const materials=[]
 idx.forEach((indices,k)=>{
  if(!indices.length)return
  g.addGroup(offset,indices.length,materials.length);offset+=indices.length
  const map=tex['surface'+k]
  materials.push(new THREE.MeshStandardMaterial({map,vertexColors:true,bumpMap:map,bumpScale:[.012,.025,.008,.025][k],roughness:[.54,.72,.98,.59][k],side:THREE.DoubleSide,flatShading:true}))
 })
 g.setIndex(idx.flat());m.material=materials
}
function landscape(){
 let seed=1492
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const batches=[[],[],[],[]],shade=[]
 function plant(k,x,y,z,w,h,angle,tilt=0){
  const rot=new THREE.Euler(tilt,angle,0,'YXZ')
  const pos=new THREE.Vector3(x,z-.04,-y)
  const base=new THREE.Vector3(0,h/2,0).applyEuler(rot)
  batches[k].push(new THREE.Matrix4().compose(pos.add(base),new THREE.Quaternion().setFromEuler(rot),new THREE.Vector3(w,h,1)))
 }
 function spray(k,x,y,z,w,h){
  let a=rand()*Math.PI
  for(let i=0;i<3;i++)plant(k,x,y,z,w,h,a+i*Math.PI/3,.10)
  shade.push([x,y,z,w*.55])
 }
 for(const [x,y,r] of layout.trunks){
  const palm=r<.4,h=palm?6.5+rand()*4:5.5+rand()*6,w=h*(palm?.77:1.06)
  const a=rand()*3
  // Several inclined planes share a root, with the palm trunk centred in its own cell.
  for(let i=0;i<3;i++){
   let b=a+Math.PI*i/3,d=palm?w*.085:0
   plant(palm?1:0,x+d*Math.cos(b),y+d*Math.sin(b),-.08,w,h,b,.06)
  }
  if(!palm)plant(0,x,y,h*.72,w*.89,w*.84,a,Math.PI/2)
  if(palm)plant(1,x,y,h*.74,w*.85,w*.8,a,-Math.PI/2)
  if(!palm&&rand()<.66)spray(2,x+.6,y+.4,0,3.7,3.4)
  shade.push([x,y,0,w*.48])
 }
 for(const [x,y] of [[-10,-9],[-7,-10],[-18,-8],[9,-7],[30,19],[34,9],[-17,7],[-20,7],[8,8],[-10,11],[-2,11],[15,9],[-32,6],[-31,19],[-46,23],[-28,27],[20,22],[25,31]]){
  for(let i=0;i<5;i++){
   const a=x+rand()*3-1.5,b=y+rand()-.5
   if(ground(a,b)!=null)spray(3,a,b,ground(a,b),1.3+rand(),.7+rand()*.66)
  }
 }
 for(let i=0;i<85;i++){
  const a=rand()*Math.PI*2,r=18+rand()*12,x=Math.cos(a)*r,y=Math.sin(a)*r*.66
  if(!inside(x,y,layout.boundary)||ground(x,y)!==0||Math.abs(x+13)<2||Math.abs(y-4.4)<2||x>14||y< -13)continue
  if((y<0&&y> -10)||(y>0&&y<12))continue
  spray(2,x,y,0,2.4+rand()*2,2.6+rand()*2)
 }
 batches.forEach((items,i)=>{
  const mat=new THREE.MeshLambertMaterial({map:tex['plant'+i],side:THREE.DoubleSide,alphaTest:.48,forceSinglePass:true,emissiveMap:tex['plant'+i],emissive:0x8c907f})
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),mat,items.length)
  mesh.name='Plant layer '+i;mesh.castShadow=mesh.receiveShadow=true
  items.forEach((matrix,j)=>{
   mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,new THREE.Color().setScalar(.68+rand()*.37))
  })
  scene.add(mesh);plants.push(mesh)
 })
 // Soft, local contact darkening anchors the timber and planting to the ground.
 for(const [x,y,z,s] of layout.shelters)shade.push([x,y,z+.096,3.2*s])
 const dark=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){float a=1.-smoothstep(.04,.5,length(v-.5));gl_FragColor=vec4(.045,.036,.019,.41*a);}`})
 const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(),dark,shade.length)
 shade.forEach(([x,y,z,w],i)=>shadows.setMatrixAt(i,new THREE.Matrix4().makeRotationX(-Math.PI/2).scale(new THREE.Vector3(2*w,2*w,1)).setPosition(x,z+.009,-y)))
 scene.add(shadows)
 fringe=new THREE.Mesh(new THREE.PlaneGeometry(310,310),new THREE.MeshLambertMaterial({map:tex.surface2,color:0x919b75}))
 fringe.rotation.x=-Math.PI/2;fringe.position.y=-.15;fringe.geometry.attributes.uv.array.forEach((a,i,u)=>u[i]=a*75)
 fringe.visible=false;scene.add(fringe)
}
// One reflected view per camera change covers the near-coplanar pools.
// Keep water out of that pass to avoid a sampler feedback loop.
const clipPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.149)
function reflect(){
 if(!reflectDirty||!renderer.setRenderTarget)return
 mirror.copy(camera)
 const f=camera.getWorldDirection(new THREE.Vector3())
 mirror.position.y=.26-camera.position.y;f.y*=-1
 mirror.up.set(0,-1,0);mirror.lookAt(mirror.position.clone().add(f));mirror.updateMatrixWorld()
 mirrorMatrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 const old=scene.background,clip=renderer.clippingPlanes
 waters.forEach(m=>m.visible=false);scene.background=sky
 renderer.clippingPlanes=[clipPlane];renderer.setRenderTarget(reflection)
 renderer.render(scene,mirror)
 renderer.setRenderTarget(null);renderer.clippingPlanes=clip;scene.background=old
 waters.forEach(m=>m.visible=true);reflectDirty=false
}
function paintWater(m){
 waters.push(m)
 m.material=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  uniforms:{t:waterTime,reflected:{value:reflection.texture},viewMirror:{value:mirrorMatrix},
   pond:{value:m.name.startsWith('Pond')?1:0},tint:{value:new THREE.Color(m.name.startsWith('Pond')?0x36584a:m.name.startsWith('Shaded')?0x13498c:m.name.startsWith('Spring')?0x099dbe:0x1b99ae)}},
  vertexShader:`uniform mat4 viewMirror;varying vec4 mirrorCoord;varying vec3 wp;
   void main(){wp=(modelMatrix*vec4(position,1.)).xyz;mirrorCoord=viewMirror*vec4(wp,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`uniform float t,pond;uniform vec3 tint;uniform sampler2D reflected;
   varying vec4 mirrorCoord;varying vec3 wp;
   float hash(vec2 q){return fract(sin(dot(mod(q,289.),vec2(27.31,93.73)))*43317.1);}
   float wave(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   void main(){
    vec2 p=wp.xz;
    vec3 v=normalize(cameraPosition-wp);
    vec2 wind=vec2(t*.47,-t*.35);
    float n1=wave(p*vec2(4.,8.)+wind);
    float n2=wave(p.yx*vec2(6.,3.5)-wind*1.35);
    vec2 ripples=vec2(n1,n2)-.5+.27*(vec2(wave(p*19.-wind),wave(p*22.+wind))-.5);
    vec3 normal=normalize(vec3(ripples.x*.24,1.,ripples.y*.28));
    vec2 uv=mirrorCoord.xy/mirrorCoord.w*.5+.5;
    vec3 image=texture2D(reflected,clamp(uv+ripples*.075,.002,.998)).rgb;
    float fresnel=.09+.88*pow(1.-clamp(dot(v,normal),0.,1.),3.6);
    vec2 floorUV=p+ripples*.12;
    float cell=abs(wave(floorUV*3.4+wind*.34)+wave(floorUV*4.6-wind*.37)-1.);
    float light=1.-smoothstep(.0,.085,cell);
    vec2 tile=abs(fract(floorUV*4.)-.5);
    float grout=smoothstep(.466,.496,max(tile.x,tile.y));
    float glint=pow(max(0.,dot(reflect(-v,normal),normalize(vec3(-.58,.99,.44)))),250.);
    vec3 pool=tint*(.84+.25*wave(p*.78)+.22*n1)+vec3(.04,.15,.14)*(light+.24*grout)*(1.-pond);
    gl_FragColor=vec4(mix(pool,image,fresnel)+glint*2.8,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
}
async function init(){
 renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.toneMapping=THREE.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 scene.add(new THREE.HemisphereLight(0xe5f0ff,0xa39174,1.14))
 const sun=new THREE.DirectionalLight(0xffefd6,3.55)
 sun.position.set(-58,99,44);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-80,right:80,top:76,bottom:-76,near:.5,far:210})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(innerWidth>980?3072:2048);sun.shadow.normalBias=.038;sun.shadow.bias=-.00018
 scene.add(sun)
 resize()
 const loader=new GLTFLoader()
 let gltf
 if(window.mapBytes){
  const bytes=Uint8Array.from(atob(window.mapBytes),x=>x.charCodeAt(0))
  window.mapBytes=null
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  gltf=await loader.parseAsync(await new Response(stream).arrayBuffer(),'')
 }else gltf=await loader.loadAsync('./magapo.glb')
 await loadSurfaces()
 scene.add(gltf.scene)
 gltf.scene.traverse(m=>{
  if(!m.isMesh)return
  if(!/^(Woodland|Coconut|Ferns)/.test(m.name))meshes.push(m)
  if(m.name.endsWith('water'))paintWater(m)
  else finish(m)
  if(m.name.startsWith('Cottage')){
   let n=Number(m.name.match(/\d+/)[0])-1
   const center=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3())
   cabins[n]=[center.x,-center.z,center.y];m.userData.cottage=n
  }
 })
 if(cabins.filter(Boolean).length!==6)throw Error('Cottage geometry missing')
 cabins.forEach((p,i)=>choice.add(new Option('Cottage '+String(i+1).padStart(2,'0'),i)))
 landscape();ready=true;view();reflect();renderer.render(scene,camera)
 renderer.setAnimationLoop(frame)
 $('#loading').classList.add('done')
}
// Walking uses the same local XY coordinates as the Blender generator.
const keys=new Set(), padKeys=new Map()
let walking=false,person,full=false
function inside(x,y,points){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[d,e]=points[j]
  if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)hit=!hit
 }
 return hit
}
function ground(x,y){
 if(!inside(x,y,layout.boundary))return null
 const t=((x+57.8)*22.05+(y-9.05)*6.5)/(22.05**2+6.5**2)
 const across=Math.abs((x+57.8)*6.5-(y-9.05)*22.05)/Math.hypot(22.05,6.5)
 if(t>=0&&t<=1&&across<.59)return .23+.24*Math.sin(Math.PI*t)
 if(t>0&&t<1&&across<.9)return null
 if(inside(x,y,layout.stream)||inside(x,y,layout.pond))return null
 if(layout.pools.some(p=>inside(x,y,p)))return null
 if(layout.trunks.some(([a,b,r])=>Math.hypot(a-x,b-y)<r+.12))return null
 if(layout.shelters.some(([a,b,z,s])=>Math.hypot(a-x,b-y)<2.05*s))return null
 if(layout.blocks.some(([a,b,w,d])=>Math.abs(a-x)<w/2&&Math.abs(b-y)<d/2))return null
 for(const [a,b,c,d] of layout.rails){
  const u=c-a,v=d-b,k=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
  if(Math.hypot(x-a-k*u,y-b-k*v)<.1)return null
 }
 if(x>-18&&x<-9&&y>=6.9&&y<=14)return 1.02
 if(x>-13.2&&x<-10.8&&y>=4.805&&y<6.9)return .17*Math.min(6,1+Math.floor((y-4.805)/.35))
 if(x>=-13&&x<12&&y>=-6.3&&y<5)return .09
 return 0
}
function canStand(x,y,z){
 const h=ground(x,y)
 if(h===null||Math.abs(h-z)>.28)return false
 return [[.26,0],[-.26,0],[0,.26],[0,-.26]].every(([a,b])=>{
  let level=ground(x+a,y+b)
  return level!==null&&Math.abs(level-h)<.3
 })
}
function look(){
 reflectDirty=true
 const {x,y,eye,yaw,pitch}=person
 camera.position.set(x,eye,-y)
 camera.rotation.order='YXZ';camera.rotation.set(pitch,-yaw,0)
 camera.updateMatrixWorld()
}
function move(dt){
 if(modal.open)return
 const down=k=>Number(keys.has(k)||[...padKeys.values()].includes(k))
 const turn=down('ArrowRight')-down('ArrowLeft')
 const f=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown'),s=down('KeyD')-down('KeyA')
 const p=person
 p.yaw+=turn*dt*1.8
 const speed=dt*3.15/Math.max(1,Math.hypot(f,s)),sn=Math.sin(p.yaw),cs=Math.cos(p.yaw)
 const dx=(sn*f+cs*s)*speed,dy=(cs*f-sn*s)*speed
 const n=Math.max(1,Math.ceil(speed/.055))
 for(let j=0;j<n;j++){
  const x=p.x+dx/n,y=p.y+dy/n,h=ground(p.x,p.y)
  if(canStand(x,y,h)){p.x=x;p.y=y}
  else if(canStand(x,p.y,h))p.x=x
  else if(canStand(p.x,y,h))p.y=y
 }
 const level=ground(p.x,p.y)+1.62
 p.eye+=(level-p.eye)*Math.min(1,dt*15)
 if(f||s||turn||Math.abs(level-p.eye)>.001)schedule()
}
function clearInput(){keys.clear();padKeys.clear();touches.clear();tap=null}
function mode(on){
 clearInput();walking=on
 document.body.classList.toggle('walking',on)
 $('#nav').hidden=on;$('#guide').hidden=$('#pad').hidden=!on
 $('#target').hidden=true
 $('#hint').textContent=on?'WASD or direction buttons to walk · Drag to look · Tap a cottage to book':'Drag to rotate · Tap a cottage to book'
 camera.fov=on?73:32;camera.updateProjectionMatrix()
 fringe.visible=on;scene.background=on?sky:null
 scene.fog=on?new THREE.FogExp2(0xc5d3cd,.009):null
 if(on){
  person={x:-11.8,y:-5.52,eye:1.71,yaw:1.51,pitch:-.065}
  look()
 }else{
  full=false;cam=home.slice();goal=home.slice();$('#explore').textContent='Full map'
 }
 schedule()
}
$('#walk').onclick=$('#restart').onclick=()=>mode(true)
$('#exit').onclick=$('#home').onclick=()=>mode(false)
$('#explore').onclick=()=>{
 full=!full;goal=full?[-.681,1.28,1,-10,12,0]:home.slice()
 $('#explore').textContent=full?'Pool view':'Full map'
 $('#target').hidden=true;schedule()
}
for(let b of document.querySelectorAll('#pad button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);padKeys.set(e.pointerId,b.dataset.key)}
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>padKeys.delete(e.pointerId)
}
window.addEventListener('blur',clearInput)
document.addEventListener('visibilitychange',clearInput)
window.onkeyup=e=>keys.delete(e.code)
window.onkeydown=e=>{
 if(modal.open)return
 if(e.key==='Escape'){mode(false);return}
 if(walking&&['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();keys.add(e.code);return
 }
 if(!walking&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){goal[0]+=e.key==='ArrowRight'?.23:-.23;schedule()}
}
function zoom(f){if(walking)return;goal[2]=Math.min(14,Math.max(.75,goal[2]*f));schedule()}
$('#plus').onclick=()=>zoom(1.25);$('#minus').onclick=()=>zoom(.8)
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.1))}
let touches=new Map()
const distance=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
let tap
cv.onpointerdown=e=>{tap=touches.size?null:[e.x,e.y];cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
cv.onpointermove=e=>{
 if(tap&&Math.hypot(e.x-tap[0],e.y-tap[1])>5)tap=null;let p=touches.get(e.pointerId);if(!p)return
 let d=touches.size===2?distance():0;touches.set(e.pointerId,e)
 if(walking){
  person.yaw-=(e.x-p.x)*.005
  person.pitch=Math.max(-1.32,Math.min(1.32,person.pitch+(e.y-p.y)*.005))
  schedule();return
 }
 if(d)return zoom(Math.max(1,distance())/d)
 goal[0]-=(e.x-p.x)*.007;goal[1]=Math.min(1.25,Math.max(.12,goal[1]+(e.y-p.y)*.005));schedule()
}
cv.onlostpointercapture=cv.onpointercancel=e=>{tap=null;touches.delete(e.pointerId)}
cv.onpointerup=e=>{
 touches.delete(e.pointerId)
 if(!tap||!ready)return
 tap=null
 picking.setFromCamera(new THREE.Vector2(e.x/W*2-1,1-e.y/H*2),camera)
 const hits=picking.intersectObjects(meshes,false)
 // The canopy overhangs the roofs. Only ignore foliage from overhead.
 const hit=walking?hits[0]:hits.find(h=>! /^(Coconut|Ferns|Woodland)/.test(h.object.name))
 const n=hit?.object.userData.cottage
 if(n!==undefined)book(n)
}
const modal=$('dialog'),choice=$('#choice'),form=$('form')
function label(){return choice.selectedOptions[0].text}
function edit(){form.hidden=false;$('#review').hidden=true;$('#status').textContent='';$('#save').disabled=false}
function restore(){
 $('#date').value='';$('#guests').value='2'
 const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
 $('#title').textContent='Book '+label()
 $('#date').min=today
 try{
 const previous=JSON.parse(localStorage.getItem('magapo-preview:'+label()))
 if(previous?.date>=today){$('#date').value=previous.date;$('#guests').value=previous.guests}
 }catch{}
 if($('#date').value<today)$('#date').value=''
}
function book(n){
 clearInput();edit();selected=n;choice.value=String(n)
 restore();modal.showModal()
}
choice.onchange=()=>{selected=Number(choice.value);$('#title').textContent='Book '+label()}
$('#reserve').onclick=()=>book(Math.max(0,selected))
$('#close').onclick=()=>modal.close()
form.onsubmit=e=>{
 e.preventDefault()
 $('#summary').textContent=label()+' · '+$('#date').value+' · '+$('#guests').value+' guest(s)'
 form.hidden=true;$('#review').hidden=false;$('#save').focus()
}
$('#save').onclick=()=>{
 try{
 const request={cottage:label(),date:$('#date').value,guests:Number($('#guests').value)}
 localStorage.setItem('magapo-preview:'+request.cottage,JSON.stringify(request))
 $('#status').textContent='Draft saved on this device. No reservation has been sent.'
 $('#save').disabled=true
 }catch{$('#status').textContent='Local storage unavailable. No request was sent.'}
}
$('#edit').onclick=edit
$('#show').onclick=()=>{
 const n=Number(choice.value),[x,y,z]=cabins[n]
 modal.close();mode(false)
 goal=[-.12,.57,8,x,y,z];$('#target').hidden=false;$('#target').textContent=label()
}
window.addEventListener('resize',()=>{if(renderer)resize()})
init().catch(e=>{
 console.error(e)
 $('#loading').innerHTML='<h2>Map unavailable</h2><p>Open the offline preview in a WebGL 2 browser, or serve the project over HTTP.</p><button onclick="location.reload()">Try again</button>'
})
