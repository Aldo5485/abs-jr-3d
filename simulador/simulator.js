(() => {
'use strict';
function createSoftwareRenderer(){
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{alpha:false});if(!ctx)return null;
 const cache=new WeakMap(),textures=new WeakMap(),light=new THREE.Vector3(-.45,.82,.43).normalize(),eye=new THREE.Vector3(),n=new THREE.Vector3(),e=new THREE.Vector3(),colour=new THREE.Color();let lastScene,lastKey='';
 function prepare(sc){sc.updateMatrixWorld(true);const meshes=[];sc.traverse(o=>{if(!o.isMesh||!o.material?.color)return;
 const g=o.geometry,at=g.attributes.position;if(!at)return;const pos=Array.from({length:at.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld));
 const material=o.material;const rgb=material.color.getHex(THREE.SRGBColorSpace),base=[(rgb>>16)&255,(rgb>>8)&255,rgb&255];
 let texture=null;const image=material.map?.image;
 if(image){texture=textures.get(image);if(!texture){const c=image.getContext?.('2d');if(c){const d=c.getImageData(0,0,image.width,image.height);texture={data:d.data,w:image.width,h:image.height};textures.set(image,texture);}}}
 const index=g.index,ids=i=>index?index.getX(i):i,uvs=g.attributes.uv,faces=[];
 const normalMat=new THREE.Matrix3().getNormalMatrix(o.matrixWorld),normals=g.attributes.normal;
 const shades=Array.from({length:at.count},(_,i)=>{if(material.isMeshBasicMaterial)return 1;const q=normals?new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMat).normalize():light;return .79+.31*Math.max(0,q.dot(light));});
 for(let i=0;i<(index?.count??at.count);i+=3){const a=ids(i),b=ids(i+1),c=ids(i+2);n.subVectors(pos[b],pos[a]).cross(e.subVectors(pos[c],pos[a])).normalize();if(n.lengthSq()>.5)faces.push({a,b,c,normal:n.clone()});}
 meshes.push({pos,faces,base,shades,texture,uvs,transparent:material.transparent,depthWrite:material.depthWrite!==false});
 });return meshes;}
 return {software:true,domElement:cv,shadowMap:{},capabilities:{getMaxAnisotropy:()=>1},setPixelRatio(){},setSize(w,h){const k=Math.min(1,1100/w,850/h);cv.width=Math.round(w*k);cv.height=Math.round(h*k);lastKey=''},setAnimationLoop(f){function loop(t){f(t);requestAnimationFrame(loop)}requestAnimationFrame(loop);},render(sc,cam){
 const W=cv.width,H=cv.height,key=[...cam.position.toArray(),cam.zoom,W,H].join(',');if(sc===lastScene&&key===lastKey)return;lastScene=sc;lastKey=key;cam.updateMatrixWorld(true);cam.getWorldDirection(eye).negate();let meshes=cache.get(sc);if(!meshes){meshes=prepare(sc);cache.set(sc,meshes);}
 const bitmap=ctx.createImageData(W,H),pixels=bitmap.data,rgba=new Uint32Array(pixels.buffer),depth=new Float32Array(W*H);depth.fill(1e9);
 const bg=sc.background.getHex(THREE.SRGBColorSpace);rgba.fill((255<<24)|((bg&255)<<16)|(bg&65280)|((bg>>16)&255));
 const drawMesh=m=>{const {pos,faces,base,shades,texture,uvs,transparent,depthWrite}=m;
 const pts=pos.map(v=>{const q=v.clone().project(cam);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z}});
 for(const f of faces){if(f.normal.dot(eye)<=0)continue;const a=pts[f.a],b=pts[f.b],c=pts[f.c];
 const minx=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)-.5)),maxx=Math.min(W-1,Math.floor(Math.max(a.x,b.x,c.x)-.5)),miny=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5)),maxy=Math.min(H-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));if(minx>maxx||miny>maxy)continue;
 const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-6)continue;
 const da=(b.y-c.y)/den,db=(c.y-a.y)/den,ya=(c.x-b.x)/den,yb=(a.x-c.x)/den;
 const [sa,sb,sc]=[shades[f.a],shades[f.b],shades[f.c]];let au,av,bu,bv,cu,cvv;
 if(texture&&uvs){au=uvs.getX(f.a);av=uvs.getY(f.a);bu=uvs.getX(f.b);bv=uvs.getY(f.b);cu=uvs.getX(f.c);cvv=uvs.getY(f.c);}
 for(let y=miny;y<=maxy;y++){let wa=da*(minx+.5-c.x)+ya*(y+.5-c.y),wb=db*(minx+.5-c.x)+yb*(y+.5-c.y);for(let x=minx;x<=maxx;x++,wa+=da,wb+=db){
 const wc=1-wa-wb;if(wa<-.0001||wb<-.0001||wc<-.0001)continue;const z=wa*a.z+wb*b.z+wc*c.z,idx=y*W+x;if(z>depth[idx]+.000001)continue;
 let r=base[0],g=base[1],b0=base[2],alpha=255;
 if(texture&&uvs){const u=wa*au+wb*bu+wc*cu,v=wa*av+wb*bv+wc*cvv,tx=Math.max(0,Math.min(texture.w-1,Math.floor(u*(texture.w-1)))),ty=Math.max(0,Math.min(texture.h-1,Math.floor((1-v)*(texture.h-1)))),k=(ty*texture.w+tx)*4;r=texture.data[k]*r/255;g=texture.data[k+1]*g/255;b0=texture.data[k+2]*b0/255;alpha=texture.data[k+3];if(alpha===0)continue;}
 const shade=wa*sa+wb*sb+wc*sc;r=Math.min(255,r*shade);g=Math.min(255,g*shade);b0=Math.min(255,b0*shade);
 if(alpha<255){const i=idx*4,aa=alpha/255;r=r*aa+pixels[i]*(1-aa);g=g*aa+pixels[i+1]*(1-aa);b0=b0*aa+pixels[i+2]*(1-aa);}
 rgba[idx]=(255<<24)|((b0|0)<<16)|((g|0)<<8)|(r|0);if(depthWrite&&alpha>=200)depth[idx]=z;
 }}}
 };
 for(const m of meshes)if(!m.transparent)drawMesh(m);for(const m of meshes)if(m.transparent)drawMesh(m);ctx.putImageData(bitmap,0,0);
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
const one=office(true),two=office(false);
function city(){const s=sceneBase(0xe6ebe3,true);ground(s);const p=group(s);rounded(p,0,-.22,0,21.8,.40,17.7,P.base,.16);box(p,0,-.005,0,21.52,.14,17.42,mat(0xabbc9e));const street=mat(0x647574),pave=mat(0xd8d6c6),roadLine=mat(0xe9e4cc);
 box(p,0,.075,5.62,21.5,.12,3.18,street);for(let i=0;i<10;i++)box(p,-9.7+i*2.15,.142,5.62,.94,.015,.05,roadLine);for(const z of [3.68,7.55]){box(p,0,.13,z,21.54,.21,.78,pave);for(let i=0;i<20;i++)box(p,-10.0+i*1.06,.242,z,.018,.012,.74,mat(0xb8bdb0));}
 for(let i=0;i<8;i++)box(p,4.6,.144,4.24+i*.38,.78,.014,.23,roadLine);
 function tree(x,z,h=1){const g=group(p,x,.1,z);g.scale.setScalar(h);cyl(g,0,.52,0,.09,.13,1.04,mat(0x937859));for(const [x,y,z,sc] of [[0,1.2,0,.62],[-.35,1.05,0,.46],[.35,1.12,.14,.5],[0,1.64,.05,.52]])ball(g,x,y,z,sc,sc*.9,sc,P.leaf);}
 function car(x,z,color,yaw=0){const g=group(p,x,.15,z,yaw);rounded(g,0,.27,0,1.57,.36,.74,mat(color),.12);rounded(g,-.15,.56,0,.83,.31,.67,mat(color),.1);rounded(g,.26,.56,0,.07,.21,.58,P.glass,.02);for(const side of [-1,1]){rounded(g,-.15,.55,side*.342,.62,.20,.026,P.glass,.027);for(const xx of [-.48,.48]){const wheel=cyl(g,xx,.18,side*.36,.18,.18,.11,P.black,18);wheel.rotation.x=Math.PI/2;const hub=cyl(g,xx,.18,side*.43,.087,.087,.024,P.ivory,16);hub.rotation.x=Math.PI/2;}}for(const yy of [-1,1])box(g,.787,.29,yy*.22,.024,.09,.15,P.ivory);}
 car(-5.05,4.85,0xc18864);car(7.4,6.42,0x749ea7,Math.PI);for(const x of [-9.3,-6.65,6.62,9.35]){tree(x,3.0,.85);tree(x,7.93,.65);}
 const façade=P.deep, glass=mat(0x9dbab7),roof=P.cream;const b=group(p,0,.10,-.35);
 rounded(b,0,.19,0,9.16,.38,6.28,P.cream,.09);rounded(b,0,.47,0,8.65,.18,5.84,P.deep,.04);
 // Five floors, with the two active floors open to view.
 for(let i=0;i<5;i++){const y=.6+i*1.72;box(b,0,y+1.59,0,8.5,.16,5.57,P.deep);box(b,0,y+.76,-2.62,8.15,1.51,.18,P.wall);for(const side of [-1,1]){box(b,side*4.12,y+.76,0,.16,1.51,5.34,P.deep);for(let j=0;j<3;j++){box(b,side*4.225,y+.77,-1.68+j*1.64,.038,1.19,1.38,glass);box(b,side*4.25,y+.77,-1.68+j*1.64,.04,1.19,.04,P.ivory);}}box(b,0,y+.035,0,8.29,.07,5.28,P.lightwood);
 if(i<2){const f=group(b,0,y+.06,.0);f.userData.view=i===0?'one':'two';const room=i===0?one:two;
 for(const item of room.root.children){if(item.isGroup && item.position.z<3.7 && (item.position.x>2 || item.position.x< -3)){const copy=item.clone(true);copy.position.multiplyScalar(.41);copy.scale.multiplyScalar(.41);f.add(copy);}}
 box(f,0,.68,2.61,8.17,.06,.08,i===0?P.blue:P.green);box(f,-3.91,.68,2.64,.08,1.28,.11,P.deep);box(f,3.91,.68,2.64,.08,1.28,.11,P.deep);
 }else{box(b,0,y+.76,2.64,8.12,1.45,.10,glass);for(let j=0;j<7;j++)box(b,-3.50+j*1.167,y+.76,2.705,.06,1.45,.075,P.deep);box(b,0,y+.76,2.705,8.10,.045,.08,P.deep);}
 }
 rounded(b,0,9.29,0,8.8,.23,5.85,P.cream,.05);for(const xx of [-4.23,4.23])box(b,xx,9.55,0,.15,.4,5.55,P.deep);box(b,0,9.55,-2.72,8.4,.4,.15,P.deep);rounded(b,-2.30,9.68,-1.12,2.18,.56,1.6,P.deep,.08);for(let j=0;j<3;j++)box(b,-2.30,9.98,-1.58+j*.48,1.75,.035,.05,P.ivory);for(const xx of [1.45,2.45,3.45])plant(b,xx,-1.86,.55,9.42);rounded(b,0,9.6,2.71,3.44,.74,.22,P.deep,.07);label(b,'ABS Jr.',0,9.60,2.84,3.18,.69,'#f7efc9');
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
 const span=mode==='building'?Math.max(10.5,11.8/aspect):Math.max(7.25,9.8/aspect);
 renderer.setSize(w,h);Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});camera.updateProjectionMatrix();
}
function reset(){yaw=mode==='building'?.46:.55;pitch=mode==='building'?.47:.68;zoom=1;}
function changeView(v){current=v;mode=v==='city'?'building':'office';activeFloor={number:v==='two'?2:1};monitorProgress=0;monitorTransition=null;clearTimeout(trendTimer);setRadar(false);radarOpen.hidden=true;panel.hidden=v==='city';controls.hidden=false;canvas.style.pointerEvents='';btns.forEach(b=>{b.classList.toggle('active',b.dataset.view===v);b.setAttribute('aria-pressed',String(b.dataset.view===v));});$('#titulo').textContent=v==='city'?'Distrito comercial':v==='two'?'Centro operacional':'Centro de pesquisa';$('#floor-caption').textContent=v==='city'?'Edifício ABS Jr. · 5 andares':v==='two'?'2º andar · ABS Jr.':'1º andar · ABS Jr.';$('#agent-name').textContent=v==='two'?'Agente operacional':'Pesquisador';$('#agent-status').innerHTML=v==='two'?'<span class="dot"></span>Função a definir':'<span class="dot"></span>Radar científico';$('#agent-description').textContent=v==='two'?'Estação disponível para uma função futura.':'Publicações recentes de odontologia, com acesso às fontes.';$('#avatar').style.background=v==='two'?'#e0ede0':'#dbeaf1';$('#inspect').hidden=v!=='one';reset();layout();if(v==='one')updateTrends();}
function focusMonitor(open){if(!isBlueRoom()||monitorTransition)return;setRadar(false);monitorTransition={from:monitorProgress,to:open?1:0,start:performance.now()};monitorActions.hidden=true;panel.hidden=true;controls.hidden=true;canvas.style.pointerEvents='none';}
radarOpen.onclick=()=>{if(monitorProgress===0)focusMonitor(true)};$('#inspect').onclick=()=>focusMonitor(true);openRanking.onclick=()=>{if(monitorProgress===1)setRadar(true)};$('#leave-monitor').onclick=()=>focusMonitor(false);$('#radar-close').onclick=()=>setRadar(false);
btns.forEach(b=>b.onclick=()=>changeView(b.dataset.view));$('#reset').onclick=reset;$('#mais').onclick=()=>zoom=clamp(zoom*1.2,.65,2.5);$('#menos').onclick=()=>zoom=clamp(zoom/1.2,.65,2.5);$('#rotate').onclick=()=>yaw=mode==='building'?yaw+.45:yaw>.8?.12:yaw+.35;
let pointers=new Map(),tap=null;const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
const ray=new T.Raycaster(),point=new T.Vector2();
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});tap=pointers.size===1?{x:e.clientX,y:e.clientY}:null;});
canvas.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;const old=pointers.size===2?distance():0;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null;if(old>0)zoom=clamp(zoom*distance()/old,.65,2.5);if(pointers.size===1&&!tap){yaw-=(e.clientX-p.x)*.007;if(mode==='office')yaw=clamp(yaw,.03,1.35);pitch=clamp(pitch+(e.clientY-p.y)*.006,.26,1.28);}});
canvas.addEventListener('pointerup',e=>{if(tap&&mode==='building'){point.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);ray.setFromCamera(point,camera);for(const hit of ray.intersectObjects(cityScene.children,true)){if(hit.object.isMesh){let o=hit.object;while(o){if(o.userData.view){changeView(o.userData.view);break;}o=o.parent;}break;}}}pointers.delete(e.pointerId);tap=null;});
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
renderer.setAnimationLoop(ms=>{
 if(monitorTransition){const t=motion.matches?1:clamp((performance.now()-monitorTransition.start)/490,0,1);monitorProgress=T.MathUtils.lerp(monitorTransition.from,monitorTransition.to,smooth(t));if(t===1){monitorTransition=null;const close=monitorProgress===1;monitorActions.hidden=!close;controls.hidden=close;panel.hidden=close;canvas.style.pointerEvents=close?'none':'';}}
 const p=monitorProgress;const sc=current==='city'?cityScene:current==='one'?one.scene:two.scene;focus.set(0,mode==='building'?4.2:1.04,mode==='building'?.27:.22);
 if(p>0){one.screen.localToWorld(target.set(0,0,.12));focus.lerp(target,p);}
 const a=T.MathUtils.lerp(yaw,0,p),b=T.MathUtils.lerp(pitch,.025,p),dist=40;camera.position.set(focus.x+dist*Math.sin(a)*Math.cos(b),focus.y+dist*Math.sin(b),focus.z+dist*Math.cos(a)*Math.cos(b));camera.lookAt(focus);
 const closeZoom=Math.min(camera.right*2*.73/2.75,camera.top*2*.55/1.57);camera.zoom=T.MathUtils.lerp(zoom,closeZoom,p);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(!renderer.software&&!motion.matches&&p===0&&mode==='office'){const bot=current==='one'?one.robot:two.robot;bot.head.rotation.y=.09*Math.sin(ms*.0011);}
 renderer.render(sc,camera);ready=true;status.hidden=true;positionMonitor();
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status.hidden=false;status.textContent='A renderização foi interrompida. Recarregue a página.';});
changeView('one');
})();
