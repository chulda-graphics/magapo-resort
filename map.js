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
let renderer,ready=false,selected=-1,stop=-1,W,H,last=0,dirty=true
const cabins=[],meshes=[],home=[.19,.82,1,0,0,0]
let cam=home.slice(),goal=home.slice()
const stops=[
 ['Bamboo bridge','bridge',-13,-10,.65,-.18,.27,13,'V_gsiMoHVIk',189],
 ['Spring pool','pool',0,0,.45,.27,.34,23,'0R0kSa0lofk',134],
 ['Poolside shelters','hut',-1.4,5.52,2,-.16,.25,15,'0R0kSa0lofk',357],
 ['Garden shelters','hut',14,7,2,-.45,.34,16,'0R0kSa0lofk',312],
 ['Kids’ pool','pool',16,-8,.65,-.72,.60,13,'0R0kSa0lofk',268],
 ['Garden steps','walk',-12,5.8,1,0,.26,10,'0R0kSa0lofk',402],
 ['Raised walkway','bridge',16,-4.5,.84,-1.0,.25,10,'V_gsiMoHVIk',253]]
const pins=stops.map(([title,k],i)=>{
 let b=document.createElement('button');b.className='pin';b.innerHTML=icon(k)+title;b.hidden=true
 b.onclick=()=>go(i);$('#pins').append(b);return b
})
function schedule(){dirty=true}
function resize(){
 W=innerWidth;H=innerHeight;camera.aspect=W/H;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(W,H,false);schedule()
}
function view(){
 let [a,b,zoom,x,y,h]=cam
 let span=Math.max(69/camera.aspect,55),r=span/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*zoom)
 camera.position.set(x+r*Math.sin(a)*Math.cos(b),h+r*Math.sin(b),-y+r*Math.cos(a)*Math.cos(b))
 camera.lookAt(x,h,-y);camera.updateMatrixWorld()
 const used=[]
 pins.forEach((el,i)=>{
  if(stop>=0){el.hidden=true;return}
  let [, ,x,y,z]=stops[i]
  const v=new THREE.Vector3(x,z,-y).project(camera)
  let px=(1+v.x)*W/2,py=(1-v.y)*H/2
  const stem=W<720?[12,52,96,50,12,40,16][i]:[21,25,30,27,22,20,18][i]
  el.hidden=false
  const w=el.offsetWidth/2
  const yy=py-stem
  if(v.z>1||px<w+6||px>W-w-6||yy<(H<500?80:118)||yy>H-106||used.some(([a,b,r])=>Math.abs(a-px)<r+w+4&&Math.abs(b-yy)<42)){el.hidden=true;return}
  used.push([px,yy,w]);el.style.setProperty('--stem',stem+'px');el.style.left=px+'px';el.style.top=yy+'px'
 })
}
function frame(ms){
 if(!ready||document.hidden)return
 const dt=Math.min(70,ms-last)
 if(!dirty&&(reduced||dt<42))return
 last=ms
 if(dirty){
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
 sun.position.set(-28,45,21);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-38,right:38,top:34,bottom:-34,near:.5,far:110})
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
 cabins.forEach((p,i)=>choice.add(new Option((i<4?'Poolside ':'Garden ')+(i<4?i+1:i-3),i)))
 ready=true;view();renderer.render(scene,camera)
 renderer.setAnimationLoop(frame)
 $('#loading').classList.add('done')
}
function go(i,target){
 if(!ready)return
 selected=target?cabins.indexOf(target):-1
 $('#target').hidden=!target;if(target)$('#target').textContent=choice.selectedOptions[0].text
 stop=i;$('#nav').hidden=i>=0;$('#guide').hidden=i<0;$('#hint').hidden=i>=0
 if(i<0)goal=home.slice()
 else{
  let [title,k,x,y,z,a,b,span,id,time]=stops[i]
  if(target){[x,y,z]=target;span=8.8;a=-.12;b=.31}
  const scale=Math.max(69/camera.aspect,55)/Math.max(span/Math.max(.82,camera.aspect),span*.63)
  goal=[a,b,scale,x,y,z]
  $('#step').innerHTML='<span class="caps">'+(i+1)+' / '+stops.length+'</span>'+title+'<a class="film" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+id+'&t='+time+'s">'+(i===4?'Slide construction':'Visitor footage')+' ↗</a>'
  $('#prev').disabled=i===0;$('#next').textContent=i===stops.length-1?'Finish':'→'
  $('#next').setAttribute('aria-label',i===stops.length-1?'Finish tour':'Next stop')
 }
 goal[0]+=Math.round((cam[0]-goal[0])/(2*Math.PI))*2*Math.PI
 schedule()
}
$('#next').onclick=()=>go(stop===stops.length-1?-1:stop+1)
$('#prev').onclick=()=>go(stop-1)
$('#exit').onclick=$('#home').onclick=$('#explore').onclick=()=>go(-1)
$('#walk').onclick=()=>go(0)
function zoom(f){goal[2]=Math.min(14,Math.max(.75,goal[2]*f));schedule()}
$('#plus').onclick=()=>zoom(1.25);$('#minus').onclick=()=>zoom(.8)
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.1))}
let touches=new Map()
const distance=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
let tap
cv.onpointerdown=e=>{tap=touches.size?null:[e.x,e.y];cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
cv.onpointermove=e=>{
 if(tap&&Math.hypot(e.x-tap[0],e.y-tap[1])>5)tap=null;let p=touches.get(e.pointerId);if(!p)return
 let d=touches.size===2?distance():0;touches.set(e.pointerId,e)
 if(d)return zoom(Math.max(1,distance())/d)
 goal[0]-=(e.x-p.x)*.007;goal[1]=Math.min(1.25,Math.max(.12,goal[1]+(e.y-p.y)*.005));schedule()
}
cv.onlostpointercapture=cv.onpointercancel=e=>{tap=null;touches.delete(e.pointerId)}
cv.onpointerup=e=>{
 touches.delete(e.pointerId)
 if(!tap||!ready)return
 tap=null
 picking.setFromCamera(new THREE.Vector2(e.x/W*2-1,1-e.y/H*2),camera)
 const hit=picking.intersectObjects(meshes,false)[0]
 const n=hit?.object.userData.cottage
 if(n!==undefined){choice.value=n;go(n<4?2:3,cabins[n])}
 else if(hit){
 const name=hit.object.name
 let i=['Bamboo','Spring','Poolside','Garden_shelters','Play','Upper','Falls'].findIndex(k=>name.startsWith(k))
 if(name.startsWith('Kids'))i=4
 if(i>=0)go(i)
 }
}
const modal=$('dialog'),choice=$('#choice'),form=$('form')

function edit(){form.hidden=false;$('#review').hidden=true}
$('#reserve').onclick=()=>{
 edit();if(selected>=0)choice.value=selected;else if(stop===2||stop===3)choice.value=stop===2?2:4
 $('#date').min=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
 modal.showModal()
}
$('#close').onclick=()=>modal.close()
form.onsubmit=e=>{
 e.preventDefault()
 $('#summary').textContent=choice.selectedOptions[0].text+' · '+$('#date').value+' · '+$('#guests').value+' guest(s). No booking has been made.'
 form.hidden=true;$('#review').hidden=false;$('#show').focus()
}
$('#edit').onclick=edit
$('#show').onclick=()=>{let n=+choice.value;modal.close();go(n<4?2:3,cabins[n])}
window.onkeydown=e=>{
 if(modal.open)return
 if(e.key==='Escape')go(-1)
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){goal[0]+=e.key==='ArrowRight'?.23:-.23;schedule()}
}

window.addEventListener('resize',()=>{if(renderer)resize()})
init().catch(e=>{
 console.error(e)
 $('#loading').innerHTML='<h2>Map unavailable</h2><p>Open the offline preview in a WebGL 2 browser, or serve the project over HTTP.</p><button onclick="location.reload()">Try again</button>'
})
