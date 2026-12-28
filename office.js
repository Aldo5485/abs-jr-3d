(() => {
const T=globalThis.THREE;
if(!T)return;
const scene=new T.Scene();
scene.background=new T.Color('#f8f6ef');
let renderer;
try { renderer=new T.WebGLRenderer({antialias:true}); }
catch { renderer=createSoftwareRenderer(); }
if(!renderer){document.querySelector('#erro').textContent='O navegador não conseguiu iniciar a visita 3D.';return;}
const stage=document.querySelector('#cena');
const entries=[1,2].map(floor=>document.querySelector('#entrada-'+floor));
const exit=document.querySelector('#sair');
const radar=document.querySelector('#radar');
const radarOpen=document.querySelector('#radar-open');
const radarFeedback=document.querySelector('#radar-feedback');
const monitorRanking=document.querySelector('#monitor-ranking');
const monitorFeedback=document.querySelector('#monitor-feedback');
const monitorActions=document.querySelector('#monitor-actions');
const openRanking=document.querySelector('#open-ranking');
const radarRanking=document.querySelector('#radar-ranking');
const radarTime=document.querySelector('#radar-time');
const title=document.querySelector('#titulo');
const controls=document.querySelector('footer');
const status=document.querySelector('#erro');
const gestures=document.querySelector('#gestos');
stage.append(renderer.domElement);
renderer.domElement.style.visibility='hidden';
let ready=false;
function showScene(active){
 ready=active;
 if(!active){entries.forEach(button=>button.hidden=true);exit.hidden=true;setRadar(false);radarOpen.hidden=true;status.textContent='O navegador não conseguiu iniciar a visita 3D.';}
 controls.hidden=!active;
 status.hidden=active;
 gestures.hidden=!active;
 renderer.domElement.style.visibility=active?'visible':'hidden';
}
renderer.domElement.addEventListener('webglcontextlost',()=>showScene(false));
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
renderer.shadowMap.enabled=!renderer.software && !matchMedia('(pointer: coarse)').matches;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const camera=new T.OrthographicCamera(-5,5,5,-5,.1,80);
scene.add(new T.HemisphereLight(0xfff4d9,0x8b9a82,2.05));
const sun=new T.DirectionalLight(0xffe0b2,2.35);
sun.position.set(-4,8,5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:24});
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035;scene.add(sun);
const rim=new T.DirectionalLight(0x97ffcd,1.5);rim.position.set(3,5,-4);scene.add(rim);
const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,roughness:.55});
const wood=mat('#b87642'),edge=mat('#74442d'),iron=mat('#343b3c'),black=mat('#142829'),mint=mat('#c1f2d8'),green=mat('#61ffb7','#20ce86'),light=mat('#ffdc9b','#eb9b36'),terracotta=mat('#b76946'),dirt=mat('#443129');
function mesh(geometry,material,x,y,z,parent=scene){
 const object=new T.Mesh(geometry,material);object.position.set(x,y,z);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;
}
const box=(x,y,z,w,h,d,m,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
function oval(x,y,z,a,b,c,m,p){
 const object=mesh(new T.SphereGeometry(1,renderer.software?12:32,renderer.software?8:20),m,x,y,z,p);object.scale.set(a,b,c);return object;
}
const cyl=(x,y,z,a,b,h,m,p)=>mesh(new T.CylinderGeometry(a,b,h,renderer.software?12:32),m,x,y,z,p);
function rod(a,b,r,m){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),mid=start.clone().lerp(end,.5);
 const object=cyl(mid.x,mid.y,mid.z,r,r,start.distanceTo(end),m);
 object.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());return object;
}
const roomWidth=20.64,roomDepth=10.52;
box(0,.08,.3,roomWidth,.27,roomDepth,edge);
const boards=['#a7653b','#bd8050','#b57448','#c08b5c','#a96e46'].map(color=>mat(color));
for(let row=0;row<15;row++)for(let col=0;col<9;col++){
 box((col-4)*2.29,.26,.3+(row-7)*.70,2.278,.11,.688,boards[(row*3+col*2)%5]);
}
box(0,1.97,.67,4.65,.2,2.04,edge);box(0,2.09,.67,4.66,.1,2.06,wood);
for(const x of [-2.01,2.01]){
 for(const z of [-.17,1.51])box(x,1.16,z,.13,1.78,.14,iron);
 box(x,.42,.67,.13,.14,1.8,iron);
}
box(-1.26,.8,1.16,.65,.97,.76,iron);
for(let i=0;i<7;i++)box(-1.26,.49+i*.08,1.548,.43,.025,.013,black);
oval(-1.44,1.15,1.56,.032,.032,.018,green);
box(-.43,2.24,1.25,.59,.12,.4,iron);
box(-.43,2.57,1.22,.15,.62,.14,iron);
const monitor=box(-.43,2.94,1.02,1.78,1.03,.13,iron);monitor.rotation.x=-.10;
box(-.43,2.93,.948,1.65,.89,.028,black);
box(.07,2.16,.19,1.15,.06,.41,black);
for(let r=0;r<4;r++)for(let i=0;i<12;i++)box(-.43+.09*i,2.197,.06+.087*r,.067,.016,.059,iron);
cyl(1.49,2.34,1.14,.17,.145,.38,mat('#89b896'));cyl(1.49,2.534,1.14,.137,.137,.014,dirt);
mesh(new T.TorusGeometry(.111,.026,12,24),mint,1.67,2.36,1.14);
box(.76,2.2,1.44,.56,.13,.44,iron);cyl(.76,2.28,1.44,.17,.17,.034,black);cyl(.76,2.305,1.44,.059,.059,.016,wood);
cyl(-1.82,2.17,.52,.24,.24,.08,iron);
rod([-1.82,2.2,.52],[-2.01,2.94,.48],.044,iron);
rod([-2.01,2.94,.48],[-1.65,3.45,.52],.042,iron);
oval(-2.01,2.94,.48,.08,.08,.08,iron);
cyl(-1.6,3.36,.53,.106,.24,.25,wood).rotation.z=-.36;
oval(-1.55,3.235,.53,.127,.074,.127,light);
const lamp=new T.PointLight(0xffbd61,12,4,2);lamp.position.set(-1.53,3.16,.58);scene.add(lamp);
function plant(x,y,z,s,pot){
 cyl(x,y+.21*s,z,.29*s,.21*s,.42*s,pot);
 cyl(x,y+.42*s,z,.30*s,.30*s,.07*s,pot);
 cyl(x,y+.46*s,z,.25*s,.25*s,.018*s,dirt);
 const greens=['#395d36','#59783d','#758f46','#45633c'].map(color=>mat(color));
 for(let i=0;i<7;i++){
  const angle=i*2.4,h=(.64+(i*7%5)*.17)*s,spread=(.23+(i%3)*.12)*s;
  const dx=Math.cos(angle)*spread,dz=Math.sin(angle)*spread;
  rod([x,y+.44*s,z],[x+dx,y+h,z+dz],.018*s,greens[0]);
  const leaf=oval(x+dx,y+h+.1*s,z+dz,.145*s,.34*s,.065*s,greens[i%4]);
  leaf.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,.38*s,dz).normalize());
 }
}
plant(-2.78,.32,.91,1.45,mat('#bca68f'));plant(2.78,.32,-.72,1.54,terracotta);plant(-1.19,2.14,1.34,.47,terracotta);
oval(.55,1.55,-1.11,.75,.15,.64,iron);
oval(.55,2.46,-1.62,.72,.98,.23,iron);
cyl(.55,.93,-1.11,.085,.1,1.15,iron);
for(let i=0;i<5;i++){
 const a=i*Math.PI*2/5,x=.55+.57*Math.cos(a),z=-1.11+.57*Math.sin(a);
 rod([.55,.51,-1.11],[x,.48,z],.073,iron);oval(x,.43,z,.1,.11,.09,iron);
}
const robotPartsStart=scene.children.length;
oval(.55,2.34,-1.03,.6,.72,.43,mint);
oval(.55,2.55,-.66,.27,.24,.065,mat('#3da887'));
oval(.55,2.57,-.608,.095,.095,.025,green);
for(const side of [-1,1]){
 const x=.55+side*.53;
 oval(x,2.58,-.99,.19,.20,.19,iron);
 rod([x,2.57,-.99],[x+side*.16,2.27,-.63],.135,mint);
 oval(x+side*.16,2.27,-.63,.145,.145,.145,iron);
 rod([x+side*.16,2.27,-.63],[x+side*.055,2.27,-.13],.12,mint);
 oval(x+side*.055,2.27,-.08,.14,.12,.18,mint);
}
const head=new T.Group();head.position.set(.55,3.75,-1.04);scene.add(head);
oval(0,0,0,.89,.82,.69,mint,head);
oval(0,-.10,.54,.68,.49,.211,black,head);
const eyes=[-.27,.27].map(x=>oval(x,-.07,.734,.081,.133,.032,green,head));
function tube(points,r,m,parent){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),28,r,8,false),m,0,0,0,parent);
}
tube([[-.125,-.232,.725],[-.064,-.275,.727],[0,-.287,.734],[.064,-.275,.727],[.125,-.232,.725]],.018,green,head);
const band=Array.from({length:17},(_,i)=>{const a=i*Math.PI/16;return [.92*Math.cos(a),.845*Math.sin(a),.04]});
tube(band,.047,iron,head);
for(const side of [-1,1]){
 oval(side*.87,.003,.045,.16,.235,.235,iron,head);
 oval(side*.984,.003,.045,.064,.159,.159,green,head);
}
tube([[.86,-.13,.15],[.78,-.37,.48],[.56,-.49,.66],[.36,-.48,.72]],.035,iron,head);
oval(.32,-.48,.72,.089,.043,.04,iron,head);
const robotPartsEnd=scene.children.length;
const halo=new T.PointLight(0x36ffab,13,4,2);halo.position.set(.6,3.45,-.25);scene.add(halo);
function screen(x,y,z,w,h,angle,warm=false){
 const group=new T.Group();group.position.set(x,y,z);group.rotation.y=angle;scene.add(group);
 const border=warm?mat('#c99051','#613417'):mat('#418d71','#155744');
 const ink=warm?['#e8b666','#df9962','#8bc599']:['#71c6a2','#afe3b8','#d9ba7e'];
 box(0,0,0,w,h,.065,border,group);
 box(0,-.012,.041,w-.071,h-.079,.018,mat('#142f2b','#0b211a'),group);
 for(let i=0;i<3;i++)oval(-w/2+.11+i*.085,h/2-.105,.057,.026,.026,.01,mat(ink[i],ink[i]),group);
 const count=Math.floor(h/.095)-2;
 for(let i=0;i<count;i++){
  const inset=.10+(i%4)*.065,width=(w-.46)*(.35+((i*13)%11)/18);
  box(-w/2+inset+width/2,h/2-.22-i*.095,.057,width,.018,.009,mat(ink[i%3],ink[i%3]),group);
 }
 return group;
}
screen(-2.06,3.54,-1.97,1.73,1.6,.14).name='radar-monitor';
screen(-.75,4.17,-2.05,.72,.86,.10);
screen(-.75,3.20,-2.05,.72,.89,.10,true);
screen(2.23,3.64,-1.96,1.24,1.97,-.29,true);
// Exterior and interior have independent geometry and camera presets.
const exterior=new T.Scene();
exterior.background=scene.background;
exterior.add(new T.HemisphereLight(0xfff1dc,0x84988e,2.2));
const daylight=new T.DirectionalLight(0xffe6bd,2.1);
daylight.position.set(4,8,5);exterior.add(daylight);

const concrete=mat('#ded3bc'), fascia=mat('#28433c'), glass=mat('#587976');
const frame=mat('#273d38'), cedar=mat('#ac744c'), paving=mat('#a99d88');
const roof=mat('#56615a'), lawn=mat('#81916c'), gold=mat('#e6be73','#61421c');
const building=(x,y,z,w,h,d,m)=>box(x,y,z,w,h,d,m,exterior);
// Street and neighboring buildings use the same 3D scene as the office.
const asphalt=mat('#3e484d'), curb=mat('#a6a092'), linePaint=mat('#f5f2e5');
const lanePaint=mat('#c9a96a'), sidewalk=mat('#cdc5b4'), tileEdge=mat('#b4ab9a');
const cityLawn=mat('#829074'), bark=mat('#6b5340');
for(let i=0;i<11;i++){
 const x=(i-5)*2.25;
 for(let lane=0;lane<3;lane++){
  building(x,-.055,4.43+lane*1.17,2.252,.18,1.172,asphalt);
 }
 for(const z of [3.46,7.75]){
  building(x,.048,z,2.252,.18,1.15,curb);
  building(x,.149,z,2.225,.045,1.06,i%2?sidewalk:tileEdge);
 }
 if(Math.abs(x-1.08)>1.9)building(x,.043,5.60,.98,.014,.055,lanePaint);
}
for(let i=0;i<7;i++){
 building(1.08,.047,4.12+i*.487,2.02,.018,.245,linePaint);
}
for(const x of [-8.93,8.93]){
 for(const z of [-.2,-4.0])building(x,.034,z,6.6,.19,3.78,cityLawn);
 for(const sx of [-1,1]){
  const xTree=x+sx*1.9;
  building(xTree,.42,2.9,.17,.64,.17,bark);
  oval(xTree,.96,2.9,.40,.57,.41,cityLawn,exterior);
 }
}

function house(x,z,bodyColor,roofColor){
 const wall=mat(bodyColor), shingles=mat(roofColor);
 building(x,.21,z,3.75,.17,3.34,paving);
 building(x,1.24,z,3.44,1.94,2.92,wall);
 const gable=new T.Shape();
 gable.moveTo(-1.78,0);gable.lineTo(1.78,0);gable.lineTo(0,1.02);gable.closePath();
 mesh(new T.ExtrudeGeometry(gable,{depth:3,bevelEnabled:false}),shingles,x,2.21,z-1.5,exterior);
 for(const side of [-1,1]){
  const pitch=building(x+side*.89,2.73,z,2.14,.085,3.25,shingles);
  pitch.rotation.z=-side*.52;
 }
 building(x-.59,2.91,z-.45,.34,.77,.39,wall);
 building(x+.14,.81,z+1.48,.62,1.04,.075,cedar);
 for(const offset of [-1.08,1.08]){
  building(x+offset,1.39,z+1.49,.68,.64,.08,concrete);
  building(x+offset,1.39,z+1.54,.54,.49,.04,glass);
 }
 building(x+.14,.17,z+1.9,.87,.08,.9,sidewalk);
}
house(-7.75,1.02,'#c9a686','#864f47');
house(7.63,1.08,'#bac2a4','#536065');
house(10.55,-2.97,'#d7c39d','#8c6750');

function officeTower(x,z,w,h,d,cladding,glazing,cap){
 const shell=mat(cladding), window=mat(glazing), crown=mat(cap);
 building(x,.12,z,w+.32,.24,d+.30,sidewalk);
 building(x,h*.5+.16,z,w,h,d,shell);
 building(x,h+.19,z,w+.17,.19,d+.16,crown);
 building(x+w*.14,h+.43,z-.18,w*.38,.38,d*.47,shell);
 const count=Math.floor((h-1.18)/.92);
 for(let i=0;i<count;i++){
  const y=1.52+i*.92;
  building(x,y,z+d/2+.035,w-.34,.57,.078,window);
  building(x+w/2+.038,y,z,.086,.57,d-.30,window);
  building(x-w/2-.038,y,z,.086,.57,d-.30,window);
  for(const j of [-1,0,1]){
   building(x+j*w*.212,y,z+d/2+.086,.042,.59,.027,crown);
  }
 }
 building(x,.78,z+d/2+.06,w*.42,1.22,.08,window);
}
officeTower(-8.12,-5.89,4.45,15.5,4.12,'#aab4a9','#4b6872','#667571');
officeTower(-.5,-8.2,5.24,18.15,4.75,'#a8b7c2','#476477','#586e7c');
officeTower(7.9,-6.78,4.65,16.7,4.45,'#c0b2a1','#667c7c','#7e7771');
for(const x of [-6.43,6.41]){
 building(x,1.25,3.53,.087,2.23,.087,frame);
 building(x,2.33,3.78,.085,.085,.55,frame);
 building(x,2.23,4.02,.20,.10,.32,light);
}

building(0,.04,0,12.65,.2,7.6,fascia);
building(0,.17,0,12.48,.11,7.4,lawn);
building(0,.24,.33,11.72,.15,6.35,paving);
for(let row=0;row<3;row++)for(let col=0;col<15;col++){
 building((col-7)*.72,.325,2.8+row*.31,.69,.018,.28,concrete);
}
const mainWidth=10.9;
const levels=Array.from({length:5},(_,i)=>1.62+i*2.65);
const belt=mat('#637976'), warmLed=mat('#ffdd9a','#d88a27');
for(const y of levels){
 building(0,y,-2.57,mainWidth,2.6,.18,concrete);
 building(0,y+1.31,0,mainWidth+.28,.21,5.55,fascia);
 building(0,y-1.23,0,mainWidth+.24,.16,5.55,concrete);
 building(0,y+1.22,2.79,mainWidth+.18,.07,.055,warmLed);
 for(const side of [-1,1]){
  const wallX=side*(mainWidth/2-.08);
  building(wallX,y,0,.16,2.6,5.24,concrete);
  building(wallX,y,2.69,.17,2.6,.21,fascia);
  for(const z of [-1.55,.1,1.65]){
   building(wallX+side*.10,y+.14,z,.10,1.68,1.29,frame);
   building(wallX+side*.165,y+.14,z,.035,1.49,1.13,glass);
   building(wallX+side*.20,y+.14,z-.14,.026,1.53,.045,frame);
  }
  if(y>levels[1])building(side*4.76,y-.93,2.67,1.10,.33,.10,belt);
 }
 building(0,y-1.08,2.7,mainWidth-.08,.10,.23,cedar);
 building(0,y+1.15,2.7,mainWidth-.08,.11,.23,frame);
 for(const x of [-3.75,3.75])building(x,y,2.69,.072,2.22,.13,frame);
}
building(0,13.65,0,mainWidth+.42,.18,5.68,roof);
building(-2.43,13.88,-1.27,1.25,.26,1.14,frame);
building(-2.43,14.05,-1.27,1.34,.09,1.23,roof);

// Raised lettering is built into the façade so it is readable in either renderer.
building(0,14.03,2.52,4.65,.88,.25,fascia);
building(0,13.63,2.66,4.45,.045,.055,warmLed);
const pixels={
 A:['01110','11011','11011','11111','11011','11011','11011'],
 B:['11110','11011','11011','11110','11011','11011','11110'],
 S:['01111','11000','11000','01110','00011','00011','11110'],
 J:['00111','00011','00011','00011','11011','11011','01110'],
 r:['0000','0000','1011','1100','1100','1100','1100'],
 '.':['00','00','00','00','00','11','11']
};
const signText='ABS Jr.';
const pitchLed=.101;
const signWidth=Array.from(signText,c=>c===' '?3:pixels[c][0].length+1).reduce((a,b)=>a+b);
let letterX=-signWidth*pitchLed/2;
for(const char of signText){
 if(char===' '){letterX+=3*pitchLed;continue;}
 const glyph=pixels[char];
 for(const [row,line] of glyph.entries())for(const [col,on] of Array.from(line).entries()){
  if(on==='1')building(letterX+col*pitchLed,14.03+(3-row)*pitchLed,2.666,.089,.089,.034,warmLed);
 }
 letterX+=(glyph[0].length+1)*pitchLed;
}
for(const x of [-5.9,5.9]){
 building(x,.49,2.88,.69,.47,.66,fascia);
 for(let i=0;i<5;i++){
  const angle=i*2.4;
  const leaf=oval(x+.24*Math.cos(angle),.94+.08*(i%3),2.88+.23*Math.sin(angle),
    .18,.34,.15,i%2?lawn:mat('#527850'),exterior);
  leaf.rotation.z=.26*Math.sin(angle);
 }
}

// The room opens as a cutaway, with its rear and left walls intact.
const plaster=mat('#cfccb7'), interiorTrim=mat('#53665a');
const backWall=-4.89;
box(0,2.18,-2.78,5.84,3.73,.13,plaster);
box(0,4.08,-2.73,5.9,.08,.19,interiorTrim);
for(const x of [-2.91,2.91])box(x,2.18,-2.69,.12,3.73,.12,interiorTrim);
box(0,2.10,backWall,roomWidth,3.65,.18,plaster);
box(-10.23,2.10,-1.81,.17,3.65,6.16,plaster);
box(0,.44,backWall+.13,roomWidth-.16,.22,.12,interiorTrim);
box(-10.12,.44,-1.81,.10,.22,6.16,interiorTrim);
box(2.94,1.34,backWall+.14,1.37,2.04,.09,interiorTrim);
box(2.94,1.34,backWall+.20,1.19,1.88,.06,wood);
box(3.36,1.22,backWall+.26,.058,.29,.07,light);

// Desk islands flank a central aisle, with shared rooms along the back wall.
const deskRug=mat('#536c60'),upholstery=mat('#738c7d'),cushion=mat('#ded0ad');
const cabinet=mat('#786453'),paper=mat('#e8dec8'),panel=mat('#9eb3a5');
function workstation(x,z,accent){
 box(x,.33,z,2.72,.025,2.58,deskRug);
 box(x,1.40,z,2.11,.13,1.10,wood);
 box(x,1.25,z+.45,2.02,.19,.15,edge);
 for(const dx of [-.88,.88])for(const dz of [-.42,.42]){
  box(x+dx,.84,z+dz,.12,1.05,.12,iron);
 }
 box(x,1.53,z-.19,.40,.09,.23,iron);
 box(x,1.71,z-.24,.09,.28,.09,iron);
 box(x,1.98,z-.24,.95,.51,.095,iron);
 box(x,1.98,z-.298,.83,.39,.033,black);
 box(x,1.49,z+.22,.58,.035,.19,iron);
 box(x+.46,1.49,z+.24,.15,.035,.19,iron);
 box(x-.73,1.48,z+.22,.28,.033,.29,paper);
 box(x-.72,1.515,z+.22,.23,.038,.25,accent);
 cyl(x+.72,1.56,z-.13,.071,.071,.19,accent);
 box(x,.78,z-.93,.55,.13,.53,iron);
 box(x,.99,z-1.14,.57,.52,.14,upholstery);
 cyl(x,.55,z-.93,.058,.08,.35,iron);
 for(const dx of [-.21,.21])box(x+dx,.37,z-.93,.26,.085,.13,iron);
}
for(const z of [0.19,3.37]){
 for(const x of [-7.49,-4.34,4.25,7.41])workstation(x,z,x<0?panel:terracotta);
}
for(const x of [-8.98,8.92]){
 box(x,1.16,-.23,.09,1.67,4.06,interiorTrim);
 box(x,1.99,-.23,.15,.06,4.13,wood);
 for(const z of [-2.18,1.73])box(x,1.15,z,.14,1.68,.12,iron);
}

function sofa(x,z){
 box(x,.35,z,3.95,.042,2.45,deskRug);
 box(x,.69,z,3.37,.63,.93,upholstery);
 box(x,1.10,z-.39,3.31,.70,.22,upholstery);
 for(const dx of [-1.59,1.59])box(x+dx,.91,z,.22,.45,.96,upholstery);
 for(const dx of [-1.02,0,1.02])box(x+dx,1.015,z+.06,.94,.135,.66,cushion);
}
sofa(-6.67,-3.78);
box(-6.67,.76,-2.31,1.85,.12,.67,wood);
for(const dx of [-.75,.75])box(-6.67+dx,.52,-2.31,.08,.43,.52,iron);
box(-6.85,.85,-2.36,.40,.07,.28,paper);
cyl(-6.15,.89,-2.27,.092,.072,.15,terracotta);

box(6.68,.34,-3.44,5.12,.025,2.33,deskRug);
box(6.68,1.18,-3.38,3.22,.16,1.02,wood);
for(const dx of [-1.36,1.36])box(6.68+dx,.75,-3.38,.15,.72,.70,iron);
for(const x of [5.53,6.68,7.83])for(const z of [-4.25,-2.49]){
 const side=Math.sign(z+3.38);
 box(x,.74,z,.53,.14,.46,iron);
 box(x,.95,z+side*.19,.54,.51,.13,upholstery);
 cyl(x,.53,z,.068,.081,.38,iron);
}
for(const x of [5.87,7.31])box(x,1.28,-3.40,.41,.05,.29,paper);
box(6.68,1.30,-3.41,.36,.08,.23,black);

for(const x of [-2.72,.90]){
 box(x,.84,-4.48,1.36,1.02,.68,cabinet);
 for(const y of [.59,.88,1.16])box(x,y,-4.124,1.22,.23,.051,wood);
 box(x+.35,1.47,-4.42,.44,.20,.37,iron);
 box(x+.35,1.54,-4.216,.31,.047,.04,black);
}
for(const x of [-9.57,9.56])for(const z of [-4.03,4.43]){
 cyl(x,.50,z,.28,.22,.39,terracotta);
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5;
  const leaf=oval(x+.18*Math.cos(angle),.87+(i%2)*.10,z+.18*Math.sin(angle),
   .15,.38,.13,upholstery);
  leaf.rotation.z=.25*Math.cos(angle);
 }
}
for(const side of [-1,1]){
 const x=side*10.16;
 box(x,1.16,3.58,.075,.075,3.23,interiorTrim);
 for(const z of [2.03,3.57,5.14])box(x,.73,z,.085,.89,.085,interiorTrim);
}
for(const x of [-5.4,5.4]){
 box(x,1.16,5.38,7.02,.075,.075,interiorTrim);
 for(const dx of [-3.41,0,3.41])box(x+dx,.73,5.38,.085,.89,.085,interiorTrim);
}
const blueShell=mat('#a7ccff');
const blueGlow=mat('#7be4ff','#267dff');
const blueBadge=mat('#3b79ae');
const lowerOffice=scene.clone();
const radarMonitor=lowerOffice.getObjectByName('radar-monitor');
radarMonitor.remove(...radarMonitor.children.slice(2));
radarMonitor.children[0].material=mat('#386c8c');
radarMonitor.children[1].material=mat('#152f44');
for(const part of lowerOffice.children.slice(robotPartsStart,robotPartsEnd)){
 part.traverse(object=>{
  if(!object.isMesh)return;
  if(object.material===mint)object.material=blueShell;
  if(object.material===green)object.material=blueGlow;
  if(object.material.color.getHexString()==='3da887')object.material=blueBadge;
 });
}
lowerOffice.children[robotPartsEnd].color.setHex(0x48a1ff);
lowerOffice.background=new T.Color('#e8eef6');
const slate=mat('#203650'), steel=mat('#476583'), coolWall=mat('#95acc4'), coldLight=mat('#78cbff','#235d90');
const bluePalette=new Map([
 [wood,steel],[edge,slate],[plaster,coolWall],[interiorTrim,slate],
 [deskRug,mat('#274665')],[upholstery,mat('#587d9a')],[cushion,mat('#b5dbe5')],
 [cabinet,mat('#314765')],[panel,mat('#8cb0c6')]
]);
for(const [i,board] of boards.entries())bluePalette.set(board,mat(i%2?'#576a84':'#485d77'));
lowerOffice.traverse(object=>{
 if(object.isMesh && bluePalette.has(object.material))object.material=bluePalette.get(object.material);
});
box(-.5,2.77,-2.68,3.24,1.63,.16,slate,lowerOffice);
box(-.5,2.77,-2.57,3.06,1.46,.04,black,lowerOffice);
box(-.5,3.43,-2.525,2.85,.04,.02,coldLight,lowerOffice);
for(const x of [-1.68,-1.43,-1.18]){
 box(x,3.18,-2.525,.11,.08,.03,blueGlow,lowerOffice);
}
for(const x of [-2.8,2.83]){
 box(x,.43,2.56,.48,.035,.045,coldLight,lowerOffice);
}

const floors=[
 {number:1,room:lowerOffice,base:.45,accent:blueGlow},
 {number:2,room:scene,base:3.1,accent:green}
];
for(const floor of floors){
 const display=new T.Group();
 display.position.set(-.49,floor.base,.04);
 display.scale.set(.46,.49,.45);
 for(const object of floor.room.children){
  if(object.isMesh || object.isGroup)display.add(object.clone());
 }
 const front=new T.Group();
 front.add(display);
 box(4.75,floor.base+1.08,2.58,1.31,2.05,.21,fascia,front);
 box(4.75,floor.base+1.05,2.72,1.09,1.85,.12,cedar,front);
 box(5.05,floor.base+1.04,2.81,.08,.32,.12,gold,front);
 box(4.75,floor.base+1.98,2.81,1.05,.13,.12,floor.accent,front);
 box(3.97,floor.base+1.14,2.62,.08,2.22,.12,frame,front);
 exterior.add(front);
 front.userData.floor=floor;
 floor.marker=new T.Vector3(4.75,floor.base+1.4,2.88);
}
const views={
 building:{start:[.28,.30,1],target:7.52,span:11.25,bound:12.75},
 office:{start:[.40,.57,1],target:1.82,span:7.55,bound:11.90}
};
let mode='building';
let activeFloor=floors[1],transition=null;
let monitorProgress=0,monitorTransition=null;
const monitorTarget=new T.Vector3();
function focusMonitor(enter){
 if(!isBlueRoom() || transition || monitorTransition)return;
 setRadar(false);
 monitorTransition={from:monitorProgress,to:enter?1:0,start:null};
 monitorActions.hidden=true;
 controls.hidden=true;
 exit.hidden=true;
 view.style.pointerEvents='none';
}
const refreshInterval=4*60*60*1000;
const trendsUrl='https://trends.google.com/trending?geo=BR&hl=pt-BR&hours=168';
const productTerms=/\b(?:celular|smartphone|iphone|ipad|macbook|notebook|tablet|smartwatch|fone|airpods|ps5|playstation|xbox|switch 2|placa de video|air fryer|geladeira|lavadora|aspirador|purificador|tenis|perfume|protetor solar|creatina|whey|ar condicionado|ventilador|kindle|televisao|smart tv|tv oled|tv qled|camera digital|console sony|panetone|chocotone|fiat argo|utv)\b/;
const unrelatedTerms=/\b(?:status|xbox live|apple tv|tv globo|samsung electronics|claro tv|apresentador de televisao|tenis clube)\b/;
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
 trendMessage(snapshot.items.length?'':'Nenhum produto em alta no recorte atual.');
 for(const [i,item] of snapshot.items.entries()){
  const row=document.createElement('li'),label=document.createElement('span'),volume=document.createElement('span');
  label.className='radar-title';label.textContent=item.title;
  volume.className='radar-volume';volume.textContent=item.volume;
  row.append(label,volume);radarRanking.append(row);
  const miniRow=document.createElement('span'),index=document.createElement('span');
  miniRow.className='monitor-row';index.textContent=String(i+1).padStart(2,'0');
  miniRow.append(index,label.cloneNode(true),volume.cloneNode(true));monitorRanking.append(miniRow);
 }
}
async function readFeed(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(trendsUrl,{signal:controller.signal,credentials:'omit'});
  if(!response.ok)throw new Error('Consulta indisponível');
  return await response.text();
 }finally{clearTimeout(timeout)}
}
function rankProducts(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const script=Array.from(doc.scripts).find(node=>/AF_initDataCallback\(\{key: 'ds:0'/.test(node.textContent));
 const match=script?.textContent.match(/AF_initDataCallback\(\{key: 'ds:0', hash: '[^']+', data:(.*), sideChannel: /s);
 if(!match)throw new Error('Dados de tendências indisponíveis');
 const rows=JSON.parse(match[1])[1];
 if(!Array.isArray(rows) || rows.length===0)throw new Error('Dados de tendências inválidos');
 const found=new Map(),format=new Intl.NumberFormat('pt-BR');
 for(const [title,,,,,,score] of rows){
  if(typeof title!=='string' || !Number.isFinite(score) || score<=0)continue;
  const key=title.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/-/g,' ');
  if(!productTerms.test(key) || unrelatedTerms.test(key) || (found.get(key)?.score??0)>=score)continue;
  found.set(key,{title,score,volume:format.format(score)+'+'});
 }
 return [...found.values()].sort((a,b)=>b.score-a.score || a.title.localeCompare(b.title,'pt-BR')).slice(0,10);
}
async function updateTrends(){
 if(!isBlueRoom())return;
 clearTimeout(trendTimer);
 if(cachedTrends)displayTrends(cachedTrends);
 if(!cachedTrends || Date.now()-cachedTrends.time>=refreshInterval){
  if(!cachedTrends)trendMessage('Consultando o Google Trends Brasil…');
  trendRequest??=readFeed().then(rankProducts).then(items=>({time:Date.now(),items}))
   .finally(()=>trendRequest=null);
  try{
   cachedTrends=await trendRequest;
   displayTrends(cachedTrends);
   try{localStorage.setItem('office-blue-trends-week-v1',JSON.stringify(cachedTrends));}catch{}
  }catch{
   trendMessage(cachedTrends?'Consulta indisponível. Exibindo a última leitura.':'Consulta automática indisponível neste site. Abra o Google Trends pelo link do painel.');
  }
 }
 const remaining=cachedTrends?cachedTrends.time+refreshInterval-Date.now():0;
 if(isBlueRoom()){
  clearTimeout(trendTimer);
  trendTimer=setTimeout(updateTrends,remaining>0?remaining:refreshInterval);
 }
}
try{
 const saved=JSON.parse(localStorage.getItem('office-blue-trends-week-v1'));
 if(Number.isFinite(saved?.time) && Array.isArray(saved.items))cachedTrends=saved;
}catch{}
radarOpen.onclick=()=>{if(monitorProgress===0)focusMonitor(true)};
openRanking.onclick=()=>{if(monitorProgress===1)setRadar(true)};
document.querySelector('#leave-monitor').onclick=()=>focusMonitor(false);
document.querySelector('#radar-close').onclick=()=>{
 setRadar(false);
 positionRadarMonitor();
 openRanking.focus({preventScroll:true});
};
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let [yaw,pitch,zoom]=views.building.start;
function layout(){
 const w=innerWidth,h=innerHeight,aspect=w/h;
 const preset=views[mode],span=Math.max(preset.span,preset.bound/aspect);
 renderer.setSize(w,h);
 Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});
 camera.updateProjectionMatrix();
}
const view=renderer.domElement,pointers=new Map();
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const scale=factor=>zoom=clamp(zoom*factor,.65,2.5);
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
const ray=new T.Raycaster(), point=new T.Vector2();
const projectedMarker=new T.Vector3();
function hitOffice(x,y){
 point.set(x,y);ray.setFromCamera(point,camera);
 const [hit]=ray.intersectObjects(exterior.children,true);
 let object=hit?.object;
 while(object){
  if(object.userData.floor)return object.userData.floor;
  object=object.parent;
 }
 return null;
}
function enterOffice(floor){
 if(transition || mode!=='building')return;
 activeFloor=floor;
 if(motionPreference.matches){switchView('office');return;}
 transition={from:[yaw,pitch,zoom],start:null};
 entries.forEach(button=>button.hidden=true);
 controls.inert=true;
 view.style.pointerEvents='none';
}
function switchView(next){
 mode=next;
 monitorProgress=0;
 monitorTransition=null;
 const inside=mode==='office';
 const blue=inside && activeFloor.number===1;
 document.body.toggleAttribute('data-blue',blue);
 setRadar(false);
 radarOpen.hidden=true;
 clearTimeout(trendTimer);
 if(blue && !transition)updateTrends();
 [yaw,pitch,zoom]=views[mode].start;
 title.textContent=inside?'Escritório · '+activeFloor.number+'º andar':'Escritório virtual';
 gestures.textContent=inside?'Arraste para girar · Pinça para aproximar':'Toque em um escritório para entrar';
 entries.forEach(button=>button.hidden=true);
 exit.hidden=!inside;
 layout();
}
switchView('building');addEventListener('resize',layout);
let tap=null;
view.addEventListener('pointerdown',e=>{
 view.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 tap=pointers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
});
view.addEventListener('pointermove',e=>{
 const last=pointers.get(e.pointerId);if(!last)return;
 const old=pointers.size===2?distance():0;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null;
 if(old>0)scale(distance()/old);
 if(pointers.size===1 && !tap){
  yaw-=(e.clientX-last.x)*.008;
  if(mode==='office')yaw=clamp(yaw,.02,1.44);
  pitch=clamp(pitch+(e.clientY-last.y)*.007,.07,1.44);
 }
});
view.addEventListener('pointerup',e=>{
 if(mode==='building' && tap?.id===e.pointerId){
  const floor=hitOffice(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
  if(floor)enterOffice(floor);
 }
 pointers.delete(e.pointerId);tap=null;
});
for(const event of ['pointercancel','lostpointercapture'])view.addEventListener(event,e=>{pointers.delete(e.pointerId);tap=null});
view.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0012))},{passive:false});
entries.forEach((button,i)=>button.onclick=()=>enterOffice(floors[i]));
exit.onclick=()=>switchView('building');
document.querySelector('#mais').onclick=()=>scale(1.25);
document.querySelector('#menos').onclick=()=>scale(.8);
document.querySelector('#reset').onclick=()=>{[yaw,pitch,zoom]=views[mode].start};
function createSoftwareRenderer(){
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return null;
 const direction=new T.Vector3(-.4,.8,.5).normalize();
 const eye=new T.Vector3();
 const normal=new T.Vector3();
 const edge=new T.Vector3();
 const color=new T.Color();
 const sceneMeshes=new WeakMap();
 let previousScene;
 let previousView='';
 return {
  software:true,domElement:canvas,shadowMap:{},setPixelRatio(){},
  setSize(width,height){canvas.width=width;canvas.height=height;previousView=''},
  getContext(){return {isContextLost:()=>false}},
  setAnimationLoop(frame){const loop=time=>{frame(time);requestAnimationFrame(loop)};requestAnimationFrame(loop)},
  render(scene,camera){
   const viewKey=[...camera.position.toArray(),camera.zoom].join('/');
   if(scene===previousScene && viewKey===previousView)return;
   previousScene=scene;
   previousView=viewKey;
   camera.updateMatrixWorld();
   scene.updateMatrixWorld();
   camera.getWorldDirection(eye).negate();
   let meshes=sceneMeshes.get(scene);
   if(!meshes){
    meshes=[];
    scene.traverse(mesh=>{
     if(!mesh.isMesh)return;
     const {index,attributes}=mesh.geometry;
     const vertices=Array.from({length:attributes.position.count},(_,i)=>
      new T.Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(mesh.matrixWorld));
     const faces=[];
     for(let i=0;i<(index?.count??vertices.length);i+=3){
      const ids=[i,i+1,i+2].map(j=>index?index.getX(j):j);
      const [a,b,c]=ids.map(j=>vertices[j]);
      normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
      if(normal.lengthSq()===0)continue;
      color.copy(mesh.material.color)
       .multiplyScalar(.68+.55*Math.max(0,normal.dot(direction)));
      color.r+=mesh.material.emissive.r*.26;
      color.g+=mesh.material.emissive.g*.26;
      color.b+=mesh.material.emissive.b*.26;
      faces.push({ids,normal:normal.clone(),fill:color.getStyle()});
     }
     meshes.push({vertices,faces});
    });
    sceneMeshes.set(scene,meshes);
   }
   const triangles=[];
   const halfWidth=canvas.width/2,halfHeight=canvas.height/2;
   for(const {vertices,faces} of meshes){
    const projected=vertices.map(vertex=>vertex.clone().project(camera));
    for(const face of faces){
     if(face.normal.dot(eye)<=0)continue;
     const [a,b,c]=face.ids.map(i=>projected[i]);
     triangles.push({a,b,c,depth:a.z+b.z+c.z,fill:face.fill});
    }
   }
   triangles.sort((a,b)=>b.depth-a.depth);
   ctx.fillStyle=scene.background.getStyle();
   ctx.fillRect(0,0,canvas.width,canvas.height);
   for(const {a,b,c,fill} of triangles){
    ctx.beginPath();
    ctx.moveTo((a.x+1)*halfWidth,(1-a.y)*halfHeight);
    ctx.lineTo((b.x+1)*halfWidth,(1-b.y)*halfHeight);
    ctx.lineTo((c.x+1)*halfWidth,(1-c.y)*halfHeight);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
   }
  }
 };
}
const radarCorners=[
 new T.Vector3(-.793,.718,.071),
 new T.Vector3(.793,.718,.071),
 new T.Vector3(-.793,-.740,.071)
];
const cornerProjection=radarCorners.map(()=>new T.Vector3());
function positionRadarMonitor(){
 if(!isBlueRoom() || transition || !radar.hidden || !ready){
  radarOpen.hidden=true;
  return;
 }
 for(const [i,corner] of radarCorners.entries()){
  radarMonitor.localToWorld(cornerProjection[i].copy(corner)).project(camera);
 }
 const [a,b,c]=cornerProjection;
 const dx=(b.x-a.x)*innerWidth/2,dy=(a.y-b.y)*innerHeight/2;
 const sx=(c.x-a.x)*innerWidth/2,sy=(a.y-c.y)*innerHeight/2;
 radarOpen.hidden=dx*sy-dy*sx<200 || b.x< -1 || a.x>1 || a.y< -1 || c.y>1;
 if(!radarOpen.hidden){
  const left=(a.x+1)*innerWidth/2,top=(1-a.y)*innerHeight/2;
  radarOpen.style.transform='matrix('+[dx/300,dy/300,sx/272,sy/272,left,top].join(',')+')';
 }
}
const focus=new T.Vector3();
const doorway=new T.Vector3();
const smooth=t=>t*t*(3-2*t);
renderer.setAnimationLoop(ms=>{
 focus.set(0,views[mode].target,mode==='building'?1:.45);
 if(mode==='office' && activeFloor.number===1 && !radar.hidden && innerWidth>750)focus.x=1.95;
 if(transition){
  transition.start??=ms;
  const elapsed=ms-transition.start;
  if(elapsed>=540 && mode==='building'){
   switchView('office');
   exit.hidden=true;
  }
  if(mode==='building'){
   const t=smooth(clamp(elapsed/540,0,1));
   const [fromYaw,fromPitch,fromZoom]=transition.from;
   yaw=fromYaw+Math.atan2(Math.sin(-fromYaw),Math.cos(-fromYaw))*t;
   pitch=T.MathUtils.lerp(fromPitch,.10,t);
   zoom=T.MathUtils.lerp(fromZoom,3.8,t);
   doorway.copy(activeFloor.marker);doorway.y-=.25;
   focus.lerp(doorway,t);
   view.style.opacity=1-smooth(clamp((elapsed-355)/185,0,1));
  }else{
   const t=smooth(clamp((elapsed-540)/360,0,1));
   zoom=T.MathUtils.lerp(1.35,1,t);
   view.style.opacity=t;
   if(t===1){
    transition=null;
    controls.inert=false;
    view.style.pointerEvents='';
    exit.hidden=false;
    if(activeFloor.number===1)updateTrends();
    exit.focus({preventScroll:true});
   }
  }
 }
 if(monitorTransition){
  monitorTransition.start??=ms;
  const t=motionPreference.matches?1:clamp((ms-monitorTransition.start)/480,0,1);
  monitorProgress=T.MathUtils.lerp(monitorTransition.from,monitorTransition.to,smooth(t));
  if(t===1){
   monitorTransition=null;
   const closeUp=monitorProgress===1;
   monitorActions.hidden=!closeUp;
   controls.hidden=closeUp;
   exit.hidden=closeUp;
   view.style.pointerEvents=closeUp?'none':'';
   radarOpen.setAttribute('aria-disabled',String(closeUp));
   if(closeUp)openRanking.focus({preventScroll:true});
  }
 }
 const p=monitorProgress;
 const cameraYaw=T.MathUtils.lerp(yaw,radarMonitor.rotation.y,p);
 const cameraPitch=T.MathUtils.lerp(pitch,.05,p);
 const closeZoom=Math.min(camera.right*2*.74/1.586,camera.top*2*.60/1.458);
 const cameraZoom=T.MathUtils.lerp(zoom,closeZoom,p);
 if(p>0)focus.lerp(radarMonitor.localToWorld(monitorTarget.set(0,0,.071)),p);
 const cp=Math.cos(cameraPitch),distance=mode==='building'?38:16;
 camera.position.set(focus.x+distance*Math.sin(cameraYaw)*cp,focus.y+distance*Math.sin(cameraPitch),focus.z+distance*Math.cos(cameraYaw)*cp);
 camera.lookAt(focus);camera.updateMatrixWorld();
 if(camera.zoom!==cameraZoom){camera.zoom=cameraZoom;camera.updateProjectionMatrix()}
 if(mode==='office' && activeFloor.number===2 && !renderer.software && !motionPreference.matches){
  head.rotation.y=.075*Math.sin(ms*.0011);
  const blink=(ms%3900)/170;
  for(const eye of eyes)eye.scale.y=.133*(blink<1?1-.92*Math.sin(Math.PI*blink):1);
 }
 if(renderer.getContext().isContextLost())return;
 renderer.render(mode==='building'?exterior:activeFloor.room,camera);
 if(!ready){showScene(true);exit.hidden=mode!=='office';}
 positionRadarMonitor();
 if(mode==='building' && !transition){
  for(const [i,floor] of floors.entries()){
   projectedMarker.copy(floor.marker).project(camera);
   const {x,y}=projectedMarker;
   const button=entries[i];
   button.hidden=Math.cos(yaw)<.46 || Math.abs(x)>.98 || Math.abs(y)>.9;
   if(!button.hidden){
    const margin=innerWidth<=750?44:94;
    button.style.left=clamp((x+1)*innerWidth/2,margin,innerWidth-margin)+'px';
    button.style.top=clamp((1-y)*innerHeight/2,108,innerHeight-105)+'px';
   }
  }
 }
});
})();

