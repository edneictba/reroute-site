import * as THREE from './vendor/three.module.js';
gsap.registerPlugin(ScrollTrigger);
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mobile=matchMedia('(max-width:700px)').matches;
/* Alternativa estática: sem WebGL (ou se a cena falhar) a abertura mostra as capturas reais em CSS (.hero-fallback) e o canvas some */
const webglOK=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}})();
function activateFallback(reason){document.documentElement.classList.add('no-webgl');const c=document.querySelector('canvas');if(c)c.style.display='none';if(reason)console.warn('REROUTE: abertura 3D indisponível; usando alternativa estática.',reason)}
if(!webglOK){activateFallback()}else{try{
document.querySelector('canvas')?.addEventListener('webglcontextlost',e=>{e.preventDefault();activateFallback('contexto WebGL perdido')});
const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.25),2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();
// Same finish tokens as the CSS phone frames; no second palette in the 3D scene.
const finishStyle=getComputedStyle(document.documentElement);
const finishValue=name=>{const value=finishStyle.getPropertyValue('--rr-phone-'+name).trim();if(!value)throw new Error('Phone finish token missing: '+name);return value};
const finishNumber=name=>{const value=parseFloat(finishValue(name));if(!Number.isFinite(value))throw new Error('Invalid phone finish token: '+name);return value};
const phoneFinish={metal:finishValue('metal'),highlight:finishValue('highlight'),shadow:finishValue('shadow'),glow:finishValue('glow'),width:finishNumber('frame-width'),radius:finishNumber('radius'),referenceWidth:finishNumber('reference-width'),metalness:finishNumber('metalness'),roughness:finishNumber('roughness'),clearcoat:finishNumber('clearcoat'),environment:finishNumber('env-intensity'),emissive:finishNumber('emissive'),glowOpacity:finishNumber('glow-opacity'),glowBlur:finishNumber('glow-blur'),glowSpread:finishNumber('glow-spread')};
scene.fog=new THREE.FogExp2(0x020617,.018);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);
camera.position.set(0,0,14);
scene.add(new THREE.HemisphereLight(0xadcfff,0x07121e,2));
for(const [color,x,y,power] of [[0x1687ff,-5,4,150],[0x22ee99,5,2,180],[0xffffff,1,5,45]]){
 const light=new THREE.PointLight(color,power,35);light.position.set(x,y,5);scene.add(light);
}
function roundedShape(width,height,radius){
 const s=new THREE.Shape(),x=-width/2,y=-height/2;
 s.moveTo(x+radius,y);s.lineTo(x+width-radius,y);s.quadraticCurveTo(x+width,y,x+width,y+radius);
 s.lineTo(x+width,y+height-radius);s.quadraticCurveTo(x+width,y+height,x+width-radius,y+height);
 s.lineTo(x+radius,y+height);s.quadraticCurveTo(x,y+height,x,y+height-radius);
 s.lineTo(x,y+radius);s.quadraticCurveTo(x,y,x+radius,y);return s;
}
const captureFiles=["01-destino.webp","02-deficit-e-acompanhamento.webp","03-trajeto.webp","04-minha-rota-conquista.webp","05-calorias-e-proteina.webp","06-hidratacao.webp","07-minhas-aplicacoes.png"];
const captureTextures=await Promise.all(captureFiles.map(file=>new THREE.TextureLoader().loadAsync("/assets/app-capturas/"+file)));
for(const texture of captureTextures){texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}
const rig=new THREE.Group();scene.add(rig);
const phones=[];
for(let i=0;i<3;i++){
 const phone=new THREE.Group();
 const geometry=new THREE.ExtrudeGeometry(roundedShape(2.05,4.25,.23),{depth:.16,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.045,bevelThickness:.045});
 const body=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x526278,metalness:.95,roughness:.23}));phone.add(body);
 const screen=new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(1.92,4.1,.19)),new THREE.MeshBasicMaterial({map:captureTextures[i],toneMapped:false}));const uv=screen.geometry.attributes.uv; for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)+.96)/1.92,(uv.getY(j)+2.05)/4.1); screen.position.z=.211;phone.add(screen);phone.userData.screen=screen;
 const lens=new THREE.Mesh(new THREE.CircleGeometry(.045,24),new THREE.MeshBasicMaterial({color:0x010309}));lens.position.set(0,1.9,.216);lens.visible=false;phone.add(lens);
 const key=new THREE.Mesh(new THREE.BoxGeometry(.045,.45,.065),new THREE.MeshStandardMaterial({color:0x719197,metalness:1,roughness:.2}));key.position.set(1.09,.6,.08);phone.add(key);
 phone.position.set((i-1)*2.3,Math.abs(i-1)*-.4,-Math.abs(i-1)*1.2);phone.rotation.set(.03,(i-1)*-.32,(i-1)*-.06);
 rig.add(phone);phones.push(phone);
}
rig.position.set(mobile?0:3,mobile?-2.4:0,0);rig.scale.setScalar(mobile?.67:1.28);
const points=new Float32Array(500*3);
for(let i=0;i<points.length;i++)points[i]=(Math.random()-.5)*45;
const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
const stars=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x66cddd,size:.025,transparent:true,opacity:.55}));scene.add(stars);
for(let i=0;i<3;i++){
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-16,-5+i,-8),new THREE.Vector3(-6,2+i,-9),new THREE.Vector3(5,-2+i,-8),new THREE.Vector3(16,6+i,-10)]);
 scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,100,.012,6,false),new THREE.MeshBasicMaterial({color:i===1?0x288df0:0x29b88d,transparent:true,opacity:.25})));
}
const lookTarget=new THREE.Vector3(0,0,0);
if(!reduced){
 gsap.utils.toArray('section>div').forEach(el=>gsap.from(el,{opacity:.15,y:45,scrollTrigger:{trigger:el,start:'top 90%',end:'top 55%',scrub:true}}));
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const animationStart=performance.now();
renderer.setAnimationLoop(()=>{
 if(document.hidden)return;
 const t=(performance.now()-animationStart)/1000;
 if(!reduced){stars.rotation.y=t*.007;phones.forEach((p,i)=>p.rotation.z=Math.sin(t*.5+i)*.018+(i-1)*-.06)}
 camera.lookAt(lookTarget);renderer.render(scene,camera);
});
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.14,'rgba(255,255,255,.35)');g.addColorStop(.5,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return new THREE.CanvasTexture(c);
}
const glow=glowTexture();
for(const [color,x,y,size] of [[0x078dff,-6,2,18],[0x19e697,6,-1,17]]){
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));
 halo.position.set(x,y,-7);halo.scale.set(size,size,1);scene.add(halo);
}
const navigation=new THREE.Group();scene.add(navigation);
for(let i=0;i<4;i++){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(5+i*.7,.008,6,180),new THREE.MeshBasicMaterial({color:i%2?0x28bfff:0x31e3ae,transparent:true,opacity:.18,depthWrite:false}));
 ring.rotation.x=1.15;ring.rotation.y=.35;ring.position.set(1,-2.7,-7-i*.35);navigation.add(ring);
}
const flightPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-12,-3,-6),new THREE.Vector3(-5,3,-7),new THREE.Vector3(3,-1,-5),new THREE.Vector3(10,5,-9)]);
scene.add(new THREE.Mesh(new THREE.TubeGeometry(flightPath,150,.022,8,false),new THREE.MeshBasicMaterial({color:0x67ffce,transparent:true,opacity:.6})));
const destination=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),new THREE.MeshBasicMaterial({color:0xbcffe7}));scene.add(destination);
const signal=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0x4fffc4,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));signal.scale.set(1.2,1.2,1);scene.add(signal);
const journey={progress:.1};
if(!reduced){
 gsap.to(journey,{progress:.95,ease:'none',scrollTrigger:{trigger:'main',start:'top top',end:'bottom bottom',scrub:1}});
 gsap.to(navigation.rotation,{z:1.2,y:.3,scrollTrigger:{trigger:'main',start:'top top',end:'bottom bottom',scrub:2}});
}

renderer.setAnimationLoop(()=>{
 if(document.hidden)return;
 const t=(performance.now()-animationStart)/1000;
 if(!reduced){stars.rotation.y=t*.012;stars.rotation.z=Math.sin(t*.05)*.035;phones.forEach(p=>p.rotation.z=0)}
 const position=flightPath.getPoint(journey.progress);destination.position.copy(position);signal.position.copy(position);
 camera.lookAt(lookTarget);renderer.render(scene,camera);
});

function applyCapture(phone,index){const screen=phone.userData.screen,texture=captureTextures[index];screen.material.map=texture;const ratio=texture.image.width/texture.image.height;const width=Math.min(1.92,4.1*ratio);screen.scale.set(width/1.92,(width/ratio)/4.1,1);screen.material.needsUpdate=true;}
phones.forEach((phone,i)=>applyCapture(phone,i));
if(!reduced){gsap.utils.toArray(".app-real-phone").forEach((el,i)=>gsap.fromTo(el,{rotateY:i%2?14:-14,y:55},{rotateY:0,y:-15,ease:"none",scrollTrigger:{trigger:el,start:"top 95%",end:"bottom 15%",scrub:1}}));}

phones.forEach((p,i)=>{p.visible=i===1;p.position.set(0,0,0);p.rotation.set(0,0,0);});applyCapture(phones[1],5);rig.position.set(mobile?0:3,mobile?-2.8:0,0);rig.scale.setScalar(mobile?.6:1.1);ScrollTrigger.create({trigger:"main>section:first-child",start:"top top",end:"bottom top",onUpdate:self=>{rig.visible=self.progress<.88;}});

/* Abertura e Destino compartilham o mesmo aparelho durante a transição.
   v2 (19/12/2026): modelo premium (titânio, vidro, botões), iluminação de estúdio, sombras de contato,
   entrada automática e transição contínua com aproximação de câmera. Mantém a API REROUTE_HERO_TRANSITION. */
try{
const hero=document.querySelector('main>section:first-child');
const destinationSection=document.querySelector('#app-tela-0');
const destinationFigure=destinationSection.querySelector('.app-real-phone');
const destinationImg=destinationFigure.querySelector('img');
destinationFigure.classList.add('continuous-destination','rr-phone-frame-awaiting');
const clamp01=v=>Math.min(1,Math.max(0,v));
const lerp=THREE.MathUtils.lerp;
const smooth=x=>{x=clamp01(x);return x*x*(3-2*x)};
const easeInOut=x=>{x=clamp01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
captureTextures.forEach(t=>{t.anisotropy=renderer.capabilities.getMaxAnisotropy()});

/* ---------- estúdio: caixas de luz refletidas no metal e no vidro ---------- */
const studio=new THREE.Scene();studio.background=new THREE.Color(0x020409);
const softbox=(w,h,color,k,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m)};
softbox(16,5,phoneFinish.highlight,7,0,8,3);        // principal, alto
softbox(4,12,phoneFinish.metal,6,-8,0,4);       // preenchimento esquerdo
softbox(3,11,0x7fffd8,3.4,8,1,-1);     // contraluz verde da marca
softbox(.35,13,phoneFinish.highlight,18,-4.6,0,6);  // reflexo suave champanhe
softbox(.35,13,phoneFinish.metal,13,5.6,0,5);
softbox(12,6,0x8aa0c0,.9,0,-1,10);     // frente suave
const generator=new THREE.PMREMGenerator(renderer);
const environment=generator.fromScene(studio,.03).texture;generator.dispose();

/* ---------- modelo do smartphone (unidades do modelo) ---------- */
const PW=2.0,PH=4.12,PR=PW*phoneFinish.radius/phoneFinish.referenceWidth,PD=.24,SCREEN_H=3.9,SCREEN_R=.2;
const rim=PW*phoneFinish.width/phoneFinish.referenceWidth;
const frameShape=(()=>{const s=roundedShape(PW-.05,PH-.05,PR);s.holes.push(roundedShape(PW-.05-2*rim,PH-.05-2*rim,PR-rim));return s})();
const frameGeo=new THREE.ExtrudeGeometry(frameShape,{depth:PD-.05,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:8,curveSegments:28});
frameGeo.translate(0,0,-(PD-.05)/2);
const backGeo=new THREE.ExtrudeGeometry(roundedShape(PW-.07,PH-.07,PR-.03),{depth:.02,bevelEnabled:false,curveSegments:28});
const glassGeo=new THREE.ShapeGeometry(roundedShape(PW-.10,PH-.10,PR-.07),28);
const capsule=(len,r)=>new THREE.CapsuleGeometry(r,len,6,12);
function streakTexture(){
 const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,64,256);
 g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.4,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,64,256);return new THREE.CanvasTexture(c);
}
const streakBase=streakTexture();
// A shared soft halo behind each model, not a filter on the background or screen.
const haloMargin=PW*phoneFinish.glowSpread/phoneFinish.referenceWidth;
const haloWidth=PW+2*haloMargin,haloHeight=PH+2*haloMargin;
const haloCanvas=document.createElement('canvas');haloCanvas.width=256;haloCanvas.height=Math.round(256*haloHeight/haloWidth);
const haloContext=haloCanvas.getContext('2d'),haloScale=256/haloWidth;
haloContext.strokeStyle=phoneFinish.glow;haloContext.shadowColor=phoneFinish.glow;
haloContext.shadowBlur=PW*phoneFinish.glowBlur/phoneFinish.referenceWidth*haloScale;
haloContext.lineWidth=rim*haloScale;haloContext.beginPath();
haloContext.roundRect(haloMargin*haloScale,haloMargin*haloScale,PW*haloScale,PH*haloScale,PR*haloScale);
haloContext.stroke();
const haloTexture=new THREE.CanvasTexture(haloCanvas);haloTexture.colorSpace=THREE.SRGBColorSpace;
function screenGeometry(sw,sh){
 const geo=new THREE.ShapeGeometry(roundedShape(sw,sh,SCREEN_R),28);
 const uv=geo.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)+sw/2)/sw,(uv.getY(j)+sh/2)/sh);
 return geo;
}
function model(textureIndex){
 const g=new THREE.Group(),mats=[],envMats=[];
 const reg=(m,base=1)=>{m.userData.base=base;mats.push(m);if(m.envMap)envMats.push(m);return m};
 const frameMat=reg(new THREE.MeshPhysicalMaterial({color:phoneFinish.metal,metalness:phoneFinish.metalness,roughness:phoneFinish.roughness,clearcoat:phoneFinish.clearcoat,clearcoatRoughness:.25,emissive:phoneFinish.metal,emissiveIntensity:phoneFinish.emissive,envMap:environment,envMapIntensity:phoneFinish.environment}));
 const backMat=reg(new THREE.MeshPhysicalMaterial({color:0x1b1c20,metalness:.3,roughness:.32,clearcoat:1,clearcoatRoughness:.1,envMap:environment,envMapIntensity:1.2}));
 const glassMat=reg(new THREE.MeshPhysicalMaterial({color:0x010102,roughness:.05,clearcoat:1,clearcoatRoughness:.03,envMap:environment,envMapIntensity:1.3}));
 const texture=captureTextures[textureIndex],ratio=texture.image.width/texture.image.height;
 const sw=Math.min(PW-.2,SCREEN_H*ratio),sh=sw/ratio;
 const screenMat=reg(new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 const streak=streakBase.clone();streak.needsUpdate=true;
 const sheenMat=reg(new THREE.MeshBasicMaterial({map:streak,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.3}),.3);
 g.add(new THREE.Mesh(frameGeo,frameMat));                                   // metal champanhe com chanfro
 const haloMat=reg(new THREE.MeshBasicMaterial({map:haloTexture,transparent:true,opacity:phoneFinish.glowOpacity,blending:THREE.AdditiveBlending,depthWrite:false}),phoneFinish.glowOpacity);
 const halo=new THREE.Mesh(new THREE.PlaneGeometry(haloWidth,haloHeight),haloMat);halo.position.z=-PD/2-.02;g.add(halo);
 const back=new THREE.Mesh(backGeo,backMat);back.position.z=-PD/2+.005;g.add(back);
 const glass=new THREE.Mesh(glassGeo,glassMat);glass.position.z=PD/2-.03;g.add(glass);   // vidro frontal preto
 const screen=new THREE.Mesh(screenGeometry(sw,sh),screenMat);screen.position.z=PD/2-.026;g.add(screen);   // captura real, máscara arredondada, sem esticar
 const sheen=new THREE.Mesh(screenGeometry(sw,sh),sheenMat);sheen.position.z=PD/2-.022;g.add(sheen);       // reflexo sobre o vidro
 const side=(x,y,len,r)=>{const b=new THREE.Mesh(capsule(len,r),frameMat);b.position.set(x,y,0);b.scale.set(.5,1,.85);g.add(b)};
 side(-PW/2-.002,1.45,.14,.035);side(-PW/2-.002,1.02,.30,.035);side(-PW/2-.002,.55,.30,.035);  // ação, volume + e -
 side(PW/2+.002,.95,.5,.035);                                                                    // liga/desliga
 const dark=new THREE.MeshBasicMaterial({color:0x040506});reg(dark);
 const port=new THREE.Mesh(new THREE.BoxGeometry(.3,.022,.08),dark);port.position.set(0,-PH/2-.004,0);g.add(port);
 for(const sx of[-1,1]){const grill=new THREE.Mesh(new THREE.BoxGeometry(.5,.016,.04),dark);grill.position.set(sx*.62,-PH/2-.003,0);g.add(grill)}
 // sombra de contato no "piso" do estúdio
 const shadowMat=new THREE.MeshBasicMaterial({map:glow,color:0x000000,transparent:true,opacity:.6,depthWrite:false});
 shadowMat.userData.base=.6;mats.push(shadowMat);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shadowMat);shadow.rotation.x=-Math.PI/2;g.userData.shadow=shadow;
 g.userData={...g.userData,mats,envMats,streak,shadow,frameMaterial:frameMat,phoneFinish};
 return g;
}
const stage=new THREE.Group();scene.add(stage);
const trio=[model(0),model(5),model(4)];      // Destino · Hidratação · Calorias e proteína
trio.forEach(p=>stage.add(p));
const floors=trio.map(p=>{const s=p.userData.shadow;scene.add(s);return s});
const poolMat=new THREE.MeshBasicMaterial({map:glow,color:0x2ad2c8,transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false});
const pool=new THREE.Mesh(new THREE.PlaneGeometry(1,1),poolMat);pool.rotation.x=-Math.PI/2;scene.add(pool);
const backlight=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0x1fa8d8,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false}));
backlight.position.z=-6;scene.add(backlight);
/* fade como um conjunto único: pré-passe de profundidade por aparelho (só a superfície mais próxima mistura com o fundo; sem moldura fantasma) */
const prepassMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
function ensurePrepass(p){
 if(p.userData.pre)return p.userData.pre;
 const pre=[],main=[],sheen=[];
 for(const c of [...p.children]){
  if(!c.isMesh||c===p.userData.shadow)continue;
  if(c.material&&c.material.blending===THREE.AdditiveBlending){sheen.push(c);continue}
  const q=new THREE.Mesh(c.geometry,prepassMat);q.position.copy(c.position);q.quaternion.copy(c.quaternion);q.scale.copy(c.scale);q.visible=false;p.add(q);pre.push(q);main.push(c);
 }
 return p.userData.pre={pre,main,sheen};
}
function setOpacity(p,a){for(const m of p.userData.mats){if(m===p.userData.shadow.material)continue;m.opacity=(m.userData.base??1)*a;const tr=a<.999||m.userData.base<1;if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true}}p.visible=a>.003;const g=ensurePrepass(p),on=a<.999;g.pre.forEach(q=>q.visible=on);if(!on){g.pre.forEach(q=>q.renderOrder=0);g.main.forEach(m=>m.renderOrder=0);g.sheen.forEach(m=>m.renderOrder=0)}}
function orderFade(){const arr=trio.filter(p=>p.userData.pre&&p.userData.pre.pre[0]&&p.userData.pre.pre[0].visible).sort((a,b)=>a.position.z-b.position.z);arr.forEach((p,r)=>{const g=p.userData.pre,b=10+r*10;g.pre.forEach(q=>q.renderOrder=b);g.main.forEach(m=>m.renderOrder=b+1);g.sheen.forEach(m=>m.renderOrder=b+2)})}

/* ---------- poses da abertura (relativas ao tamanho H do aparelho central) ---------- */
const poses=[
 {dx:.02,dy:-.04,h:.92,z:-.2,yaw:.32,pitch:-.07,roll:.0,delay:.25},
 {dx:-.20,dy:.07,h:1,z:1.4,yaw:.30,pitch:-.07,roll:0,delay:0},
 {dx:.25,dy:-.14,h:.85,z:-1.6,yaw:.28,pitch:-.07,roll:0,delay:.45}
];
const intro={progress:reduced||scrollY>4?1:0};
const entry=poses.map(()=>({v:reduced||scrollY>4?1:0,f:reduced||scrollY>4?1:0,landed:reduced||scrollY>4}));
if(!reduced&&scrollY<=4){
 entry.forEach((e,i)=>{
  gsap.to(e,{v:1,duration:2.6,delay:.3+poses[i].delay,ease:'power3.out',onComplete(){e.landed=true}});
  gsap.to(e,{f:1,duration:1.2,delay:.3+poses[i].delay,ease:'power2.out'});
 });
 gsap.to(intro,{progress:1,duration:2.6,delay:.3,ease:'power3.out'});
}
const transition={progress:0};
const transitionST=ScrollTrigger.create({trigger:hero,start:'top top',end:()=>destinationSection.offsetTop-110,scrub:reduced?true:1,onUpdate:self=>transition.progress=self.progress});
const captionNote=document.querySelector('.presentation-caption');
const destinationStory=destinationSection.querySelector('.app-story');
const destBox={top:0,bottom:0};

/* ---------- área livre da abertura: fora dos textos e dos botões ---------- */
const area={cx:0,cy:0,H:300};
function layoutHero(){
 const mob=innerWidth<=700;
 const box=hero.querySelector(':scope>div');
 let right=0,bottom=0;
 box.querySelectorAll('h1,p,a').forEach(el=>{
  const r=document.createRange();r.selectNodeContents(el);
  const rects=el.tagName==='A'?[el.getBoundingClientRect()]:[...r.getClientRects()].filter(q=>q.width>0);
  rects.forEach(q=>{right=Math.max(right,q.right);bottom=Math.max(bottom,q.bottom+scrollY)});
 });
 let x0,x1,y0,y1;
 if(!mob){x0=right+Math.max(20,innerWidth*.018);x1=document.documentElement.clientWidth-parseFloat(getComputedStyle(hero).paddingRight)+Math.min(48,innerWidth*.03);y0=104;y1=innerHeight-44}
 else{x0=8;x1=innerWidth-8;y0=bottom+14;y1=innerHeight-44}
 const w=Math.max(120,x1-x0),h=Math.max(120,y1-y0);
 let H=Math.min(h*.86,w/1.25,720);
 if(mob)H=Math.min(w/1.25,Math.max(h*.97,250));
 const navB=(document.querySelector('.nav')?.getBoundingClientRect().bottom)||92;
 const topSafe=Math.max(92,navB)+30;
 const cyDesk=Math.max(topSafe+H*.56,(H*1.15+150)/2);
 const compactHeight=Math.ceil(mob?bottom+H*1.15+54:Math.max(640,cyDesk+H*.64+48));
 const compactValue=compactHeight+'px';
 if(hero.style.minHeight!==compactValue){hero.style.minHeight=compactValue;requestAnimationFrame(()=>ScrollTrigger.refresh());}
 area.H=H;area.cx=(x0+x1)/2;area.cy=mob?y0+H*.52:cyDesk;
 document.documentElement.dataset.heroRegion=[x0,y0,x1,y1].map(Math.round).join(',');
}
layoutHero();let lastIW=innerWidth,lastIH=innerHeight;addEventListener('resize',()=>{if(innerWidth!==lastIW||Math.abs(innerHeight-lastIH)>140){lastIW=innerWidth;lastIH=innerHeight;layoutHero()}});addEventListener('load',layoutHero);
document.fonts?.ready.then(layoutHero);

const hiddenOriginal=()=>{rig.visible=false;phones.forEach(p=>p.visible=false)};
const tanH=()=>Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
let lastNow=performance.now();
function updateHero(time){
 hiddenOriginal();
 const now=performance.now();lastNow=now;
 const p=transition.progress;
 const pastDestination=scrollY>destinationSection.offsetTop+destinationSection.offsetHeight;
 stage.visible=!pastDestination;
 for(const f of floors)f.visible=stage.visible;pool.visible=stage.visible;backlight.visible=stage.visible;
 if(pastDestination)return;
 const k=easeInOut(p);
 const camZ=reduced?14:14-2.8*Math.sin(Math.PI*p);
 camera.position.z=camZ;
 const fr=destinationImg.getBoundingClientRect();
 const fx=fr.left+fr.width/2,fy=fr.top+fr.height/2,fh=fr.height*(PH/SCREEN_H);
 const T=tanH();
 let shadowAlphaSum=0;
 trio.forEach((ph,i)=>{
  const d=poses[i],e=entry[i];
  let cx=area.cx+d.dx*area.H,cy=area.cy+d.dy*area.H-scrollY*.18*(1-k),h=d.h*area.H,z=d.z,yaw=d.yaw,pitch=d.pitch,roll=d.roll,alpha=Math.min(1,e.f);
  // entrada automática: chegam da direita e de baixo, girando até a pose final
  const ee=e.v;cx+=(1-ee)*(innerWidth*.30+i*46);cy+=(1-ee)*area.H*.5;h*=.7+.3*ee;yaw+=(1-ee)*1.05;roll+=(1-ee)*.22;z-=(1-ee)*2.2;
  // respiração leve em repouso
  // Repouso estavel: conserva entrada e transicao sem oscilacao continua.
  if(i===0){
   // Destino: avança, endireita e pousa sobre a tela da primeira seção
   // trajetória contínua: o alvo é a posição FINAL do Destino na tela (fixa no fim da transição), não o retângulo ainda fora do viewport; depois do fim, acompanha a rolagem
   const fyEnd=fy+scrollY-transitionST.end,follow=Math.min(0,transitionST.end-scrollY);
   cx=lerp(cx,fx,k);cy=lerp(cy,fyEnd,k)+follow;h=lerp(h,fh,k);
   // sai de trás dos outros, passa à frente (z maior) e só então assenta no plano da seção
   const rise=smooth(p/.32),settle=smooth((p-.62)/.38);z=lerp(lerp(z,2.6,rise),0,settle);yaw=lerp(yaw,0,k);pitch=lerp(pitch,0,k);roll=lerp(roll,0,k);
  }else{
   // os outros dois recuam e saem de cena
   const m=smooth(p);cx+=m*area.H*.04;cy-=m*area.H*.03;h*=1-.06*m;z-=m*1.0;yaw+=m*.08;alpha*=1-smooth((p-.1)/.32);
  }
  if(i===0){destBox.top=cy-h/2;destBox.bottom=cy+h/2}
  const depth=camZ-z,upp=2*T*depth/innerHeight;
  ph.position.set((cx-innerWidth/2)*upp,(innerHeight/2-cy)*upp,z);
  ph.scale.setScalar(h*upp/PH);
  ph.rotation.set(pitch,yaw,roll,'YXZ');
  const sweep=reduced?0:time*.32+i*.9+p*2.2;
  for(const m of ph.userData.envMats)m.envMapRotation.y=sweep;
  ph.userData.streak.offset.y=reduced?0:-.7+((time*.07+i*.31+p*1.2)%1.4);
  ph.visible=alpha>.01 && !(i===0 && p>=.999);setOpacity(ph,alpha);
  // sombra de contato: elipse achatada sob o aparelho
  const sh=floors[i],sa=alpha*(1-.9*k*(i===0?1:0));
  sh.material.opacity=(.55*sa);sh.visible=ph.visible&&sa>.01;
  const bottomWorldY=ph.position.y-(PH/2)*ph.scale.x*Math.cos(roll)*Math.cos(pitch);
  sh.position.set(ph.position.x+Math.sin(yaw)*ph.scale.x*.25,bottomWorldY-ph.scale.x*.08,z);
  sh.scale.set(PW*ph.scale.x*1.5,PW*ph.scale.x*1.0,1);
  shadowAlphaSum+=sa*(i===1?1:.6);
 });
 orderFade();
 if(captionNote)captionNote.style.opacity=String(1-smooth(p/.05));

 // celular (≤700px): o texto do Destino fica atenuado só enquanto o aparelho atravessa a sua área e volta a 100% quando não há sobreposição (desktop não é tocado)
 if(destinationStory){let o='';if(innerWidth<=700){const r=destinationStory.getBoundingClientRect();const ov=Math.min(r.bottom,destBox.bottom)-Math.max(r.top,destBox.top);o=String(1-.9*smooth(ov/48));if(p>=.985&&ov<=0)o=''}for(const c of destinationStory.children)if(c.style.opacity!==o)c.style.opacity=o}
 // celular (≤700px): o texto do Destino sobe pela área do aparelho; durante a transição o aparelho passa à frente do texto, em vez de o texto ficar riscado sobre ele
 {const front=innerWidth<=700&&p>.02&&p<.985;const cv=renderer.domElement;const z=front?'3':'';if(cv.style.zIndex!==z){cv.style.zIndex=z;cv.style.pointerEvents=front?'none':''}}
 // piscina de luz no piso e contraluz de estúdio
 const mid=trio[1];
 pool.position.set(mid.position.x,mid.position.y-(PH/2)*mid.scale.x*1.04,mid.position.z);
 pool.scale.set(PW*mid.scale.x*4.2,PW*mid.scale.x*2.4,1);
 poolMat.opacity=.17*clamp01(shadowAlphaSum/2)*(1-smooth(p*1.4));
 backlight.position.set(mid.position.x*.6,mid.position.y*.6,-6);backlight.scale.setScalar(11+k*3);
 backlight.material.opacity=.2*(1-smooth(p*1.6));
 destinationImg.style.opacity=p>=.999?'1':'0';
 destinationFigure.classList.toggle('rr-phone-frame-awaiting',p<.999);
}
// laço único de render: atualiza a abertura antes de desenhar, sem defasagem entre câmera e aparelhos
renderer.setAnimationLoop(()=>{
 if(document.hidden)return;
 const t=(performance.now()-animationStart)/1000;
 if(!reduced){stars.rotation.y=t*.012;stars.rotation.z=Math.sin(t*.05)*.035;phones.forEach(p=>p.rotation.z=0)}
 const position=flightPath.getPoint(journey.progress);destination.position.copy(position);signal.position.copy(position);
 updateHero(t);
 camera.lookAt(lookTarget);renderer.render(scene,camera);
});
window.REROUTE_HERO_TRANSITION={captureCount:3,models:trio,transition,intro};
}catch(err){activateFallback(err);const f=document.querySelector('#app-tela-0 .app-real-phone');if(f){f.classList.remove('continuous-destination','rr-phone-frame-awaiting');const im=f.querySelector('img');if(im)im.style.opacity=''}}
}catch(fatal){activateFallback(fatal)}}
