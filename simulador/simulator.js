(() => {
'use strict';
function createSoftwareRenderer(){
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{alpha:false});if(!ctx)return null;
 const cache=new WeakMap(),textures=new WeakMap(),light=new THREE.Vector3(-.45,.82,.43).normalize(),eye=new THREE.Vector3(),n=new THREE.Vector3(),e=new THREE.Vector3(),colour=new THREE.Color();let lastScene,lastKey='',lastFrame=-1,staticPixels=null,staticDepth=null;
 function prepare(sc,animated=false){const meshes=[];sc.traverse(o=>{if(!o.isMesh||!o.material?.color||!o.visible)return;let parent=o,dynamic=false;while(parent){if(!parent.visible)return;if(parent.userData.dynamic)dynamic=true;parent=parent.parent;}if(dynamic!==animated)return;
 const g=o.geometry,at=g.attributes.position;if(!at)return;const pos=Array.from({length:at.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld));
 const material=o.material;const rgb=material.color.getHex(THREE.SRGBColorSpace),base=[(rgb>>16)&255,(rgb>>8)&255,rgb&255];
 let texture=null;const image=material.map?.image;
 if(image){texture=textures.get(image);if(!texture){const c=image.getContext?.('2d');if(c){const d=c.getImageData(0,0,image.width,image.height);texture={data:d.data,w:image.width,h:image.height};textures.set(image,texture);}}}
 const index=g.index,ids=i=>index?index.getX(i):i,uvs=g.attributes.uv,faces=[];
 const normalMat=new THREE.Matrix3().getNormalMatrix(o.matrixWorld),normals=g.attributes.normal;
 const shades=Array.from({length:at.count},(_,i)=>{if(material.isMeshBasicMaterial)return 1;const q=normals?new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMat).normalize():light;return .79+.31*Math.max(0,q.dot(light));});
 for(let i=0;i<(index?.count??at.count);i+=3){const a=ids(i),b=ids(i+1),c=ids(i+2);n.subVectors(pos[b],pos[a]).cross(e.subVectors(pos[c],pos[a])).normalize();if(n.lengthSq()>.5)faces.push({a,b,c,normal:n.clone()});}
 meshes.push({pos,faces,base,shades,texture,uvs,transparent:material.transparent,opacity:material.opacity??1,depthWrite:material.depthWrite!==false});
 });return meshes;}
 return {software:true,domElement:cv,shadowMap:{},capabilities:{getMaxAnisotropy:()=>1},setPixelRatio(){},setSize(w,h){const k=Math.min(1,1100/w,850/h);cv.width=Math.round(w*k);cv.height=Math.round(h*k);lastKey=''},setAnimationLoop(f){function loop(t){f(t);requestAnimationFrame(loop)}requestAnimationFrame(loop);},render(sc,cam,tick=0){
 const W=cv.width,H=cv.height,key=[...cam.position.toArray(),cam.zoom,W,H].join(',');const rebuild=sc!==lastScene||key!==lastKey||!staticPixels;if(!rebuild&&tick===lastFrame)return;lastScene=sc;lastKey=key;lastFrame=tick;cam.updateMatrixWorld(true);sc.updateMatrixWorld(true);cam.getWorldDirection(eye).negate();let meshes=cache.get(sc);if(!meshes){meshes=prepare(sc,false);cache.set(sc,meshes);}
 const bitmap=ctx.createImageData(W,H),pixels=bitmap.data,rgba=new Uint32Array(pixels.buffer),depth=new Float32Array(W*H);
 if(rebuild){depth.fill(1e9);const bg=sc.background.getHex(THREE.SRGBColorSpace);rgba.fill((255<<24)|((bg&255)<<16)|(bg&65280)|((bg>>16)&255));}else{rgba.set(staticPixels);depth.set(staticDepth);}
 const drawMesh=m=>{const {pos,faces,base,shades,texture,uvs,transparent,opacity,depthWrite}=m;
 const pts=pos.map(v=>{const q=v.clone().project(cam);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z}});
 for(const f of faces){if(f.normal.dot(eye)<=0)continue;const a=pts[f.a],b=pts[f.b],c=pts[f.c];
 const minx=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)-.5)),maxx=Math.min(W-1,Math.floor(Math.max(a.x,b.x,c.x)-.5)),miny=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5)),maxy=Math.min(H-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));if(minx>maxx||miny>maxy)continue;
 const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-6)continue;
 const da=(b.y-c.y)/den,db=(c.y-a.y)/den,ya=(c.x-b.x)/den,yb=(a.x-c.x)/den;
 const [sa,sb,sc]=[shades[f.a],shades[f.b],shades[f.c]];let au,av,bu,bv,cu,cvv;
 if(texture&&uvs){au=uvs.getX(f.a);av=uvs.getY(f.a);bu=uvs.getX(f.b);bv=uvs.getY(f.b);cu=uvs.getX(f.c);cvv=uvs.getY(f.c);}
 for(let y=miny;y<=maxy;y++){let wa=da*(minx+.5-c.x)+ya*(y+.5-c.y),wb=db*(minx+.5-c.x)+yb*(y+.5-c.y);for(let x=minx;x<=maxx;x++,wa+=da,wb+=db){
 const wc=1-wa-wb;if(wa<-.0001||wb<-.0001||wc<-.0001)continue;const z=wa*a.z+wb*b.z+wc*c.z,idx=y*W+x;if(z>depth[idx]+.000001)continue;
 let r=base[0],g=base[1],b0=base[2],alpha=255*opacity;
 if(texture&&uvs){const u=wa*au+wb*bu+wc*cu,v=wa*av+wb*bv+wc*cvv,tx=Math.max(0,Math.min(texture.w-1,Math.floor(u*(texture.w-1)))),ty=Math.max(0,Math.min(texture.h-1,Math.floor((1-v)*(texture.h-1)))),k=(ty*texture.w+tx)*4;r=texture.data[k]*r/255;g=texture.data[k+1]*g/255;b0=texture.data[k+2]*b0/255;alpha=texture.data[k+3]*opacity;if(alpha===0)continue;}
 const shade=wa*sa+wb*sb+wc*sc;r=Math.min(255,r*shade);g=Math.min(255,g*shade);b0=Math.min(255,b0*shade);
 if(alpha<255){const i=idx*4,aa=alpha/255;r=r*aa+pixels[i]*(1-aa);g=g*aa+pixels[i+1]*(1-aa);b0=b0*aa+pixels[i+2]*(1-aa);}
 rgba[idx]=(255<<24)|((b0|0)<<16)|((g|0)<<8)|(r|0);if(depthWrite&&alpha>=200)depth[idx]=z;
 }}}
 };
 if(rebuild){for(const m of meshes)if(!m.transparent)drawMesh(m);for(const m of meshes)if(m.transparent)drawMesh(m);staticPixels=rgba.slice();staticDepth=depth.slice();}
 const moving=prepare(sc,true);for(const m of moving)if(!m.transparent)drawMesh(m);for(const m of moving)if(m.transparent)drawMesh(m);ctx.putImageData(bitmap,0,0);
 }};
}
const T=globalThis.THREE,$=s=>document.querySelector(s);
const status=$('#erro'), stage=$('#cena'), radar=$('#radar'),radarOpen=$('#radar-open'),radarFeedback=$('#radar-feedback'),monitorRanking=$('#monitor-ranking'),monitorFeedback=$('#monitor-feedback'),monitorActions=$('#monitor-actions'),openRanking=$('#open-ranking'),radarRanking=$('#radar-ranking'),radarTime=$('#radar-time');
if(!T){status.textContent='Não foi possível carregar o motor 3D.';return;}
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{renderer=createSoftwareRenderer();}if(!renderer){status.textContent='O navegador não conseguiu iniciar o cenário 3D.';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=!renderer.software;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
stage.append(renderer.domElement);
const canvas=renderer.domElement;const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100);
const palette={cream:0xf2e4cd,ivory:0xf6f1e7,wall:0xcbd9d2,teal:0x40847d,deep:0x31534f,black:0x273c40,wood:0xb98250,lightwood:0xd3a66f,cushion:0xe0c39a,orange:0xc77b59,blue:0x6aafd2,green:0x70aa8c,leaf:0x6b9775,darkleaf:0x477665,pot:0xc98968,base:0x526a64,glass:0xa6c4c2};
const mats=new Map();
function mat(c,rough=.75,metal=0,emissive=0){const key=[c,rough,metal,emissive].join('/');if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,emissive,emissiveIntensity:emissive?.45:0}));return mats.get(key);}
const P=Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,mat(v)]));
const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,renderer.software?12:20,renderer.software?8:12);
const geoCache=new Map();
function mesh(p,g,m,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
function box(p,x,y,z,w,h,d,m,shadow=true){const o=mesh(p,boxGeo,m,x,y,z,shadow);o.scale.set(w,h,d);return o;}
function rounded(p,x,y,z,w,h,d,m,r=.08){const key=[w,h,d,r].join(',');let g=geoCache.get(key);if(!g){r=Math.min(r,w*.21,h*.21,d*.21);const a=w/2-r,b=h/2-r;const sh=new T.Shape();sh.moveTo(-a,-b);sh.lineTo(a,-b);sh.lineTo(a,b);sh.lineTo(-a,b);sh.closePath();g=new T.ExtrudeGeometry(sh,{depth:d-2*r,bevelEnabled:true,bevelSegments:renderer.software?1:3,steps:1,bevelSize:r,bevelThickness:r,curveSegments:3});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();geoCache.set(key,g);}return mesh(p,g,m,x,y,z);}
function ball(p,x,y,z,sx,sy,sz,m){const o=mesh(p,sphereGeo,m,x,y,z);o.scale.set(sx,sy,sz);return o}
function cyl(p,x,y,z,rt,rb,h,m,n=20){const key='c'+[rt,rb,h,n].join(',');let g=geoCache.get(key);if(!g){g=new T.CylinderGeometry(rt,rb,h,n);geoCache.set(key,g)}return mesh(p,g,m,x,y,z);}
function rod(p,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a));const o=cyl(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,v.length(),m,12);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
function group(p,x=0,y=0,z=0,yaw=0){const o=new T.Group();o.position.set(x,y,z);o.rotation.y=yaw;p.add(o);return o;}
function tex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
let seed=43;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const woodtex=tex(1024,512,(c,w,h)=>{c.fillStyle='#c39b72';c.fillRect(0,0,w,h);for(let i=0;i<8;i++){const y=i*64;c.fillStyle=['#cba37b','#d1ae87','#bc946b','#c19a75'][i%4];c.fillRect(0,y,w,63);c.fillStyle='#886d5060';c.fillRect(0,y+63,w,1);let off=i%2*220;for(let x=off;x<w;x+=450)c.fillRect(x,y,1,63);for(let k=0;k<55;k++){c.strokeStyle='rgba(94,65,42,'+(rnd()*.06)+')';c.beginPath();let yy=y+rnd()*62;c.moveTo(0,yy);c.bezierCurveTo(w*.3,yy+2,w*.7,yy-3,w,yy);c.stroke()}}});
const woodFloor=new T.MeshStandardMaterial({map:woodtex,roughness:.91});
const rugtex=tex(256,256,(c,w,h)=>{c.fillStyle='#6c8e87';c.fillRect(0,0,w,h);for(let i=0;i<8500;i++){c.fillStyle=rnd()>.5?'#e7e4cc18':'#25423d20';c.fillRect(rnd()*w,rnd()*h,2,1)}c.strokeStyle='#c9d0bd';c.lineWidth=3;c.strokeRect(12,12,232,232);c.strokeStyle='#aabcb1';c.lineWidth=1;c.strokeRect(18,18,220,220);});
const rugMat=new T.MeshStandardMaterial({map:rugtex,roughness:1});
function floorTexture(p,x,y,z,w,d,m){const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z,false);o.rotation.x=-Math.PI/2;return o;}
const shadowTex=tex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(29,48,42,.25)');g.addColorStop(.55,'rgba(29,48,42,.12)');g.addColorStop(1,'rgba(29,48,42,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
function contact(p,x,z,w,d,y=.041){floorTexture(p,x,y,z,w,d,shadowMat);}
function label(p,text,x,y,z,w,h,ink='#2c5650',bg=null,yaw=0){const map=tex(768,Math.max(90,Math.round(768*h/w)),(c,W,H)=>{c.clearRect(0,0,W,H);if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H)}c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.round(H*.65)+'px sans-serif';c.fillText(text,W/2,H/2,W*.92)});const o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z,false);o.rotation.y=yaw;return o;}
function plant(p,x,z,s=1,y=0){const g=group(p,x,y,z);g.scale.setScalar(s);cyl(g,0,.2,0,.28,.22,.4,P.pot);cyl(g,0,.4,0,.29,.29,.07,P.pot);cyl(g,0,.443,0,.24,.24,.025,mat(0x534a3d));for(let i=0;i<7;i++){const a=i*2.399,dx=Math.cos(a)*(.18+.13*(i%3)),dz=Math.sin(a)*(.18+.13*(i%3)),h=.74+(i%3)*.17;rod(g,[0,.43,0],[dx,h,dz],.025,P.darkleaf);const l=ball(g,dx,h+.13,dz,.17,.32,.075,i%2?P.leaf:P.darkleaf);l.rotation.z=-dx*.85;l.rotation.x=dz*.85;}return g;}
function rug(p,x,z,w,d){rounded(p,x,.014,z,w,.035,d,mat(0x70938b),.045);floorTexture(p,x,.034,z,w-.07,d-.07,rugMat);}
function chair(p,x,z,yaw=0,accent=P.teal){const g=group(p,x,0,z,yaw);contact(g,0,0,1.53,1.53);const m=P.black;cyl(g,0,.36,0,.065,.09,.48,m);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;rod(g,[0,.18,0],[.45*Math.cos(a),.13,.45*Math.sin(a)],.045,m);ball(g,.45*Math.cos(a),.09,.45*Math.sin(a),.09,.09,.09,m);}rounded(g,0,.61,0,.77,.18,.75,accent,.09);rounded(g,0,1.03,-.33,.76,.78,.17,accent,.08);rounded(g,0,.93,-.41,.67,.55,.07,m,.04);for(const side of [-1,1]){rod(g,[side*.4,.58,.05],[side*.44,.82,.05],.04,m);rounded(g,side*.44,.85,.035,.13,.10,.4,m,.03)}return g;}
function monitor(p,x,z,y=1.1,yaw=0,wide=1.05){const g=group(p,x,y,z,yaw);rounded(g,0,.05,0,wide*.46,.10,.33,P.black,.03);box(g,0,.27,-.05,.10,.39,.1,P.black);rounded(g,0,.56,0,wide,.61,.10,P.black,.055);
 const map=tex(256,144,(c,w,h)=>{c.fillStyle='#213943';c.fillRect(0,0,w,h);c.fillStyle='#426f72';c.fillRect(0,0,w,19);for(let i=0;i<4;i++){c.fillStyle='#79b9b0';c.fillRect(12,31+i*18,50+i%2*25,3)}for(let i=0;i<7;i++){c.fillStyle=['#5c9893','#92c4ae','#d0aa76'][i%3];c.fillRect(111+i*18,115-(i*11%47+14),11,i*11%47+14)}c.strokeStyle='#5e8389';c.beginPath();c.moveTo(105,115);c.lineTo(245,115);c.stroke();});mesh(g,new T.PlaneGeometry(wide-.10,.51),new T.MeshBasicMaterial({map}),0,.56,.056,false);return g;}
function cup(p,x,y,z,m=P.ivory){cyl(p,x,y+.08,z,.085,.075,.16,m,16);cyl(p,x,y+.163,z,.065,.065,.007,mat(0x59493d),16);const h=mesh(p,new T.TorusGeometry(.065,.018,8,16),m,x+.085,y+.08,z);h.rotation.y=Math.PI/2;}
function books(p,x,y,z,s=1){for(let i=0;i<3;i++)rounded(p,x+(i-1)*.025,y+i*.055*s,z,.34*s,.052*s,.25*s,[P.orange,P.teal,P.ivory][i],.019);}
function desk(p,x,z,yaw=0,accent=P.teal,hero=false){const g=group(p,x,0,z,yaw);const w=hero?3.15:2.05,d=hero?1.31:1.14;contact(g,0,0,w+.7,d+.6);rounded(g,0,1.03,0,w,.14,d,P.lightwood,.05);for(let side of [-1,1]){rounded(g,side*(w*.41),.52,0,.12,.98,d*.82,P.deep,.04);box(g,side*w*.41,.12,0,.19,.12,d*.84,P.black);}rounded(g,-w*.35,.57,.03,.5,.79,.75,P.ivory,.06);for(let i=0;i<3;i++){rounded(g,-w*.35,.35+.23*i,.416,.43,.17,.055,P.cream,.02);box(g,-w*.35,.37+.23*i,.455,.16,.026,.04,P.deep);}
 monitor(g,-.43,-.14,1.1,Math.PI,hero?1.35:1.05);if(hero)monitor(g,.55,-.27,1.1,Math.PI-.12,1.04);rounded(g,-.33,1.119,.32,.65,.035,.2,P.black,.02);for(let j=0;j<3;j++)for(let i=0;i<10;i++)box(g,-.61+i*.06,1.143,.253+j*.053,.047,.012,.04,mat(0x637473),false);
 rounded(g,.29,1.12,.31,.15,.044,.21,P.deep,.035);books(g,w*.36,1.13,-.05,.8);cup(g,w*.35,1.11,.34,accent);if(!hero)chair(g,0,-1.02,0,accent);return g;}
function sofa(p,x,z,yaw=0){const g=group(p,x,0,z,yaw);contact(g,0,0,3.15,1.55);for(const xx of [-1.09,1.09])for(const zz of [-.38,.38])cyl(g,xx,.13,zz,.07,.075,.22,P.deep);rounded(g,0,.36,0,2.7,.40,1.05,P.deep,.13);rounded(g,0,.79,-.40,2.70,.7,.28,P.teal,.13);for(const xx of [-.66,.66]){rounded(g,xx,.59,.05,1.22,.23,.79,P.teal,.10);rounded(g,xx,.95,-.24,1.18,.55,.23,P.teal,.10);}for(const xx of [-1.25,1.25])rounded(g,xx,.70,.06,.29,.52,1.02,P.teal,.11);const a=rounded(g,-.87,.86,.13,.43,.43,.16,P.cushion,.08);a.rotation.z=.25;const b=rounded(g,.85,.88,.10,.43,.43,.17,P.orange,.09);b.rotation.z=-.20;}
function table(p,x,z,w=1.35,d=.78){const g=group(p,x,0,z);contact(g,0,0,w+.45,d+.45);rounded(g,0,.56,0,w,.11,d,P.lightwood,.08);for(const xx of [-w*.35,w*.35])for(const zz of [-d*.29,d*.29])cyl(g,xx,.27,zz,.035,.047,.52,P.deep,12);return g;}
function shelf(p,x,z,w=2.1,yaw=0){const g=group(p,x,0,z,yaw);rounded(g,0,1.0,0,w,2.0,.39,P.deep,.05);for(let i=0;i<4;i++){const y=.22+i*.51;rounded(g,0,y,0,w-.09,.07,.48,P.lightwood,.025);if(i<3){for(let k=0;k<6;k++){const x=-w*.38+k*.16;const hh=.23+.15*((k+i)%3)/2;box(g,x,y+.045+hh/2,.14,.12,hh,.23,[P.ivory,P.orange,P.teal,P.cushion,P.blue][(k+i)%5]);box(g,x,y+.12,.263,.08,.03,.009,P.cream,false)}if(i!==1)rounded(g,w*.30,y+.16,.12,.43,.23,.29,P.cream,.03);}}return g;}
function lamp(p,x,z,y=0){const g=group(p,x,y,z);cyl(g,0,.035,0,.19,.19,.07,P.deep);rod(g,[0,.06,0],[0,1.65,0],.035,P.black);cyl(g,0,1.68,0,.15,.32,.30,P.cream);cyl(g,0,1.524,0,.24,.24,.014,mat(0xffd99b,.6,0,0xffba61));return g;}
function art(p,x,y,z,w,h){rounded(p,x,y,z,w,h,.08,P.lightwood,.035);const map=tex(300,260,(c,W,H)=>{c.fillStyle='#efe7d6';c.fillRect(0,0,W,H);c.fillStyle='#6c9182';c.beginPath();c.arc(113,130,73,Math.PI,0);c.lineTo(186,224);c.lineTo(40,224);c.fill();c.fillStyle='#c88967';c.beginPath();c.arc(214,76,35,0,7);c.fill();c.fillStyle='#a8b4a3';c.fillRect(195,126,41,96);});mesh(p,new T.PlaneGeometry(w-.1,h-.1),new T.MeshBasicMaterial({map}),x,y,z+.047,false);}
function robot(p,x,z,blue=true){const g=group(p,x,0,z,Math.PI);const skin=blue?mat(0x9bcbe5,.4):mat(0x9ed0b0,.4),accent=blue?mat(0x378cc0,.4):mat(0x429e78,.4),glow=blue?mat(0x90e4ff,.4,0,0x49beff):mat(0xa3f0b5,.4,0,0x57c887);chair(p,x,z,Math.PI,P.black);rounded(g,0,1.10,0,.86,.84,.62,skin,.15);rounded(g,0,1.16,.32,.54,.35,.08,accent,.07);ball(g,0,1.17,.375,.08,.08,.025,glow);cyl(g,0,1.57,0,.15,.18,.20,P.black);const head=group(g,0,1.96,0);rounded(head,0,0,0,1.18,.87,.78,skin,.20);rounded(head,0,-.04,.40,1.02,.55,.10,P.black,.10);for(const side of [-1,1]){rounded(head,side*.22,-.025,.463,.13,.19,.026,glow,.045);cyl(head,side*.64,0,0,.19,.19,.14,accent).rotation.z=Math.PI/2;ball(head,side*.70,0,0,.045,.12,.12,glow);ball(g,side*.48,1.33,0,.17,.17,.17,P.black);rod(g,[side*.49,1.31,0],[side*.62,1.12,.31],.11,skin);ball(g,side*.62,1.12,.31,.115,.115,.115,accent);rod(g,[side*.62,1.12,.31],[side*.53,1.14,.62],.095,skin);rounded(g,side*.53,1.14,.65,.2,.18,.22,skin,.06);}
 rounded(head,0,-.19,.463,.22,.031,.02,glow,.012);rod(head,[.31,.42,0],[.37,.62,0],.035,P.black);ball(head,.37,.64,0,.075,.075,.075,glow);g.rotation.y=0;return {g,head};}
function makeScreen(p,x,z){const g=group(p,x,2.19,z);rounded(g,0,0,0,2.94,1.76,.19,P.deep,.095);box(g,0,0,.105,2.75,1.57,.016,mat(0x213f49));rounded(g,0,-.99,-.02,.20,.55,.19,P.deep,.035);rounded(g,0,-1.24,.02,1.10,.13,.65,P.deep,.04);return g;}
function sceneBase(bg=0xe6ebe3,small=false){const s=new T.Scene();s.background=new T.Color(bg);s.add(new T.HemisphereLight(0xfff7e7,0x9ab0a5,2.05));const sun=new T.DirectionalLight(0xffeed5,2.6);sun.position.set(-9,16,11);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);const lim=small?18:12;Object.assign(sun.shadow.camera,{left:-lim,right:lim,top:lim,bottom:-lim,near:1,far:48});sun.shadow.bias=-.00035;sun.shadow.normalBias=.025;s.add(sun);const fill=new T.DirectionalLight(0xc0e7ef,.85);fill.position.set(8,7,-6);s.add(fill);return s;}
function ground(s,w=200){const o=mesh(s,new T.PlaneGeometry(w,w),mat(0xe6ebe3),0,-.43,0,false);o.rotation.x=-Math.PI/2;o.castShadow=false;floorTexture(s,0,-.419,.25,19,13,shadowMat);}
function office(blue){const s=sceneBase();ground(s);const root=group(s);rounded(root,0,-.25,0,15.6,.36,9.8,P.base,.17);rounded(root,0,-.065,0,15.35,.16,9.55,P.cream,.055);floorTexture(root,0,.02,0,15.22,9.42,woodFloor);
 const back=-4.66,left=-7.56;rounded(root,0,1.45,back,15.30,2.9,.21,P.wall,.03);rounded(root,left,1.45,-1.35,.22,2.9,6.71,P.wall,.03);box(root,0,.11,back+.16,15.1,.22,.12,P.deep);box(root,left+.16,.11,-1.4,.12,.22,6.5,P.deep);box(root,0,2.94,back,15.4,.11,.34,P.deep);box(root,left,2.94,-1.4,.34,.11,6.7,P.deep);
 // Vertical acoustic slats and glazed window frames.
 const slat=mat(0xc2a685);for(let i=0;i<16;i++)box(root,2.9+i*.26,1.52,back+.15,.095,2.74,.055,slat);
 for(let i=0;i<3;i++){const x=-5.85+i*2.0;rounded(root,x,1.82,back+.135,1.80,1.74,.11,P.deep,.03);box(root,x,1.82,back+.20,1.62,1.57,.025,P.glass);box(root,x,1.82,back+.225,.045,1.58,.04,P.ivory);for(let j=0;j<2;j++)box(root,x,1.30+j*.52,back+.231,1.62,.025,.03,P.ivory);box(root,x,.94,back+.24,1.91,.10,.30,P.lightwood);}
 for(let i=0;i<2;i++){const z=-3.12+i*1.93;rounded(root,left+.14,1.8,z,.10,1.76,1.71,P.deep,.03);box(root,left+.21,1.8,z,.02,1.58,1.53,P.glass);box(root,left+.24,1.8,z,.04,1.57,.044,P.ivory);}
 // lounge and collaborative work area
 rug(root,-5.0,-2.46,3.75,3.1);sofa(root,-5.25,-3.43);const coffee=table(root,-5.14,-1.70,1.52,.87);books(coffee,-.22,.62,0);cup(coffee,.32,.62,.02);lamp(root,-7.0,-3.55);plant(root,-3.49,-3.94,1.0);
 shelf(root,-.42,-4.37,2.3);art(root,-2.36,1.79,back+.24,1.02,1.15);
 // Open plan workstations: paired desks and upholstered chairs
 rug(root,-4.60,1.66,4.74,4.3);desk(root,-5.62,1.43,Math.PI,P.teal);desk(root,-3.42,1.43,Math.PI,P.orange);plant(root,-6.9,3.54,.82);plant(root,-2.46,3.54,.8);
 // Conference room, fitted cabinetry and research laboratory
 rug(root,.05,2.73,3.5,2.7);const meeting=group(root,.05,0,2.74);rounded(meeting,0,.97,0,2.59,.15,1.25,P.lightwood,.09);for(const xx of [-.93,.93])rounded(meeting,xx,.47,0,.12,.92,.81,P.deep,.035);for(const xx of [-.68,.68]){chair(meeting,xx,-.97,0,P.teal);chair(meeting,xx,.97,Math.PI,P.teal);}books(meeting,.45,1.06,0,.8);cup(meeting,-.65,1.06,.22,P.ivory);
 rounded(root,.31,.63,-2.74,2.40,1.21,.75,P.ivory,.07);for(let i=0;i<3;i++){box(root,-.48+i*.8,.63,-2.35,.73,1.03,.045,P.cream);box(root,-.48+i*.8,.85,-2.32,.28,.046,.04,P.deep);}rounded(root,.31,1.27,-2.74,2.51,.11,.84,P.lightwood,.04);plant(root,-.52,-2.74,.36,1.33);books(root,.45,1.36,-2.75);cup(root,1.09,1.34,-2.65);
 // Researcher zone. Wall behind, monitor on left, robot behind working desk.
 const accent=blue?P.blue:P.green;
 rug(root,4.45,-.24,5.12,6.25);rounded(root,4.80,2.56,back+.25,4.32,.52,.12,P.deep,.055);label(root,blue?'PESQUISA':'OPERAÇÕES',4.8,2.56,back+.32,3.6,.49,'#e8f0dd'); 
 const station=desk(root,4.96,-.50,0,accent,true);const bot=robot(root,5.0,-1.78,blue);bot.g.rotation.y=0;
 const screen=makeScreen(root,3.03,-3.12); // separate console on rear left
 rounded(root,3.27,1.02,-3.12,3.15,.13,.91,P.lightwood,.055);for(const xx of [1.91,4.63])rounded(root,xx,.50,-3.12,.12,.96,.70,P.deep,.04);books(root,2.06,1.10,-3.10,.75);cup(root,4.41,1.09,-2.95,accent);
 if(!blue){label(screen,'OPERACIONAL',0,0,.118,2.55,.85,'#d2ebd8','#213e40');}
 rounded(root,6.73,.57,3.35,1.46,1.07,.84,P.ivory,.065);for(let i=0;i<3;i++){box(root,6.73,.31+.29*i,3.79,1.32,.25,.05,P.cream);box(root,6.73,.36+.29*i,3.83,.28,.035,.04,P.deep);}rounded(root,6.73,1.15,3.35,1.52,.11,.90,P.lightwood,.04);plant(root,6.96,3.31,.45,1.21);lamp(root,7.0,-2.73);plant(root,6.95,1.88,.93);plant(root,1.55,-3.93,.79);
 // Low front side rail, brass access edge and wall-mounted details.
 for(const x of [-7.34,7.34]){box(root,x,.37,2.77,.10,.69,3.5,P.deep);box(root,x,.75,2.77,.19,.11,3.52,P.lightwood);}
 return {scene:s,root,screen,robot:bot};
}

const staff=[],animations={one:[],two:[],lobby:[],city:[]};
const colors=[0xa5c4df,0x9fceb0,0xe0b075,0xc5a6d3,0xdca2a0,0x9bc5c2,0xb9c78e,0x9baed9,0xd8c5a2,0x8ab9a7,0xe3a87c,0xadc2d8];
function animate(view,g,fn){g.userData.dynamic=true;animations[view].push({g,fn});return g;}
function staffMember(view,g,id,color,description,headY,role='Função a definir'){
 const entry={view,g,id,color,description,headY,role};g.userData.staffId=id;staff.push(entry);return entry;
}
function buildEmployee(p,view,id,x,z,yaw,color,pose,description){
 const g=group(p,x,0,z,yaw),shell=mat(color,.49),trim=mat(color,.37),dark=P.black,eye=mat(0xbbf7ed,.35,0,0x79cddd);
 const seated=pose==='desk'||pose==='sofa'||pose==='pouf'||pose==='bar';
 const seat=pose==='desk'?.64:pose==='bar'?.86:pose==='pouf'?.42:.62;
 const bodyY=seated?seat+.38:.93,headY=bodyY+.67;
 const trunk=group(g,0,bodyY,0);rounded(trunk,0,0,0,.62,.58,.48,shell,.1);rounded(trunk,0,.055,.25,.30,.20,.055,trim,.045);ball(trunk,0,.055,.29,.045,.045,.018,eye);cyl(trunk,0,.32,0,.105,.105,.14,dark,12);
 const head=group(g,0,headY,0);rounded(head,0,0,0,.84,.64,.58,shell,.14);rounded(head,0,-.025,.30,.71,.40,.075,dark,.075);
 const eyes=[];for(const side of [-1,1]){eyes.push(rounded(head,side*.16,-.02,.346,.085,.14,.022,eye,.024));ball(head,side*.44,0,0,.09,.13,.13,trim);}
 rounded(head,0,-.14,.348,.16,.023,.019,eye,.008);rod(head,[.23,.30,0],[.26,.44,0],.023,dark);ball(head,.26,.455,0,.047,.047,.047,eye);
 const arms=[],legs=[];
 for(const side of [-1,1]){const arm=group(g,side*.32,bodyY+.15,0);ball(arm,0,0,0,.11,.11,.11,dark);rod(arm,[0,0,0],[side*.055,-.23,.075],.073,shell);ball(arm,side*.055,-.23,.075,.08,.08,.08,trim);rod(arm,[side*.055,-.23,.075],[side*.03,-.28,seated?.30:.12],.064,shell);ball(arm,side*.03,-.28,seated?.32:.14,.078,.078,.09,shell);arms.push(arm);
 const leg=group(g,side*.17,seated?seat+.02:.65,0);if(seated){rod(leg,[0,0,0],[0,-.03,.33],.10,trim);ball(leg,0,-.03,.33,.11,.11,.11,dark);rod(leg,[0,-.03,.33],[0,-Math.max(.17,seat-.12),.33],.083,shell);rounded(leg,0,-Math.max(.17,seat-.08),.40,.23,.13,.34,dark,.055);}else{rod(leg,[0,0,0],[0,-.27,0],.10,trim);ball(leg,0,-.27,0,.11,.11,.11,dark);rod(leg,[0,-.27,0],[0,-.52,.02],.085,shell);rounded(leg,0,-.57,.10,.25,.15,.35,dark,.055);}legs.push(leg);}
 const phase=id.charCodeAt(id.length-1)*.87;const entry=staffMember(view,g,id,color,description,headY+.36);
 // Pose-specific idle gestures and walking loop; all animations are cosmetic.
 animate(view,g,t=>{head.rotation.y=.15*Math.sin(t*.9+phase);head.rotation.z=.035*Math.sin(t*1.3+phase);const blink=Math.abs(Math.sin(t*.45+phase))>.996?.12:1;for(const e of eyes)e.scale.y=blink;for(let i=0;i<2;i++){arms[i].rotation.x=pose==='desk'?-.15+.16*Math.sin(t*4+phase+i*2):pose==='walk'?.34*Math.sin(t*5+phase+i*Math.PI):.075*Math.sin(t*1.7+phase+i);legs[i].rotation.x=pose==='walk'?.37*Math.sin(t*5+phase+i*Math.PI):0;}
 if(pose==='walk'){g.position.y=.035+.04*Math.abs(Math.sin(t*5+phase));}else{trunk.rotation.y=.024*Math.sin(t*1.4+phase);} });
 entry.pose=pose;return entry;
}
function promenade(entry,view,points,speed=.7){
 const g=entry.g,segments=[];let total=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);segments.push({a,b,len,start:total});total+=len;}
 animations[view].push({g,fn:t=>{const d=(t*speed)%total;const seg=segments.find(s=>d<s.start+s.len)||segments.at(-1);const f=(d-seg.start)/seg.len;g.position.x=seg.a[0]+(seg.b[0]-seg.a[0])*f;g.position.z=seg.a[1]+(seg.b[1]-seg.a[1])*f;g.rotation.y=Math.atan2(seg.b[0]-seg.a[0],seg.b[1]-seg.a[1]);}});
}
const one=office(true),two=office(false);
for(const [view,room,first] of [['one',one,3],['two',two,8]]){
 const baseId=view==='one'?'AB-01':'AB-02';staffMember(view,room.robot.g,baseId,view==='one'?0x9bcbe5:0x9ed0b0,view==='one'?'Estação de pesquisas':'Estação operacional',2.47,view==='one'?'Pesquisador odontológico':'Função a definir');
 animate(view,room.robot.g,t=>{room.robot.head.rotation.y=.12*Math.sin(t*1.1);room.robot.head.rotation.z=.025*Math.sin(t*.85);});
 const id=i=>'AB-'+String(first+i).padStart(2,'0');
 buildEmployee(room.root,view,id(0),-5.62,2.45,Math.PI,colors[first-1],'desk','Estação de trabalho');
 buildEmployee(room.root,view,id(1),-3.42,2.45,Math.PI,colors[first],'desk','Estação de trabalho');
 buildEmployee(room.root,view,id(2),-5.88,-3.35,0,colors[(first+1)%colors.length],'sofa','Área de convivência');
 buildEmployee(room.root,view,id(3),.73,1.77,0,colors[(first+2)%colors.length],'desk','Mesa de reunião');
 const walk=buildEmployee(room.root,view,id(4),-1.6,-.1,0,colors[(first+3)%colors.length],'walk','Circulação do escritório');
 promenade(walk,view,[[-1.65,-.25],[1.1,-.25],[1.1,-1.75],[-1.65,-1.75]],.62);
}
function lobby(){
 const s=sceneBase(),root=group(s);ground(s);
 rounded(root,0,-.25,0,15.6,.36,9.8,P.base,.17);rounded(root,0,-.065,0,15.35,.16,9.55,P.cream,.055);floorTexture(root,0,.02,0,15.22,9.42,woodFloor);
 const back=-4.66,left=-7.56;rounded(root,0,1.45,back,15.30,2.9,.21,P.wall,.03);rounded(root,left,1.45,-1.35,.22,2.9,6.71,P.wall,.03);box(root,0,.11,back+.16,15.1,.22,.12,P.deep);box(root,left+.16,.11,-1.4,.12,.22,6.5,P.deep);box(root,0,2.94,back,15.4,.11,.34,P.deep);box(root,left,2.94,-1.4,.34,.11,6.7,P.deep);
 for(let i=0;i<3;i++){const x=-5.85+i*2;rounded(root,x,1.82,back+.135,1.8,1.74,.11,P.deep,.03);box(root,x,1.82,back+.20,1.62,1.57,.025,P.glass);box(root,x,1.82,back+.225,.045,1.58,.04,P.ivory);box(root,x,1.82,back+.23,1.62,.035,.035,P.ivory);}
 for(let i=0;i<2;i++){const z=-3.1+i*1.95;rounded(root,left+.14,1.8,z,.1,1.75,1.7,P.deep,.03);box(root,left+.21,1.8,z,.02,1.58,1.53,P.glass);box(root,left+.24,1.8,z,.04,1.57,.044,P.ivory);}
 // Lounge and reading area.
 rug(root,-4.8,-2.35,4.5,3.35);sofa(root,-5.0,-3.43);const coffee=table(root,-5.1,-1.72,1.50,.87);books(coffee,-.17,.62,0);cup(coffee,.36,.62,.10,P.orange);lamp(root,-7.04,-3.5);plant(root,-3.2,-3.97,.85);
 const puff=(x,z,m)=>{contact(root,x,z,1.35,1.35);ball(root,x,.32,z,.62,.33,.62,m);cyl(root,x,.17,z,.45,.49,.21,m,20);};
 puff(-6.05,.18,P.orange);puff(-4.65,-.15,mat(0xa0b78a));puff(-3.25,.30,mat(0xc5a7d1));plant(root,-7.02,3.53,.86);art(root,-1.95,1.65,back+.23,1.04,1.12);
 // The café counter, espresso machine, pastries, shelves and stools.
 for(let i=0;i<18;i++)box(root,.9+i*.31,1.48,back+.15,.10,2.72,.055,mat(0xc2a685));
 rounded(root,3.89,2.53,back+.25,4.55,.49,.12,P.deep,.055);label(root,'CAFÉ & CONVÍVIO',3.89,2.53,back+.32,4.15,.44,'#e8f0dd');
 rounded(root,4.03,.61,-3.72,5.10,1.17,.86,P.ivory,.07);rounded(root,4.03,1.23,-3.72,5.22,.12,.98,P.lightwood,.045);
 for(let i=0;i<6;i++){rounded(root,1.93+i*.84,.64,-3.265,.73,1.0,.05,P.cream,.035);box(root,1.93+i*.84,.82,-3.23,.20,.03,.045,P.deep);}
 const espresso=group(root,2.65,1.29,-3.73);rounded(espresso,0,.31,0,1.20,.62,.69,P.deep,.08);rounded(espresso,0,.32,.36,1.05,.45,.075,P.ivory,.05);rounded(espresso,0,.11,.43,1.14,.09,.49,P.black,.03);for(const x of [-.24,.24]){cyl(espresso,x,.23,.42,.073,.073,.13,P.black,12);cup(espresso,x,.16,.55,P.ivory);}for(const x of [-.32,-.13,.06,.25])ball(espresso,x,.46,.405,.029,.029,.018,P.orange);cyl(root,3.46,1.48,-3.78,.14,.16,.38,P.deep);ball(root,3.46,1.72,-3.78,.14,.15,.14,mat(0x634a35));rounded(root,5.15,1.38,-3.72,1.17,.17,.67,P.black,.04);for(let i=0;i<3;i++)for(let j=0;j<2;j++)ball(root,4.79+i*.36,1.53,-3.9+j*.34,.123,.07,.12,mat(0xd7aa63));rounded(root,5.15,1.68,-3.72,1.17,.42,.68,new T.MeshStandardMaterial({color:0xc7dfdb,transparent:true,opacity:.35,roughness:.25,depthWrite:false}),.055);
 for(let i=0;i<3;i++)cup(root,6.08+i*.22,1.30,-3.66,P.teal);
 // Island with stools and individual coffee tables.
 rounded(root,4.40,.66,-1.35,3.54,1.25,1.07,P.teal,.09);rounded(root,4.40,1.34,-1.35,3.70,.12,1.20,P.lightwood,.06);for(const x of [3.35,4.40,5.45]){cyl(root,x,.43,-.47,.06,.08,.84,P.deep);cyl(root,x,.08,-.47,.25,.25,.09,P.deep);cyl(root,x,.86,-.47,.25,.25,.13,P.orange);cup(root,x,1.42,-1.01,P.ivory);}
 const caféTable=(x,z)=>{const g=group(root,x,0,z);cyl(g,0,.53,0,.09,.14,1.05,P.deep);cyl(g,0,.08,0,.40,.43,.10,P.deep);cyl(g,0,1.04,0,.63,.63,.12,P.lightwood);cup(g,-.20,1.11,.13,P.ivory);chair(g,0,.92,Math.PI,P.teal);chair(g,0,-.92,0,P.orange);return g;}
 caféTable(3.43,2.81);caféTable(6.0,2.81);plant(root,7.02,4.0,.85);plant(root,7.08,-.92,.88);
 // Billiards table in full 3D, six pockets, cues, colored balls and overhead light.
 const pool=group(root,-3.4,0,2.62);contact(pool,0,0,4.21,2.55);for(const x of [-1.48,1.48])for(const z of [-.70,.70])rounded(pool,x,.46,z,.24,.86,.24,P.deep,.055);
 rounded(pool,0,.91,0,3.66,.34,1.90,P.deep,.09);rounded(pool,0,1.11,0,3.64,.13,1.88,P.wood,.055);
 box(pool,0,1.185,0,3.28,.045,1.54,mat(0x3c896a));for(const z of [-.87,.87])rounded(pool,0,1.25,z,3.63,.16,.21,P.lightwood,.055);for(const x of [-1.72,1.72])rounded(pool,x,1.25,0,.21,.16,1.75,P.lightwood,.055);
 for(const x of [-1.60,0,1.60])for(const z of [-.77,.77])cyl(pool,x,1.316,z,.123,.123,.012,P.black,18);
 const ballColors=[0xf3eee1,0xe6bf54,0xba5350,0x4d83aa,0x795a9c,0xdd9060,0x31534f,0xa8b85a];for(let i=1;i<8;i++){const col=i%3,row=Math.floor(i/3);ball(pool,.42+row*.16,1.27,(col-1)*.15,.075,.075,.075,mat(ballColors[i],.30));}
 const cueBall=ball(pool,-1.08,1.27,.12,.075,.075,.075,mat(ballColors[0],.28));
 const cue=group(pool,-1.2,1.35,-.32);rod(cue,[-.52,0,0],[.52,0,0],.024,P.lightwood);rod(cue,[-.52,0,0],[-.10,0,0],.033,P.deep);
 animate('lobby',cueBall,t=>{const u=(t%12)/12;cueBall.position.x=-1.08+1.3*Math.sin(Math.PI*u)**2;cueBall.position.z=.12-.28*Math.sin(Math.PI*u);});
 animate('lobby',cue,t=>cue.rotation.y=.06*Math.sin(t*1.8));
 // Seating and billiard players.
 buildEmployee(root,'lobby','AB-13',-5.63,-3.35,0,colors[3],'sofa','Sofá de convivência');
 buildEmployee(root,'lobby','AB-14',-4.65,-.15,.45,colors[4],'pouf','Área de descanso');
 buildEmployee(root,'lobby','AB-15',3.35,-.47,Math.PI,colors[5],'bar','Café');
 buildEmployee(root,'lobby','AB-16',6.0,3.74,Math.PI,colors[6],'desk','Mesa do café');
 buildEmployee(root,'lobby','AB-17',-2.4,3.94,Math.PI,colors[7],'stand','Mesa de sinuca');
 const walker=buildEmployee(root,'lobby','AB-18',.15,.55,0,colors[8],'walk','Circulação do térreo');promenade(walker,'lobby',[[.20,.15],[1.15,.15],[1.15,3.7],[.20,3.7]],.7);
 return {scene:s,root};
}
const groundFloor=lobby();

function city(){const s=sceneBase(0xe6ebe3,true);ground(s);const p=group(s);rounded(p,0,-.22,0,21.8,.40,17.7,P.base,.16);box(p,0,-.005,0,21.52,.14,17.42,mat(0xabbc9e));const street=mat(0x647574),pave=mat(0xd8d6c6),roadLine=mat(0xe9e4cc);
 box(p,0,.075,5.62,21.5,.12,3.18,street);for(let i=0;i<10;i++)box(p,-9.7+i*2.15,.142,5.62,.94,.015,.05,roadLine);for(const z of [3.68,7.55]){box(p,0,.13,z,21.54,.21,.78,pave);for(let i=0;i<20;i++)box(p,-10.0+i*1.06,.242,z,.018,.012,.74,mat(0xb8bdb0));}
 for(let i=0;i<8;i++)box(p,4.6,.144,4.24+i*.38,.78,.014,.23,roadLine);
 function tree(x,z,h=1){const g=group(p,x,.1,z);g.scale.setScalar(h);cyl(g,0,.52,0,.09,.13,1.04,mat(0x937859));for(const [x,y,z,sc] of [[0,1.2,0,.62],[-.35,1.05,0,.46],[.35,1.12,.14,.5],[0,1.64,.05,.52]])ball(g,x,y,z,sc,sc*.9,sc,P.leaf);}

 function wheels(g,xs,z,r=.18){for(const side of [-1,1])for(const x of xs){const wheel=cyl(g,x,r,side*z,r,r,.12,P.black,16);wheel.rotation.x=Math.PI/2;const hub=cyl(g,x,r,side*(z+.075),r*.46,r*.46,.025,P.ivory,12);hub.rotation.x=Math.PI/2;}}
 function car(color){const g=group(p,0,.15,0);rounded(g,0,.27,0,1.57,.36,.74,mat(color),.12);rounded(g,-.15,.56,0,.83,.31,.67,mat(color),.1);rounded(g,.26,.56,0,.07,.21,.58,P.glass,.02);for(const side of [-1,1])rounded(g,-.15,.55,side*.342,.62,.20,.026,P.glass,.027);wheels(g,[-.48,.48],.36);for(const side of [-1,1]){box(g,.787,.29,side*.22,.024,.09,.15,P.ivory);box(g,-.787,.29,side*.22,.024,.09,.15,P.orange);}return g;}
 function bus(color){const g=group(p,0,.15,0);rounded(g,0,.62,0,3.15,.94,.91,mat(color),.10);rounded(g,0,1.073,0,3.07,.10,.87,P.ivory,.04);rounded(g,1.575,.78,0,.045,.58,.80,P.glass,.035);for(const side of [-1,1]){for(let i=0;i<5;i++)rounded(g,-1.23+i*.59,.79,side*.465,.47,.39,.026,P.glass,.025);box(g,0,.34,side*.47,3.0,.12,.02,P.deep);box(g,1.11,.56,side*.477,.44,.73,.024,P.deep);box(g,1.11,.70,side*.50,.34,.39,.024,P.glass);}wheels(g,[-1.04,1.04],.45,.205);for(const z of [-.28,.28])box(g,1.59,.39,z,.025,.12,.14,P.ivory);return g;}
 function motorbike(color){const g=group(p,0,.15,0);for(const x of [-.42,.46]){const wheel=cyl(g,x,.18,0,.18,.18,.12,P.black,16);wheel.rotation.x=Math.PI/2;const hub=cyl(g,x,.18,0,.08,.08,.15,P.ivory,12);hub.rotation.x=Math.PI/2;}
 rod(g,[-.42,.20,0],[.08,.36,0],.06,P.deep);rod(g,[.46,.20,0],[.22,.56,0],.043,P.black);rounded(g,-.06,.38,0,.65,.19,.24,mat(color),.07);rounded(g,-.15,.52,0,.35,.07,.20,P.black,.025);ball(g,.23,.52,0,.08,.08,.08,P.ivory);
 const rider=group(g,-.15,.53,0);rounded(rider,0,.21,0,.24,.38,.23,P.deep,.06);ball(rider,.06,.49,0,.15,.15,.15,mat(0xe0bb86));rounded(rider,.18,.49,0,.05,.10,.22,P.black,.026);for(const side of [-1,1]){rod(rider,[.06,.32,side*.10],[.39,.20,side*.105],.045,P.deep);rod(rider,[-.04,.11,side*.10],[.05,-.18,side*.16],.057,P.black);}return g;}
 const lanes=[{z:4.85,dir:1,speed:1.0,traffic:[car(0xc18864),bus(0x5c927e),motorbike(0xd8b459),car(0xc4d6df)]},{z:6.42,dir:-1,speed:.88,traffic:[car(0x749ea7),motorbike(0x9b789a),bus(0xc68e5d),car(0x9fae8d)]}];
 for(const lane of lanes){const span=25.5;lane.traffic.forEach((g,i)=>{g.position.z=lane.z;g.rotation.y=lane.dir===1?0:Math.PI;animate('city',g,t=>{const value=((t*lane.speed+i*span/lane.traffic.length+4.2)%span)-span/2;g.position.x=value*lane.dir;g.visible=Math.abs(value)<10.65;});});}
 // Street furniture and miniature sidewalks.
 for(const x of [-9.3,-6.65,6.62,9.35]){tree(x,3.0,.85);tree(x,7.93,.65);}
 for(const x of [-7.65,-2.7,2.8,8.4]){cyl(p,x,.93,3.55,.036,.045,1.55,P.deep,12);rod(p,[x,1.69,3.55],[x,1.69,4.02],.034,P.deep);rounded(p,x,1.65,4.03,.22,.11,.30,P.ivory,.04);}
 const shelter=group(p,-3.3,.24,3.16);for(const x of [-.90,.90])for(const z of [-.31,.31])box(shelter,x,.61,z,.065,1.2,.065,P.deep);rounded(shelter,0,1.25,0,2.05,.10,.80,P.deep,.04);box(shelter,0,.59,-.33,1.95,.95,.035,P.glass);rounded(shelter,0,.38,-.13,1.55,.10,.32,P.lightwood,.035);label(shelter,'ÔNIBUS',0,1.05,.34,1.20,.22,'#f6f0df','#31534f');
 // Small autonomous-looking passersby use the sidewalk, never the traffic lanes.
 function passer(color,z,dir,offset){const g=group(p,0,.24,z,dir===1?Math.PI/2:-Math.PI/2),body=mat(color);rounded(g,0,.40,0,.24,.36,.20,body,.05);ball(g,0,.68,0,.155,.165,.145,P.cushion);rounded(g,0,.66,.138,.20,.08,.022,P.deep,.02);const feet=[];for(const side of [-1,1]){const leg=group(g,side*.067,.24,0);rod(leg,[0,0,0],[0,-.18,0],.038,P.deep);rounded(leg,0,-.208,.04,.087,.07,.15,P.black,.025);feet.push(leg);rod(g,[side*.13,.50,0],[side*.17,.28,.035],.043,body);}
 animate('city',g,t=>{g.position.x=(((t*.35+offset)%22.4)-11.2)*dir;g.visible=Math.abs(g.position.x)<10.65;for(let i=0;i<2;i++)feet[i].rotation.x=.45*Math.sin(t*6+i*Math.PI);});}
 passer(0x9bacb5,7.50,1,2);passer(0xc99079,7.55,-1,7.6);passer(0x7eaa82,3.70,1,15);
 function animal(x,z,kind,offset){const g=group(p,x,.24,z),isDog=kind==='dog',coat=mat(isDog?0xb98558:0xa8b2b1),dark=mat(isDog?0x805c40:0x718181);const scale=isDog?1:.72;g.scale.setScalar(scale);
 ball(g,0,.23,0,.15,.145,.29,coat);ball(g,0,.29,.28,.145,.145,.135,coat);ball(g,0,.245,.39,.095,.075,.075,dark);for(const side of [-1,1]){const ear=ball(g,side*.10,.41,.245,.057,.12,.058,dark);ear.rotation.z=side*.28;ball(g,side*.055,.31,.387,.026,.026,.018,P.black);}
 const tail=group(g,0,.26,-.24);rod(tail,[0,0,0],[0,.18,-.20],.041,coat);const legs=[];for(const x0 of [-.093,.093])for(const z0 of [-.18,.17]){const leg=group(g,x0,.18,z0);rod(leg,[0,0,0],[0,-.13,0],.036,dark);ball(leg,0,-.14,.025,.049,.043,.068,dark);legs.push(leg);}
 animate('city',g,t=>{const phase=t*.35+offset;const a=phase%12;const pos=a<6?a:12-a;g.position.x=x+pos*.53;g.position.z=z;g.rotation.y=a<6?Math.PI/2:-Math.PI/2;tail.rotation.z=.5*Math.sin(t*5);legs.forEach((l,i)=>l.rotation.x=.42*Math.sin(t*6+i*Math.PI/2));});}
 animal(-9.6,7.78,'dog',3);animal(5.55,2.81,'cat',7);animal(5.82,7.30,'dog',9);
 function bird(i){const g=group(p,0,0,0),feather=mat(i%2?0x81979a:0x58747e),body=mat(0xdbe2dd);g.scale.setScalar(1.4);ball(g,0,0,0,.10,.095,.22,body);ball(g,0,.035,.19,.08,.08,.09,body);const bill=cyl(g,0,.02,.282,0,.034,.10,P.orange,8);bill.rotation.x=Math.PI/2;const wings=[];
 for(const side of [-1,1]){const w=group(g,side*.07,.015,0);const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(side*.29,.06);sh.lineTo(side*.40,-.09);sh.lineTo(side*.20,-.18);sh.lineTo(0,-.07);sh.closePath();const geo=new T.ExtrudeGeometry(sh,{depth:.018,bevelEnabled:false});const wing=mesh(w,geo,feather,0,0,0,false);wing.rotation.x=-Math.PI/2;wings.push(w);}
 animate('city',g,t=>{const a=t*.32+i*.42;const rx=7.2+i*.30,rz=3.4;g.position.set(Math.cos(a)*rx,10.9+i*.28+.25*Math.sin(t*.7+i),Math.sin(a)*rz-.8);g.rotation.y=Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz);wings[0].rotation.z=.56*Math.sin(t*8+i);wings[1].rotation.z=-wings[0].rotation.z;});}
 for(let i=0;i<4;i++)bird(i);
 const façade=P.deep, glass=mat(0x9dbab7),roof=P.cream;const b=group(p,0,.10,-.35);
 rounded(b,0,.19,0,9.16,.38,6.28,P.cream,.09);rounded(b,0,.47,0,8.65,.18,5.84,P.deep,.04);
 // Five upper floors and a new ground floor, with three active floors open to view.
 for(let i=0;i<6;i++){const y=.6+i*1.72;box(b,0,y+1.59,0,8.5,.16,5.57,P.deep);box(b,0,y+.76,-2.62,8.15,1.51,.18,P.wall);for(const side of [-1,1]){box(b,side*4.12,y+.76,0,.16,1.51,5.34,P.deep);for(let j=0;j<3;j++){box(b,side*4.225,y+.77,-1.68+j*1.64,.038,1.19,1.38,glass);box(b,side*4.25,y+.77,-1.68+j*1.64,.04,1.19,.04,P.ivory);}}const slab=box(b,0,y+.035,0,8.29,.07,5.28,P.lightwood);
 if(i<3){const f=group(b,0,y+.06,.0);const view=['lobby','one','two'][i];f.userData.view=view;slab.userData.view=view;const room=[groundFloor,one,two][i];
 for(const item of room.root.children){if(item.isGroup && item.position.z<4.2){const copy=item.clone(true);copy.position.multiplyScalar(.43);copy.scale.multiplyScalar(.43);copy.traverse(child=>{delete child.userData.dynamic;delete child.userData.staffId;});f.add(copy);}}
 box(f,0,.68,2.61,8.17,.06,.08,[P.orange,P.blue,P.green][i]);box(f,-3.91,.68,2.64,.08,1.28,.11,P.deep);box(f,3.91,.68,2.64,.08,1.28,.11,P.deep);
 }else{box(b,0,y+.76,2.64,8.12,1.45,.10,glass);for(let j=0;j<7;j++)box(b,-3.50+j*1.167,y+.76,2.705,.06,1.45,.075,P.deep);box(b,0,y+.76,2.705,8.10,.045,.08,P.deep);}
 }
 rounded(b,0,11.01,0,8.8,.23,5.85,P.cream,.05);for(const xx of [-4.23,4.23])box(b,xx,11.27,0,.15,.4,5.55,P.deep);box(b,0,11.27,-2.72,8.4,.4,.15,P.deep);rounded(b,-2.30,11.40,-1.12,2.18,.56,1.6,P.deep,.08);for(let j=0;j<3;j++)box(b,-2.30,11.70,-1.58+j*.48,1.75,.035,.05,P.ivory);for(const xx of [1.45,2.45,3.45])plant(b,xx,-1.86,.55,11.14);rounded(b,0,11.32,2.71,3.44,.74,.22,P.deep,.07);label(b,'ABS Jr.',0,11.32,2.84,3.18,.69,'#f7efc9');
 function tower(x,z,w,h,d,color){const g=group(p,x,.1,z);rounded(g,0,h/2,0,w,h,d,mat(color),.08);for(let i=1;i<h/.85;i++){const y=i*.85;box(g,0,y,d*.5+.025,w*.81,.47,.05,glass);box(g,w*.5+.024,y,0,.045,.47,d*.79,glass);for(let k=0;k<3;k++)box(g,(k-1)*w*.25,y,d*.5+.055,.035,.48,.025,P.deep);}rounded(g,0,h+.08,0,w+.1,.16,d+.1,P.deep,.045);}
 tower(-7.60,-4.10,3.0,6.9,4.0,0xb8c5b6);tower(7.48,-4.6,3.0,8.65,3.8,0xaabdc0);tower(-.4,-6.42,5.0,10.3,2.8,0xb4c6be);
 for(const x of [-7.14,7.18]){rounded(p,x,.24,.50,2.8,.38,2.55,pave,.06);rounded(p,x,.87,.50,2.5,1.15,2.25,mat(0xe3c7a6),.07);rounded(p,x,1.52,.50,2.76,.17,2.5,P.deep,.04);box(p,x+.64,.55,1.65,.53,.86,.075,P.deep);box(p,x-.52,.94,1.66,.67,.63,.06,glass);}
 return s;
}
const cityScene=city();
let mode='office',activeFloor={number:1},current='one',monitorProgress=0,monitorTransition=null;let yaw=.54,pitch=.67,zoom=1;
const controls=$('footer'),panel=$('#agent-panel'),btns=[...document.querySelectorAll('[data-view]')];const focus=new T.Vector3(),target=new T.Vector3();const smooth=t=>t*t*(3-2*t);const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let ready=false;
const refreshInterval=4*60*60*1000;
const trendsUrl='https://www.ebi.ac.uk/europepmc/webservices/rest/search';
let cachedTrends=null,trendRequest=null,trendTimer=null;
const isBlueRoom=()=>mode==='office' && activeFloor.number===1;
function trendMessage(message){
 radarFeedback.textContent=message;
 monitorFeedback.textContent=message;
}
function setRadar(open){
 radar.hidden=!open;
 monitorActions.hidden=open || monitorProgress!==1;
 radarOpen.setAttribute('aria-expanded',String(open));
 if(open){
  radarOpen.hidden=true;
  document.querySelector('#radar-close').focus({preventScroll:true});
 }
}
function displayTrends(snapshot){
 radarRanking.replaceChildren();
 monitorRanking.replaceChildren();
 const when=new Date(snapshot.time);
 radarTime.dateTime=when.toISOString();
 radarTime.textContent='Consulta às '+new Intl.DateTimeFormat('pt-BR',{
  timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'
 }).format(when);
 trendMessage(snapshot.items.length?'':'Nenhum artigo encontrado no período.');
 for(const [i,item] of snapshot.items.entries()){
  const row=document.createElement('li'),label=document.createElement('span'),volume=document.createElement('span');
  label.className='radar-title';label.textContent=item.title;
  volume.className='radar-volume';volume.textContent=item.volume;
  const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.style.color='inherit';link.textContent=item.title;label.replaceChildren(link);row.append(label,volume);radarRanking.append(row);
  const miniRow=document.createElement('span'),index=document.createElement('span');
  miniRow.className='monitor-row';index.textContent=String(i+1).padStart(2,'0');
  const name=document.createElement('span');name.textContent=item.title;miniRow.append(index,name,volume.cloneNode(true));monitorRanking.append(miniRow);
 }
}
async function readFeed(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),20000);
 try{
 const since=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
 const query='(TITLE_ABS:dentistry OR TITLE_ABS:dental OR TITLE_ABS:orthodontics OR TITLE_ABS:periodontitis OR TITLE_ABS:endodontics OR TITLE_ABS:prosthodontics OR TITLE_ABS:implantology) AND FIRST_PDATE:['+since+' TO '+new Date().toISOString().slice(0,10)+']';
 const params=new URLSearchParams({query,format:'json',pageSize:'50',sort:'FIRST_PDATE_D desc'});
 const response=await fetch(trendsUrl+'?'+params,{signal:controller.signal,credentials:'omit'});
 if(!response.ok)throw new Error('Consulta indisponível');
 return await response.json();
 }finally{clearTimeout(timeout)}
}
function rankProducts(data){
 const rows=data?.resultList?.result;
 if(!Array.isArray(rows))throw new Error('Resposta inválida');
 const seen=new Set();
 return rows.filter(r=>r.title && r.id && r.source && !seen.has(r.title) && seen.add(r.title)).slice(0,10).map(r=>({title:r.title,volume:r.firstPublicationDate||r.pubYear||'Artigo',url:'https://europepmc.org/article/'+encodeURIComponent(r.source)+'/'+encodeURIComponent(r.id)}));
}
async function updateTrends(){
 if(!isBlueRoom())return;
 clearTimeout(trendTimer);
 if(cachedTrends)displayTrends(cachedTrends);
 if(!cachedTrends || Date.now()-cachedTrends.time>=refreshInterval){
  if(!cachedTrends)trendMessage('Consultando literatura odontológica…');
  trendRequest??=readFeed().then(rankProducts).then(items=>({time:Date.now(),items}))
   .finally(()=>trendRequest=null);
  try{
   cachedTrends=await trendRequest;
   displayTrends(cachedTrends);
   try{localStorage.setItem('office-dental-research-v1',JSON.stringify(cachedTrends));}catch{}
  }catch{
   trendMessage(cachedTrends?'Consulta indisponível. Exibindo a última leitura.':'Consulta indisponível. Consulte a Europe PMC pelo link do painel.');
  }
 }
 const remaining=cachedTrends?cachedTrends.time+refreshInterval-Date.now():0;
 if(isBlueRoom()){
  clearTimeout(trendTimer);
  trendTimer=setTimeout(updateTrends,remaining>0?remaining:refreshInterval);
 }
}
try{
 const saved=JSON.parse(localStorage.getItem('office-dental-research-v1'));
 if(Number.isFinite(saved?.time) && Array.isArray(saved.items))cachedTrends=saved;
}catch{}

function layout(){const w=innerWidth,h=innerHeight,aspect=w/h;
 const span=mode==='building'?Math.max(11.3,12.3/aspect):Math.max(7.25,9.8/aspect);
 renderer.setSize(w,h);Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});camera.updateProjectionMatrix();
}
function reset(){yaw=mode==='building'?.46:.55;pitch=mode==='building'?.47:.68;zoom=1;}

const teamPanel=$('#team-panel'),teamList=$('#team-list'),staffLabels=$('#staff-labels');
let selectedStaff=null;
const floorNames={one:'1º andar',two:'2º andar',lobby:'Térreo'};
const sceneFor=v=>v==='city'?cityScene:v==='one'?one.scene:v==='two'?two.scene:groundFloor.scene;
const colorHex=c=>'#'+c.toString(16).padStart(6,'0');
function renderTeam(){
 teamList.replaceChildren();for(const view of ['lobby','one','two']){const heading=document.createElement('div');heading.className='team-group-title';heading.textContent=floorNames[view];teamList.append(heading);
 for(const person of staff.filter(a=>a.view===view)){const row=document.createElement('button');row.type='button';row.className='team-person';const icon=document.createElement('span'),info=document.createElement('span'),name=document.createElement('strong'),role=document.createElement('small'),chev=document.createElement('span');icon.className='team-dot';icon.style.background=colorHex(person.color);icon.textContent='◉';name.textContent=person.id;role.textContent=person.role+' · '+person.description;info.append(name,role);chev.className='team-chev';chev.textContent='›';row.append(icon,info,chev);row.onclick=()=>{changeView(person.view);selectStaff(person);};teamList.append(row);}
 }
}
function showStaff(person){
 selectedStaff=person;$('#agent-name').textContent=person.id+(person.id==='AB-01'?' · Pesquisador':'');
 $('#agent-status').textContent=person.role;$('#agent-description').textContent=person.description+' · '+floorNames[person.view]+'.';
 $('#avatar').style.background=colorHex(person.color);$('#inspect').hidden=person.id!=='AB-01';
 for(const a of staff)a.chip?.classList.toggle('selected',a===person);
}
function selectStaff(person){if(current!==person.view)changeView(person.view);teamPanel.hidden=true;panel.hidden=false;showStaff(person);}
for(const person of staff){const chip=document.createElement('button');chip.type='button';chip.className='staff-chip';chip.setAttribute('aria-label',person.id+' — '+person.role);const dot=document.createElement('span');dot.className='staff-color';dot.style.background=colorHex(person.color);chip.append(dot,document.createTextNode(person.id));chip.hidden=true;chip.onclick=()=>selectStaff(person);staffLabels.append(chip);person.chip=chip;}
const labelPos=new T.Vector3();
function updateStaffLabels(){
 staffLabels.hidden=mode==='building'||monitorProgress>0.015||!radar.hidden;
 if(staffLabels.hidden)return;
 const used=[];const currentPeople=staff.filter(person=>person.view===current);
 for(const person of staff)person.chip.hidden=person.view!==current;
 for(const person of currentPeople){const q=person.g.localToWorld(labelPos.set(0,person.headY+.11,0)).project(camera);const x=(q.x+1)*innerWidth/2,y=(1-q.y)*innerHeight/2;
 if(q.z< -1||q.z>1||x<26||x>innerWidth-26||y<42||y>innerHeight-45){person.chip.hidden=true;continue;}
 let yy=y;for(const other of used)if(Math.abs(other.x-x)<44&&Math.abs(other.y-yy)<17)yy-=17;
 used.push({x,y:yy});person.chip.style.left=x+'px';person.chip.style.top=yy+'px';
 }
}
function changeView(v){
 current=v;mode=v==='city'?'building':'office';activeFloor={number:v==='one'?1:v==='two'?2:0};monitorProgress=0;monitorTransition=null;clearTimeout(trendTimer);setRadar(false);radarOpen.hidden=true;teamPanel.hidden=true;panel.hidden=v==='city';controls.hidden=false;canvas.style.pointerEvents='';selectedStaff=null;
 btns.forEach(b=>{b.classList.toggle('active',b.dataset.view===v);b.setAttribute('aria-pressed',String(b.dataset.view===v));});
 $('#titulo').textContent=v==='city'?'Distrito comercial':v==='two'?'Centro operacional':v==='lobby'?'Lazer e café':'Centro de pesquisa';
 $('#floor-caption').textContent=v==='city'?'Edifício ABS Jr. · Térreo + 5 andares':floorNames[v]+' · ABS Jr.';
 $('#agent-name').textContent=v==='two'?'AB-02':v==='lobby'?'Área de convivência':'AB-01 · Pesquisador';
 $('#agent-status').textContent=v==='two'?'Função a definir':v==='lobby'?'Lazer e descanso':'Radar científico';
 $('#agent-description').textContent=v==='two'?'Estação disponível para uma função futura.':v==='lobby'?'Café, sinuca e lugares para descansar.':'Publicações recentes de odontologia, com acesso às fontes.';
 $('#avatar').style.background=v==='two'?'#e0ede0':v==='lobby'?'#f1dfc6':'#dbeaf1';$('#inspect').hidden=v!=='one';$('#team-open').textContent='Equipe · '+staff.filter(a=>a.view===v).length;
 for(const a of staff)a.chip.classList.toggle('selected',false);
 reset();layout();if(v==='one')updateTrends();
}
renderTeam();$('#team-open').onclick=()=>{teamPanel.hidden=!teamPanel.hidden};$('#team-close').onclick=()=>teamPanel.hidden=true;
function focusMonitor(open){if(!isBlueRoom()||monitorTransition)return;setRadar(false);teamPanel.hidden=true;monitorTransition={from:monitorProgress,to:open?1:0,start:performance.now()};monitorActions.hidden=true;panel.hidden=true;controls.hidden=true;canvas.style.pointerEvents='none';}
radarOpen.onclick=()=>{if(monitorProgress===0)focusMonitor(true)};$('#inspect').onclick=()=>focusMonitor(true);openRanking.onclick=()=>{if(monitorProgress===1)setRadar(true)};$('#leave-monitor').onclick=()=>focusMonitor(false);$('#radar-close').onclick=()=>setRadar(false);
btns.forEach(b=>b.onclick=()=>changeView(b.dataset.view));$('#reset').onclick=reset;$('#mais').onclick=()=>zoom=clamp(zoom*1.2,.65,2.5);$('#menos').onclick=()=>zoom=clamp(zoom/1.2,.65,2.5);$('#rotate').onclick=()=>yaw=mode==='building'?yaw+.45:yaw>.8?.12:yaw+.35;
let pointers=new Map(),tap=null;const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
const ray=new T.Raycaster(),point=new T.Vector2();
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});tap=pointers.size===1?{x:e.clientX,y:e.clientY}:null;});
canvas.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;const old=pointers.size===2?distance():0;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null;if(old>0)zoom=clamp(zoom*distance()/old,.65,2.5);if(pointers.size===1&&!tap){yaw-=(e.clientX-p.x)*.007;if(mode==='office')yaw=clamp(yaw,.03,1.35);pitch=clamp(pitch+(e.clientY-p.y)*.006,.26,1.28);}});
canvas.addEventListener('pointerup',e=>{if(tap){point.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);ray.setFromCamera(point,camera);const hits=ray.intersectObjects(sceneFor(current).children,true);for(const hit of hits){if(!hit.object.isMesh)continue;let o=hit.object,found=false;while(o){if(o.userData.view&&mode==='building'){changeView(o.userData.view);found=true;break;}if(o.userData.staffId&&mode==='office'){const p=staff.find(a=>a.id===o.userData.staffId);if(p)selectStaff(p);found=true;break;}o=o.parent;}if(found||hit.object.material?.transparent!==true)break;}}pointers.delete(e.pointerId);tap=null;});
for(const n of ['pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{pointers.delete(e.pointerId);tap=null});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.65,2.5);},{passive:false});
addEventListener('resize',layout);
const corners=[new T.Vector3(-1.375,.785,.119),new T.Vector3(1.375,.785,.119),new T.Vector3(-1.375,-.785,.119)],proj=corners.map(()=>new T.Vector3());
function positionMonitor(){
 if(!isBlueRoom()||!radar.hidden||!ready){radarOpen.hidden=true;return;}
 for(let i=0;i<3;i++)one.screen.localToWorld(proj[i].copy(corners[i])).project(camera);
 const [a,b,c]=proj,dx=(b.x-a.x)*innerWidth/2,dy=(a.y-b.y)*innerHeight/2,sx=(c.x-a.x)*innerWidth/2,sy=(a.y-c.y)*innerHeight/2;
 radarOpen.hidden=dx*sy-dy*sx<180 || a.x>1||b.x< -1||a.y< -1||c.y>1;
 if(!radarOpen.hidden)radarOpen.style.transform='matrix('+[dx/300,dy/300,sx/172,sy/172,(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2].join(',')+')';
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motion.matches,lastMs=null,simTime=0,lastRender=-Infinity;
function updatePause(){const btn=$('#pause');btn.textContent=paused?'▶':'Ⅱ';btn.setAttribute('aria-label',paused?'Retomar movimento':'Pausar movimento');btn.setAttribute('aria-pressed',String(paused));}
$('#pause').onclick=()=>{paused=!paused;updatePause();};updatePause();
renderer.setAnimationLoop(ms=>{
 if(lastMs===null)lastMs=ms;const dt=Math.min(.25,Math.max(0,(ms-lastMs)/1000));lastMs=ms;if(!paused)simTime+=dt;
 if(!renderer.software&&ms-lastRender<30&&!monitorTransition)return;lastRender=ms;
 if(monitorTransition){const t=motion.matches?1:clamp((performance.now()-monitorTransition.start)/490,0,1);monitorProgress=T.MathUtils.lerp(monitorTransition.from,monitorTransition.to,smooth(t));if(t===1){monitorTransition=null;const close=monitorProgress===1;monitorActions.hidden=!close;controls.hidden=close;panel.hidden=close;canvas.style.pointerEvents=close?'none':'';}}
 const p=monitorProgress,sc=sceneFor(current);focus.set(0,mode==='building'?5.05:1.04,mode==='building'?.27:.22);
 if(p>0){one.screen.localToWorld(target.set(0,0,.12));focus.lerp(target,p);}
 const a=T.MathUtils.lerp(yaw,0,p),b=T.MathUtils.lerp(pitch,.025,p),dist=40;camera.position.set(focus.x+dist*Math.sin(a)*Math.cos(b),focus.y+dist*Math.sin(b),focus.z+dist*Math.cos(a)*Math.cos(b));camera.lookAt(focus);
 const closeZoom=Math.min(camera.right*2*.73/2.75,camera.top*2*.55/1.57);camera.zoom=T.MathUtils.lerp(zoom,closeZoom,p);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const tick=Math.floor(simTime*9),time=renderer.software?tick/9:simTime;
 for(const anim of animations[current])anim.fn(time);
 renderer.render(sc,camera,tick);ready=true;status.hidden=true;positionMonitor();updateStaffLabels();
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status.hidden=false;status.textContent='A renderização foi interrompida. Recarregue a página.';});
changeView('one');
})();

