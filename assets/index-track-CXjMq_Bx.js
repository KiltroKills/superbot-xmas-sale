var e=`// The winter train reward sheet, part 2 of 6: the track (src/part2.js of films/reward-sheet-winter-train, ported line
// for line): the stadium track the train laps twice per film, the cars on it, its bed, ties and rails.
//
// The train helpers below the track (wheels, rods, wallSet, rim, catEmblem, wallDeco) are kept from the original
// script, where the scene no longer calls them either: the train is drawn from illustrated sprites (part 3).

import { type Face, type Frame, type Proj, type Vec3, LAP, Lw, P, Pv, TAU, UP, cam, clamp, faceXf, hex, mixc, mul, polyPath, rgba } from './index-camera.ts'

// ---------- track (stadium) ----------
/** A point on the track: position, unit tangent, and k = 1 on a bend, 0 on a straight. */
export interface TrackPoint {
  x: number
  z: number
  tx: number
  tz: number
  k: number
}
export const RT=4.2, AT=7.8, PER=4*AT+TAU*RT
export function trackPt(s: number): TrackPoint{
  s=((s%PER)+PER)%PER
  if(s<2*AT) return {x:-AT+s,z:-RT,tx:1,tz:0,k:0}
  s-=2*AT; if(s<Math.PI*RT){const th=-Math.PI/2+s/RT;return {x:AT+RT*Math.cos(th),z:RT*Math.sin(th),tx:-Math.sin(th),tz:Math.cos(th),k:1}}
  s-=Math.PI*RT; if(s<2*AT) return {x:AT-s,z:RT,tx:-1,tz:0,k:0}
  s-=2*AT; const th=Math.PI/2+s/RT; return {x:-AT+RT*Math.cos(th),z:RT*Math.sin(th),tx:-Math.sin(th),tz:Math.cos(th),k:1}
}
export const V=PER/LAP, S0=AT+1.0
/** The sprite a car is drawn from (assets/gen2/<img>.png). */
export type CarImg = 'loco' | 'wagonR' | 'wagonP'
/** What a wagon carries: [sprite, offset along the car (m), height (m), 1 for a mascot that hops, 0 for a reward]. */
export type Cargo = readonly [img: string, u: number, h: number, isM: number]
interface CarSpec {
  type: 'loco' | 'wag'
  /** length (m) */
  len: number
  img: CarImg
  id?: number
  cargo?: readonly Cargo[]
}
export interface Car extends CarSpec {
  /** the car centre's distance behind the locomotive's front (m) */
  off: number
}
const CAR_SPECS: readonly CarSpec[]=[{type:'loco',len:3.7,img:'loco'},{type:'wag',len:2.7,img:'wagonR',id:1,cargo:[['santa',-0.36,1.14,1],['coins1',0.64,0.66,0]]},{type:'wag',len:2.7,img:'wagonP',id:2,cargo:[['elf',0.34,1.14,1],['deck1',-0.64,0.66,0]]},{type:'wag',len:2.7,img:'wagonR',id:3,cargo:[['reindeer',-0.34,1.14,1],['vid1',0.64,0.66,0]]},{type:'wag',len:2.7,img:'wagonP',id:4,cargo:[['giftcat',0.34,1.1,1],['coins1',-0.64,0.6,0]]},{type:'wag',len:2.7,img:'wagonR',id:5,cargo:[['crown1',-0.1,1.05,1]]}]
export const CARS: Car[]=[]
{let o=0;for(const c of CAR_SPECS){CARS.push({...c,off:o+c.len/2});o+=c.len+0.32}}
/** A car's frame on the track: its centre and heading from the two track points half a car length either side. */
export interface CarFrame extends Frame {
  /** how far onto a bend the car is (0 to 1) */
  k: number
  s: number
}
export function carFrame(s: number,half: number): CarFrame{const a=trackPt(s+half),b=trackPt(s-half);let dx=a.x-b.x,dz=a.z-b.z;const l=Math.hypot(dx,dz);dx/=l;dz/=l;return {cx:(a.x+b.x)/2,cz:(a.z+b.z)/2,dir:[dx,0,dz],perp:[-dz,0,dx],k:(a.k+b.k)/2,s}}
export function locoFrame(t: number): CarFrame{return carFrame(S0+V*t-CARS[0].off,1.25)}

export function drawTrackBed(c: CanvasRenderingContext2D): void{
  const N=Math.round(PER/0.3); const outer: Proj[]=[],inner: Proj[]=[]
  for(let i=0;i<N;i++){const p=trackPt(i*PER/N);const nx=-p.tz,nz=p.tx;outer.push(P(p.x+nx*1.15,0,p.z+nz*1.15));inner.push(P(p.x-nx*1.15,0,p.z-nz*1.15))}
  c.save(); c.beginPath(); outer.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)); c.closePath()
  inner.slice().reverse().forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)); c.closePath()
  c.fillStyle='rgba(58,44,120,0.38)'; c.fill('evenodd'); c.restore()
  // ties
  const NT=Math.round(PER/0.62)
  for(let i=0;i<NT;i++){const p=trackPt(i*PER/NT);const nx=-p.tz,nz=p.tx;const a=0.11
    const q=[P(p.x+nx*0.82-p.tx*a,0.02,p.z+nz*0.82-p.tz*a),P(p.x+nx*0.82+p.tx*a,0.02,p.z+nz*0.82+p.tz*a),P(p.x-nx*0.82+p.tx*a,0.02,p.z-nz*0.82+p.tz*a),P(p.x-nx*0.82-p.tx*a,0.02,p.z-nz*0.82-p.tz*a)]
    polyPath(c,q); c.fillStyle='#7a4630'; c.fill(); c.strokeStyle='#4a2418'; c.lineWidth=0.8; c.stroke()}
  // rails
  const NR=Math.round(PER/0.25)
  for(const side of [-0.55,0.55]){
    const pts: Proj[]=[];for(let i=0;i<=NR;i++){const p=trackPt(i*PER/NR);pts.push(P(p.x-p.tz*side,0.1,p.z+p.tx*side))}
    for(let pass=0;pass<2;pass++){
      for(let i=0;i<NR;i++){const a=pts[i],b=pts[i+1];const lw=clamp(cam.f*0.07/((a.z+b.z)/2),1,5)
        c.beginPath();c.moveTo(a.x,a.y+(pass?0:lw*0.7));c.lineTo(b.x,b.y+(pass?0:lw*0.7))
        c.lineWidth=pass?lw:lw*1.25;c.strokeStyle=pass?'#e2e0f2':'#2a1d4a';c.lineCap='round';c.stroke()}
    }
  }
}

// ---------- train ----------
export const LOCO_RED='#e3262e', PURP='#8a35f5', DARK='#2a1347', GOLD='#ffc53a'
export function wheels(c: CanvasRenderingContext2D,f: Frame,wSide: number,us: readonly number[],r: number,dist: number,far: boolean): void{
  faceXf(c,Lw(f,0,wSide,0),f.dir,UP)
  for(const u of us){c.save();c.translate(u,r+0.07)
    c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=far?'#4a1230':LOCO_RED;c.fill()
    c.lineWidth=0.05;c.strokeStyle=far?'#22081a':'#6e0d22';c.stroke()
    if(!far){c.rotate(-dist/r);c.strokeStyle='#ffe2e6';c.lineWidth=0.035
      for(let k=0;k<6;k++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(k*TAU/6)*r*0.8,Math.sin(k*TAU/6)*r*0.8);c.stroke()}
      c.beginPath();c.arc(0,0,r*0.3,0,TAU);c.fillStyle=GOLD;c.fill()}
    c.restore()}
  c.setTransform(1,0,0,1,0,0)
}
export function rods(c: CanvasRenderingContext2D,f: Frame,wSide: number,dist: number): void{
  faceXf(c,Lw(f,0,wSide,0),f.dir,UP)
  const r=0.4, a=-dist/r, cr=0.17
  const p1=[-1.2+Math.cos(a)*cr,r+0.07+Math.sin(a)*cr], p2=[-0.2+Math.cos(a)*cr,r+0.07+Math.sin(a)*cr]
  const px=[0.75,0.62]
  c.lineCap='round';c.strokeStyle='#f3f0ff';c.lineWidth=0.07;c.beginPath();c.moveTo(p1[0],p1[1]);c.lineTo(p2[0],p2[1]);c.stroke()
  c.strokeStyle=GOLD;c.lineWidth=0.06;c.beginPath();c.moveTo(p2[0],p2[1]);c.lineTo(px[0],px[1]);c.stroke()
  c.fillStyle=DARK;c.fillRect(0.55,0.52,0.5,0.2)
  c.setTransform(1,0,0,1,0,0)
}
export function wallSet(f: Frame,u0: number,u1: number,w0: number,w1: number,y0: number,y1: number): Face[]{
  const p=(u: number,w: number,y: number): Vec3=>Lw(f,u,w,y), yc=(y0+y1)/2
  return [
   {k:'s+',pts:[p(u0,w1,y0),p(u1,w1,y0),p(u1,w1,y1),p(u0,w1,y1)],n:f.perp,o:p((u0+u1)/2,w1,yc),ax:f.dir,ay:UP,hx:(u1-u0)/2,hy:(y1-y0)/2,top:[p(u0,w1,y1),p(u1,w1,y1)]},
   {k:'s-',pts:[p(u1,w0,y0),p(u0,w0,y0),p(u0,w0,y1),p(u1,w0,y1)],n:mul(f.perp,-1),o:p((u0+u1)/2,w0,yc),ax:f.dir,ay:UP,hx:(u1-u0)/2,hy:(y1-y0)/2,top:[p(u1,w0,y1),p(u0,w0,y1)]},
   {k:'e+',pts:[p(u1,w1,y0),p(u1,w0,y0),p(u1,w0,y1),p(u1,w1,y1)],n:f.dir,o:p(u1,(w0+w1)/2,yc),ax:f.perp,ay:UP,hx:(w1-w0)/2,hy:(y1-y0)/2,top:[p(u1,w1,y1),p(u1,w0,y1)]},
   {k:'e-',pts:[p(u0,w0,y0),p(u0,w1,y0),p(u0,w1,y1),p(u0,w0,y1)],n:mul(f.dir,-1),o:p(u0,(w0+w1)/2,yc),ax:mul(f.perp,-1),ay:UP,hx:(w1-w0)/2,hy:(y1-y0)/2,top:[p(u0,w0,y1),p(u0,w1,y1)]}]
}
export function rim(c: CanvasRenderingContext2D,F: Face,col: string,zc: number): void{if(!F.top)return;const a=Pv(F.top[0]),b=Pv(F.top[1]);c.setTransform(1,0,0,1,0,0);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineCap='round';c.lineWidth=clamp(cam.f*0.07/zc,1.5,5);c.strokeStyle=col;c.stroke()}
export function catMaskPath(c: CanvasRenderingContext2D,cx: number,cy: number,hw: number,hh: number): void{ // y-up local coords
  const e=hh*0.62, r=hw*0.3
  c.beginPath()
  c.moveTo(cx-hw,cy-hh+r)
  c.lineTo(cx-hw,cy+hh-r*0.6)
  c.lineTo(cx-hw*0.82,cy+hh+e)
  c.lineTo(cx-hw*0.3,cy+hh)
  c.lineTo(cx+hw*0.3,cy+hh)
  c.lineTo(cx+hw*0.82,cy+hh+e)
  c.lineTo(cx+hw,cy+hh-r*0.6)
  c.lineTo(cx+hw,cy-hh+r)
  c.quadraticCurveTo(cx+hw,cy-hh,cx+hw-r,cy-hh)
  c.lineTo(cx-hw+r,cy-hh)
  c.quadraticCurveTo(cx-hw,cy-hh,cx-hw,cy-hh+r)
  c.closePath()
}
export function catEmblem(c: CanvasRenderingContext2D,cx: number,cy: number,s: number): void{catMaskPath(c,cx,cy,s,s*0.78);c.fillStyle='#ffffff';c.fill()
  c.fillStyle='#120a22';for(const sx of [-1,1]){c.beginPath();c.ellipse(cx+sx*s*0.38,cy-s*0.02,s*0.17,s*0.27,0,0,TAU);c.fill()}}
export function wallDeco(col: string): (c: CanvasRenderingContext2D,F: Face)=>void{return (c,F)=>{
  const hx=F.hx??0, hy=F.hy??0
  c.fillStyle=rgba(mixc(hex(col),[20,8,40],0.35))
  if(F.k[0]==='s'){for(const u of [-0.85,0.85]){c.fillRect(u-0.03,-hy,0.06,hy*2)} catEmblem(c,0,-0.02,0.17)}
  c.fillStyle=GOLD; c.fillRect(-hx,hy-0.09,hx*2,0.09); c.fillRect(-hx,-hy,hx*2,0.06)
}}
`;export{e as default};