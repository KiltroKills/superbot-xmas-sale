var e=`// The winter train reward sheet, part 3 of 6: the train and its smoke (src/part3.js of
// films/reward-sheet-winter-train, ported line for line): the hop the riders and props share, sprites placed in the
// world, glints and glows, the illustrated locomotive and wagons (wheels turning, rods driving, paper-flipping on the
// bends) and the chimney's puffs.

import { spring, mulberry32 } from '../runtime/motion.ts'
import { type Art, type BBox, type RGB, type Vec3, IM, Lw, Pv, T, TAU, clamp, ctx2d, mk, pxm, rgba, sc, wrapL } from './index-camera.ts'
import { type Car, type CarFrame, type CarImg, AT, S0, V, locoFrame } from './index-track.ts'

// ---------- shared sprite helpers ----------
/** A hop at one instant: lift (0-1), squash and stretch, and tilt (0-1). */
export interface Hop {
  hy: number
  sx: number
  sy: number
  rot: number
}
export function hopState(ds: number): Hop{
  if(ds<0.42){const k=ds/0.42;return {hy:Math.sin(Math.PI*k),sx:0.95,sy:1.07,rot:Math.sin(Math.PI*k)}}
  if(ds<2.2){const d=1-spring(ds-0.42,300,11);return {hy:0,sx:1+0.14*d,sy:1-0.2*d,rot:0}}
  return {hy:0,sx:1,sy:1,rot:0}
}
export interface SpriteOpts {
  rot?: number
  sx?: number
  sy?: number
  flip?: boolean
  alpha?: number
}
/** Draws img standing on the world point wp, h metres tall; returns its screen box. */
export function sprite(c: CanvasRenderingContext2D,img: Art,wp: Vec3,h: number,o?: SpriteOpts): BBox{
  o=o||{}; const p=Pv(wp); const s=pxm(p.z); const H=h*s, Wd=H*img.width/img.height
  c.save(); c.translate(p.x,p.y); if(o.rot)c.rotate(o.rot); c.scale((o.sx||1)*(o.flip?-1:1),o.sy||1)
  if(o.alpha!==undefined)c.globalAlpha=o.alpha; c.drawImage(img,-Wd/2,-H,Wd,H); c.restore()
  return [p.x-Wd/2,p.y-H,p.x+Wd/2,p.y]
}
export function glint(c: CanvasRenderingContext2D,x: number,y: number,r: number,a: number): void{
  if(a<=0.01)return; c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=a
  c.fillStyle='#ffffff'; c.beginPath()
  c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r*0.32,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r*0.32,y);c.quadraticCurveTo(x,y,x,y-r)
  c.moveTo(x-r*0.7,y);c.quadraticCurveTo(x,y,x,y-r*0.22);c.quadraticCurveTo(x,y,x+r*0.7,y);c.quadraticCurveTo(x,y,x,y+r*0.22);c.quadraticCurveTo(x,y,x-r*0.7,y)
  c.fill(); const g=c.createRadialGradient(x,y,0,x,y,r*0.9); g.addColorStop(0,'rgba(255,240,255,0.6)'); g.addColorStop(1,'rgba(255,240,255,0)')
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r*0.9,0,TAU); c.fill(); c.restore()
}
export function glow(c: CanvasRenderingContext2D,x: number,y: number,r: number,col: RGB,a: number): void{c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(0.35,rgba(col,a*0.35));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}

// ---------- train (illustrated side-view sprites, paper-flip on the bends) ----------
/** The wheel patches cut out of the car sprites. */
type PatchKey = 'wP0' | 'wP1' | 'wR0' | 'wR1' | 'lS'
// wheel centres/radii in sprite pixels: [x, y, r, patchKey]
const WHEELS: Readonly<Record<CarImg, readonly (readonly [x: number, y: number, r: number, pk: PatchKey])[]>>={loco:[[405,685,150,'wP0'],[700,685,150,'wP0'],[978,745,92,'lS']],wagonP:[[262,487,143,'wP0'],[1052,487,143,'wP1']],wagonR:[[268,475,145,'wR0'],[942,475,145,'wR1']]}
const PATCH_SRC: Readonly<Record<PatchKey, readonly [im: CarImg, x: number, y: number, r: number]>>={wP0:['wagonP',262,487,143],wP1:['wagonP',1052,487,143],wR0:['wagonR',268,475,145],wR1:['wagonR',942,475,145],lS:['loco',978,745,92]}
const PATCH={} as Record<PatchKey, HTMLCanvasElement>
/** Cuts each wheel out of its sprite (a disc at 97% of its radius) so it can turn over the painted one. */
export function buildPatches(): void{for(const k of Object.keys(PATCH_SRC) as PatchKey[]){const [im,x,y,r]=PATCH_SRC[k];const c=mk(2*r,2*r),g=ctx2d(c);g.beginPath();g.arc(r,r,r*0.97,0,TAU);g.clip();g.drawImage(IM[im],-x+r,-y+r);PATCH[k]=c}}
function hopFor(car: Car,t: number): number{return wrapL(t,(AT+car.off-S0)/V)}
export function drawCar(car: Car,f: CarFrame,t: number,i: number): void{
  const img=IM[car.img], dist=S0+V*t
  const base=Pv([f.cx,0.05,f.cz]); const s=pxm(base.z)
  const pF=Pv(Lw(f,car.len/2,0,0.6)), pR=Pv(Lw(f,-car.len/2,0,0.6))
  const ratio=clamp((pF.x-pR.x)/(car.len*pxm(Pv([f.cx,0.6,f.cz]).z)),-1,1)
  const Wd=car.len*s, H=Wd*img.height/img.width, k=Wd/img.width
  const bob=s*0.012*Math.sin(TAU*7*t+i*1.7)
  if(car.cargo){const ds=hopFor(car,t)
    for(const [m,u,h,isM] of car.cargo){const im=IM[m];let hs: Hop={hy:0,sx:1,sy:1,rot:0};if(isM)hs=hopState(ds)
      const x=base.x+u*s*ratio, y=base.y+bob-((isM?1.04:0.86)+0.45*hs.hy)*s; const hh=h*s, ww=hh*im.width/im.height
      sc.save();sc.translate(x,y);sc.rotate(0.12*hs.rot*(i%2?1:-1)+(isM?0.03*Math.sin(TAU*3*t/T+i):0));sc.scale(hs.sx,hs.sy*(1+(isM?0.015*Math.sin(TAU*9*t/T+i):0)));sc.drawImage(im,-ww/2,-hh,ww,hh);sc.restore()}}
  sc.save(); sc.translate(base.x,base.y+bob); sc.scale(ratio,1)
  sc.drawImage(img,-Wd/2,-H,Wd,H)
  for(const [x,y,r,pk] of WHEELS[car.img]){const rw=r*k/s; sc.save(); sc.translate(-Wd/2+x*k,-H+y*k); sc.rotate(dist/rw); const rr=r*k*0.97; sc.drawImage(PATCH[pk],-rr,-rr,2*rr,2*rr); sc.restore()}
  if(car.type==='loco'){const a=dist/(150*k/s), cr=54
    const p1=[405+cr*Math.cos(a),685+cr*Math.sin(a)], p2=[700+cr*Math.cos(a),685+cr*Math.sin(a)]
    const X=(v: number): number=>-Wd/2+v*k, Y=(v: number): number=>-H+v*k
    sc.lineCap='round'; sc.strokeStyle='#8f8aa8'; sc.lineWidth=36*k; sc.beginPath(); sc.moveTo(X(p1[0]),Y(p1[1])); sc.lineTo(X(p2[0]),Y(p2[1])); sc.lineTo(X(852),Y(690)); sc.stroke()
    sc.strokeStyle='#eceaf6'; sc.lineWidth=24*k; sc.beginPath(); sc.moveTo(X(p1[0]),Y(p1[1])); sc.lineTo(X(p2[0]),Y(p2[1])); sc.lineTo(X(852),Y(690)); sc.stroke()
    for(const q of [p1,p2]){sc.beginPath();sc.arc(X(q[0]),Y(q[1]),26*k,0,TAU);sc.fillStyle='#ffc53a';sc.fill();sc.beginPath();sc.arc(X(q[0])-6*k,Y(q[1])-7*k,9*k,0,TAU);sc.fillStyle='#fff3c0';sc.fill()}
  }
  sc.restore()
  if(car.type==='loco'){const lp=Pv(Lw(f,1.58,0,1.62)); glow(sc,lp.x,lp.y,s*(0.9+0.15*Math.sin(TAU*6*t/T)),[255,228,150],0.7)}
}

// ---------- smoke ----------
/** One smoke puff: where it is, its radius (m) and opacity. */
export interface Puff {
  pos: Vec3
  r: number
  a: number
  seed?: number
}
const PUFF_DT=0.125, PUFF_LIFE=1.7
/** The chimney's puffs alive at t: one every PUFF_DT s along the locomotive's path, each from its own seeded random. */
export function puffs(t: number): Puff[]{
  const out: Puff[]=[]; const k0=Math.ceil((t-PUFF_LIFE)/PUFF_DT), k1=Math.floor(t/PUFF_DT)
  for(let k=k0;k<=k1;k++){const te=k*PUFF_DT, age=t-te; if(age<0||age>PUFF_LIFE)continue
    const kk=((k%160)+160)%160; const R=mulberry32(1000+kk); const fr=locoFrame(te); const o=Lw(fr,0.94,0,2.42)
    const rise=1.9*(1-Math.exp(-age*1.1))
    const pos: Vec3=[o[0]+(R()-0.5)*0.25+0.45*age,o[1]+rise+0.12*age,o[2]+(R()-0.5)*0.25+0.3*age]
    const r=0.13+0.28*Math.sqrt(age)+R()*0.04; const a=Math.pow(1-age/PUFF_LIFE,1.8)*0.95*Math.min(1,age/0.06)
    out.push({pos,r,a,seed:kk})}
  return out
}
export function drawPuff(c: CanvasRenderingContext2D,pf: Puff): void{
  const p=Pv(pf.pos), rs=pf.r*pxm(p.z); if(pf.a<=0.01)return
  c.save(); c.globalAlpha=pf.a
  for(const [dx,dy,kk] of [[0,0,1],[-0.6,0.25,0.72],[0.58,0.2,0.66],[0.15,-0.45,0.6]]){const x=p.x+dx*rs,y=p.y+dy*rs,r=rs*kk*1.25
    const g=c.createRadialGradient(x+r*0.2,y-r*0.25,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,0.95)'); g.addColorStop(0.45,'rgba(240,237,255,0.75)'); g.addColorStop(1,'rgba(210,204,245,0)')
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2)}
  c.restore()
}
`;export{e as default};