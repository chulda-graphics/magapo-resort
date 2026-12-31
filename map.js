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
const cabins=[],meshes=[],home=[-.681,1.20,2.64,0,1,0]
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
  const stem=W<720?(i%2?55:13):21
  el.hidden=false
  const w=el.offsetWidth/2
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
 waterTime.value=reduced?0:ms*.001
 renderer.render(scene,camera)
}
function paintWater(object){
 object.material=new THREE.ShaderMaterial({
 uniforms:{t:waterTime,tint:{value:new THREE.Color(object.name.startsWith('Pond')?0x397f70:object.name.startsWith('Spring')?0x0aa2c9:0x4ccdd5)}},
 side:THREE.DoubleSide,
 vertexShader:`varying vec2 p; void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float t;uniform vec3 tint;varying vec2 p;
 void main(){
 vec2 q=p*vec2(4.,9.);
 float f=sin(q.x+1.8*sin(q.y*.45+t)+t*.65)+cos(q.y+1.7*sin(q.x*.74-t*.41)+t*.76);
 float shine=pow(max(0.,.5*f),10.);
 float wave=sin(p.x*.7+t*.2)*cos(p.y*.9+t*.28);
 gl_FragColor=vec4(tint*(1.+.07*f+.15*wave)+vec3(.18,.34,.36)*shine,1.);
 #include <colorspace_fragment>
 }`})
}
async function init(){
 renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 scene.add(new THREE.HemisphereLight(0xfff9eb,0xa1b39d,1.75))
 const sun=new THREE.DirectionalLight(0xffefd6,2.35)
 sun.position.set(-58,99,44);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-80,right:80,top:76,bottom:-76,near:.5,far:210})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(2048);sun.shadow.normalBias=.038;sun.shadow.bias=-.00018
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
 scene.add(gltf.scene)
 gltf.scene.traverse(m=>{
  if(!m.isMesh)return
  meshes.push(m)
  if(m.name.endsWith('water'))paintWater(m)
  else{
   m.material.flatShading=true;m.material.side=THREE.DoubleSide
   m.castShadow=m.receiveShadow=true
   if(!m.geometry.attributes.normal)m.geometry.computeVertexNormals()
  }
  if(m.name.startsWith('Cottage')){
   let n=Number(m.name.match(/\d+/)[0])-1
   const center=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3())
   cabins[n]=[center.x,-center.z,center.y];m.userData.cottage=n
  }
 })
 if(cabins.filter(Boolean).length!==6)throw Error('Cottage geometry missing')
 cabins.forEach((p,i)=>choice.add(new Option('Cottage '+String(i+1).padStart(2,'0'),i)))
 ready=true;view();renderer.render(scene,camera)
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
 if(inside(x,y,layout.pond))return null
 if(layout.pools.some(p=>inside(x,y,p)))return null
 if(layout.trunks.some(([a,b,r])=>Math.hypot(a-x,b-y)<r+.12))return null
 if(layout.shelters.some(([a,b,z,s])=>Math.hypot(a-x,b-y)<2.05*s))return null
 if(layout.blocks.some(([a,b,w,d])=>Math.abs(a-x)<w/2&&Math.abs(b-y)<d/2))return null
 if(x>27&&x<31&&y>3.8&&y<10.4)return null
 if(x>-18&&x<-9&&y>=6.9&&y<=14)return 1.02
 if(x>-13.2&&x<-10.8&&y>=4.805&&y<6.9)return .17*Math.min(6,1+Math.floor((y-4.805)/.35))
 if(x>=15.77&&x<=26.33&&Math.abs(y-3.44)<.73)return Math.abs(y-3.44)>.52?null:.185
 if(x>=-13&&x<12&&y>=-5&&y<5)return .09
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
 scene.background=on?new THREE.Color(0xbfe5f2):null
 scene.fog=on?new THREE.FogExp2(0xc7e6dd,.015):null
 if(on){
  person={x:-11.8,y:-4.48,eye:1.71,yaw:1.48,pitch:-.09}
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
