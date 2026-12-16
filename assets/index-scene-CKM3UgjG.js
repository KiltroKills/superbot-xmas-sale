var e=`// The winter train reward sheet, part 6 of 6: props, snow and the scene's assembly (src/part6.js of
// films/reward-sheet-winter-train, ported line for line; its page section is index.ts): the log cabin with its
// chimney smoke, the candy cane lamps, the presents and rewards that hop on their beats, the snow drifts and the
// foreground bank, three layers of falling snow, and drawScene, which paints the whole scene at t, far to near.

import { mulberry32 } from '../runtime/motion.ts'
import { type Vec3, IM, Lw, P, Pv, SH, SW, T, TAU, cam, faceXf, lerp, pxm, sc, since } from './index-camera.ts'
import { CARS, S0, V, carFrame, drawTrackBed } from './index-track.ts'
import { type Hop, drawCar, drawPuff, glint, glow, hopState, puffs, sprite } from './index-train.ts'
import { HILLS, drawAurora, drawGround, drawHill, drawMoon, drawRange, drawShooting, drawSky, drawSleigh, drawSparkles, haze, pool, shadowBlob } from './index-land.ts'
import { type DrawObj, NEAR_PINES, TREE, pineObj, setTNow, snowmanObj, treeObj } from './index-pines.ts'

// ---------- cabin, lamps, scattered props ----------
export const CABIN={x:-15.2,z:10.8,h:3.9} as const
export function cabinObj(t: number): DrawObj{const p=P(CABIN.x,0,CABIN.z);return {z:p.z,draw:()=>{
  shadowBlob(sc,CABIN.x+0.6,CABIN.z-0.2,3.2,1.8,0.4)
  const bb=sprite(sc,IM.cabin,[CABIN.x,0,CABIN.z],CABIN.h); const s=pxm(Pv([CABIN.x,0,CABIN.z]).z)
  const w=bb[2]-bb[0], h=bb[3]-bb[1]; const fl=0.85+0.15*Math.sin(TAU*3*t/T)*Math.sin(TAU*7*t/T+1)
  for(const [u,v] of [[0.2,0.62],[0.71,0.62],[0.42,0.28]])glow(sc,bb[0]+u*w,bb[1]+v*h,1.1*s,[255,196,90],0.32*fl)
  const src=[CABIN.x+((0.78-0.5)*w)/s,CABIN.h*0.98,CABIN.z]
  for(let k=0;k<10;k++){const age=((t/2.0+k/10)%1)*4.6;const pos: Vec3=[src[0]+0.35*age+Math.sin(age*1.7+k)*0.15,src[1]+0.75*age,src[2]+0.1*age];drawPuff(sc,{pos,r:0.12+0.22*Math.sqrt(age),a:0.5*Math.pow(1-age/4.6,1.4)*Math.min(1,age/0.3)})}
}}}
/** The candy cane lamps: [x, z] (m). */
export const LAMPS: readonly (readonly [x: number, z: number])[]=[[-6.4,6.5],[6.4,6.5],[-12.9,5.4],[12.9,5.6]]
export function lampObj(x: number,z: number,t: number,i: number): DrawObj{const p=P(x,0,z);return {z:p.z,draw:()=>{const s=pxm(Pv([x,0,z]).z);const fl=0.92+0.08*Math.sin(TAU*(3+i)*t/T+i)
  shadowBlob(sc,x+0.15,z,0.4,0.25,0.4)
  const bb=sprite(sc,IM.lamp,[x,0,z],3.0); glow(sc,(bb[0]+bb[2])/2,bb[1]+(bb[3]-bb[1])*0.1,1.4*s*fl,[255,205,110],0.6*fl)
}}}
/** The props on the snow: [sprite, x, z, height (m), the t it hops at, or null for one that never hops]. */
export type GroundSprite = readonly [k: string, x: number, z: number, h: number, hop: number | null]
export const GSPR: readonly GroundSprite[]=[
 ['mound',0.0,-1.45,2.1,6.2],['heap',-2.95,-1.0,1.6,3.4],['duo',2.95,-1.1,1.5,16.3],['presents',-1.75,-2.45,1.2,8.8],['presents',1.85,-2.5,1.15,12.0],
 ['crown2',-5.6,0.6,1.55,13.4],['deck2',5.7,0.8,1.25,9.7],['presents',-9.6,0.4,1.25,2.2],['candy',9.6,0.2,1.3,null],
 ['coins2',-7.6,-6.0,1.15,null],['vid2',8.55,-6.05,1.1,15.0],['presents',-5.2,-6.15,0.95,5.6],['candy',3.8,-6.25,1.05,null],['heap',-10.6,-5.6,1.0,7.0]
]
export function spriteObj(d: GroundSprite,t: number,i: number): DrawObj{const [k,x,z,h,hop]=d;const p=P(x,0,z);return {z:p.z,draw:()=>{const img=IM[k]
  let hs: Hop={hy:0,sx:1,sy:1,rot:0};if(hop!==null){const ds=since(t,hop);if(ds<2.2)hs=hopState(ds)}
  const s=pxm(Pv([x,0,z]).z), wm=h*img.width/img.height
  shadowBlob(sc,x+0.1,z,wm*0.5*(1-0.3*hs.hy),wm*0.26,0.42)
  const bb=sprite(sc,img,[x,0.25*hs.hy*1.2-0.04,z],h,{sx:hs.sx,sy:hs.sy*(1+0.012*Math.sin(TAU*3*t/T+i)),rot:0.08*hs.rot,flip:(i%3===2)&&k!=='presents'?false:false})
  const R=mulberry32(500+i);for(let g=0;g<3;g++){const t0=R()*T,gx=lerp(bb[0],bb[2],0.2+R()*0.6),gy=lerp(bb[1],bb[3],0.1+R()*0.4);const ds=since(t,t0);if(ds<0.7)glint(sc,gx,gy,s*0.22,Math.sin(Math.PI*ds/0.7))}
}}}
/** The snow drifts: [x, z, width (m)]. */
export const DRIFTS: readonly (readonly [x: number, z: number, w: number])[]=[[-10.6,-2.2,4.2],[10.4,-2.6,4.0],[-3.6,11.2,7],[4.6,11.6,6],[-16,5,6],[16.2,5.2,6],[0,13.8,8],[-13.5,1.0,4.5],[13.8,0.6,4.5]]
export function driftObj(d: readonly [x: number, z: number, w: number],i: number): DrawObj{const [x,z,w]=d;const p=P(x,0,z);return {z:p.z+0.3,draw:()=>{const im=IM.drift;sprite(sc,im,[x,-0.05,z],w*im.height/im.width,{flip:i%2===1})}}}
/** The foreground snow bank: [x, width (m)] along z = -6.5. */
export const BANK: readonly (readonly [x: number, w: number])[]=[[-13,7.5],[-8.2,6.0],[-3.9,4.2],[0,3.8],[3.9,4.2],[8.2,6.0],[13,7.5]]
export function drawBank(): void{for(const [x,w] of BANK){const im=IM.drift;sprite(sc,im,[x,-0.08,-6.5],w*im.height/im.width*1.15,{flip:x<0})}}

// ---------- snow ----------
/** One snowflake: start position, radius, fall cycle height H, cycles per loop, opacity, sway and parallax. */
interface Flake {
  x: number
  y: number
  r: number
  H: number
  cyc: number
  a: number
  sw: number
  k: number
  ph: number
  par: number
}
const SNOW: Flake[][]=[[],[],[]]
{const R=mulberry32(77);const L=[{n:170,r:[0.5,1.1],H:[470,660],cyc:1,a:[0.35,0.75],sw:[3,8],par:0.12},{n:95,r:[1.2,2.0],H:[470,560],cyc:2,a:[0.55,0.9],sw:[6,14],par:0.45},{n:24,r:[3.8,7.5],H:[480,520],cyc:3,a:[0.22,0.45],sw:[10,24],par:1.1}] as const
 L.forEach((l,i)=>{for(let j=0;j<l.n;j++)SNOW[i].push({x:R()*(SW+40),y:R()*l.H[1],r:lerp(l.r[0],l.r[1],R()),H:lerp(l.H[0],l.H[1],R()),cyc:l.cyc,a:lerp(l.a[0],l.a[1],R()),sw:lerp(l.sw[0],l.sw[1],R()),k:1+((R()*3)|0),ph:R()*TAU,par:l.par})})}
export function drawSnow(c: CanvasRenderingContext2D,t: number,li: number): void{c.save();for(const f of SNOW[li]){const v=f.cyc*f.H/T;const y=((f.y+v*t)%f.H)-20;if(y>SH+10)continue;let x=f.x+f.sw*Math.sin(TAU*f.k*t/T+f.ph)-cam.x*f.par*60;x=((x%(SW+40))+(SW+40))%(SW+40)-20
  if(li<2){c.fillStyle='rgba(248,246,255,'+f.a.toFixed(3)+')';c.beginPath();c.arc(x,y,f.r,0,TAU);c.fill()}
  else{const g=c.createRadialGradient(x,y,0,x,y,f.r);g.addColorStop(0,'rgba(255,255,255,'+f.a.toFixed(3)+')');g.addColorStop(0.5,'rgba(240,236,255,'+(f.a*0.55).toFixed(3)+')');g.addColorStop(1,'rgba(240,236,255,0)');c.fillStyle=g;c.fillRect(x-f.r,y-f.r,f.r*2,f.r*2)}}c.restore()}

// ---------- assembly ----------
/** Paints the scene at t into the scene canvas: sky, ranges, hills, snow, ground, track, then every object far to
 *  near (the painter's sort), then the near snow, the bank, the lens snow and the vignette. */
export function drawScene(t: number): void{
  setTNow(t); const c=sc; c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='source-over'; c.globalAlpha=1
  drawSky(c,t); drawAurora(c,t); drawMoon(c); drawShooting(c,t); drawSleigh(c,t)
  drawRange(c,230,92,21,0,-30); haze(c,P(0,0,230).y,40,[18,10,40],0.8)
  drawRange(c,125,58,12,1,12); haze(c,P(0,0,125).y,30,[22,14,48],0.65)
  for(const H of HILLS){drawHill(c,H,t); haze(c,P(0,0,H.z).y,18,[30,22,64],0.35)}
  drawSnow(c,t,0)
  drawGround(c); drawSparkles(c,t); drawTrackBed(c)
  for(const [x,z] of LAMPS)pool(c,x,z,2.6,[255,180,90],0.3)
  pool(c,TREE.x,TREE.z,3.4,[255,200,120],0.24); pool(c,CABIN.x+1.5,CABIN.z-2.2,3.0,[255,180,90],0.25)
  const fr=CARS.map(car=>carFrame(S0+V*t-car.off,car.type==='loco'?1.25:0.85))
  fr.forEach((f,i)=>{c.save();faceXf(c,[f.cx,0.02,f.cz],f.dir,f.perp);c.fillStyle='rgba(20,10,48,0.34)';c.beginPath();c.roundRect(-CARS[i].len/2-0.1,-0.8,CARS[i].len+0.2,1.6,0.4);c.fill();c.restore();c.setTransform(1,0,0,1,0,0)})
  {const f=fr[0];c.save();c.globalCompositeOperation='lighter';faceXf(c,Lw(f,2.0,0,0.02),f.dir,f.perp);const g=c.createLinearGradient(0,0,6,0);g.addColorStop(0,'rgba(255,225,150,0.36)');g.addColorStop(1,'rgba(255,225,150,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-0.35);c.lineTo(6,-1.8);c.lineTo(6,1.8);c.lineTo(0,0.35);c.closePath();c.fill();c.restore();c.setTransform(1,0,0,1,0,0)}
  shadowBlob(c,TREE.x+0.3,TREE.z,2.2,1.3,0.4)
  const objs: DrawObj[]=[]
  NEAR_PINES.forEach(([x,z,h],i)=>objs.push(pineObj(x,z,h,i)))
  objs.push(treeObj(t),snowmanObj(t),cabinObj(t))
  LAMPS.forEach(([x,z],i)=>objs.push(lampObj(x,z,t,i)))
  GSPR.forEach((d,i)=>objs.push(spriteObj(d,t,i)))
  DRIFTS.forEach((d,i)=>objs.push(driftObj(d,i)))
  CARS.forEach((car,i)=>{const f=fr[i];objs.push({z:Pv([f.cx,1,f.cz]).z,draw:()=>drawCar(car,f,t,i)})})
  for(const pf of puffs(t))objs.push({z:Pv(pf.pos).z,draw:()=>drawPuff(sc,pf)})
  objs.sort((a,b)=>b.z-a.z)
  for(const o of objs){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';o.draw()}
  c.setTransform(1,0,0,1,0,0)
  drawSnow(c,t,1); drawBank(); drawSnow(c,t,2)
  const v=c.createRadialGradient(SW/2,SH*0.55,SW*0.26,SW/2,SH*0.55,SW*0.64);v.addColorStop(0,'rgba(5,3,10,0)');v.addColorStop(1,'rgba(5,3,10,0.62)');c.fillStyle=v;c.fillRect(0,0,SW,SH)
}
`;export{e as default};