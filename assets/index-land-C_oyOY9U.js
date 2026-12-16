var e=`// The winter train reward sheet, part 4 of 6: sky, mountains, hills and ground (src/part4.js of
// films/reward-sheet-winter-train, ported line for line): the twinkling stars, aurora, moon, the Sleigh Run sleigh and
// shooting stars, the mountain ranges and two ridges of hills with their pines and town lights, the snowfield, its
// sparkles and the ground-plane shadows and light pools.
//
// PINE_T and MTN_T (the tinted pine and mountain art) are declared here, where the hills and ranges draw them, and
// filled by part 5's buildTints (in the original script they are declared beside buildTints, in one shared scope).
// mkPeaks, FAR, MID and drawPeaks are kept from the original, where the scene no longer draws them either.

import { mulberry32 } from '../runtime/motion.ts'
import { type Proj, type RGB, CYAN, IM, MAG, P, SH, SW, T, TAU, ctx2d, faceXf, lerp, mk, polyPath, pxm, rgba, since, sstep } from './index-camera.ts'
import { glint, glow } from './index-train.ts'

/** The tinted art the scene draws far away: the pine at two hazes (hills 0 and 1), the mountains at two. */
export const PINE_T: HTMLCanvasElement[]=[], MTN_T: HTMLCanvasElement[]=[]

// ---------- sky ----------
interface Star {
  x: number
  y: number
  r: number
  ph: number
  cyc: number
  a: number
  big: boolean
}
const STARS: Star[]=[];{const R=mulberry32(11);for(let i=0;i<190;i++)STARS.push({x:R()*SW,y:R()*165,r:0.4+R()*1.15,ph:R()*TAU,cyc:1+((R()*6)|0),a:0.3+R()*0.65,big:R()<0.06})}
export function drawSky(c: CanvasRenderingContext2D,t: number): void{
  const g=c.createLinearGradient(0,0,0,215); g.addColorStop(0,'#040208'); g.addColorStop(0.45,'#0a0618'); g.addColorStop(0.8,'#170c33'); g.addColorStop(1,'#26144d')
  c.fillStyle=g; c.fillRect(0,0,SW,SH)
  for(const s of STARS){const a=s.a*(0.55+0.45*Math.sin(TAU*s.cyc*t/T+s.ph));c.fillStyle='rgba(240,236,255,'+a.toFixed(3)+')';c.beginPath();c.arc(s.x,s.y,s.r,0,TAU);c.fill()
    if(s.big)glint(c,s.x,s.y,4+3*a,a*0.8)}
}
/** One aurora band: colour, height and wave (two sines, k1/k2 whole cycles per loop), thickness and opacity. */
interface Band {
  col: RGB
  y: number
  amp: number
  l1: number
  l2: number
  k1: number
  k2: number
  ph: number
  h: number
  a: number
}
const AUR: readonly Band[]=[{col:[94,240,214],y:40,amp:15,l1:560,l2:250,k1:1,k2:2,ph:0.3,h:52,a:0.2},{col:[207,60,240],y:28,amp:13,l1:430,l2:320,k1:-1,k2:1,ph:2.1,h:44,a:0.17},{col:[140,90,255],y:54,amp:11,l1:640,l2:210,k1:2,k2:-1,ph:4.0,h:36,a:0.14}]
export function drawAurora(c: CanvasRenderingContext2D,t: number): void{
  c.save(); c.globalCompositeOperation='screen'
  for(const b of AUR){for(let x=-6;x<SW+6;x+=5){
    const yy=b.y+b.amp*Math.sin(x/b.l1*TAU+TAU*b.k1*t/T+b.ph)+b.amp*0.5*Math.sin(x/b.l2*TAU-TAU*b.k2*t/T)
    const hh=b.h*(0.75+0.25*Math.sin(x/170+TAU*t/T+b.ph))
    const st=0.5+0.5*Math.sin(x*0.19+b.ph*3+3*Math.sin(x*0.031+TAU*t/T))
    const a=0.75*b.a*(0.35+0.65*st)*sstep(-20,260,x)*(1-sstep(SW-260,SW+20,x))
    const g=c.createLinearGradient(0,yy-hh,0,yy+hh*0.3); g.addColorStop(0,rgba(b.col,0)); g.addColorStop(0.72,rgba(b.col,a)); g.addColorStop(1,rgba(b.col,0))
    c.fillStyle=g; c.fillRect(x,yy-hh,5.5,hh*1.3)}}
  c.restore()
}
let MOON: HTMLCanvasElement|null=null
/** The crescent moon with the brand split edge, drawn once. */
export function buildMoon(): void{const S=96;const m=mk(S,S),mc=ctx2d(m);const tmp=mk(S,S),t2=ctx2d(tmp)
  t2.fillStyle='#f6f2ff';t2.beginPath();t2.arc(48,48,25,0,TAU);t2.fill();t2.globalCompositeOperation='destination-out';t2.beginPath();t2.arc(60,40,22,0,TAU);t2.fill()
  const ti=mk(S,S),t3=ctx2d(ti);t3.drawImage(tmp,0,0);t3.globalCompositeOperation='source-in';t3.fillStyle=MAG;t3.fillRect(0,0,S,S);mc.drawImage(ti,2.2,1.6)
  t3.fillStyle=CYAN;t3.fillRect(0,0,S,S);mc.drawImage(ti,-2.2,-1.6);mc.drawImage(tmp,0,0);MOON=m}
const MOONP=[1290,44] as const
export function drawMoon(c: CanvasRenderingContext2D): void{glow(c,MOONP[0]-6,MOONP[1]+4,120,[170,150,255],0.16);if(MOON)c.drawImage(MOON,MOONP[0]-48,MOONP[1]-48)}
export function drawSleigh(c: CanvasRenderingContext2D,t: number): void{
  const t0=5.0,d=4.2; const ds=since(t,t0); if(ds>d)return; const p=ds/d
  const x=SW+110-p*(SW+420), y=44+18*Math.pow(p-0.16,2)*4-6*Math.sin(p*TAU*1.5)
  const h=40, w=h*IM.sleigh.width/IM.sleigh.height
  for(let i=1;i<=16;i++){const q=p-i*0.006;if(q<0)break;const tx=SW+110-q*(SW+420)+w*0.42, ty=44+18*Math.pow(q-0.16,2)*4-6*Math.sin(q*TAU*1.5)+h*0.25
    glint(c,tx+Math.sin(i*2.1)*4,ty+Math.cos(i*1.7)*5,4.5*(1-i/17),(1-i/17)*0.9)}
  c.save(); c.translate(x,y); c.rotate(-0.04*Math.cos(p*TAU*1.5)); c.drawImage(IM.sleigh,-w/2,-h/2,w,h); c.restore()
}
export function drawShooting(c: CanvasRenderingContext2D,t: number): void{
  for(const [t0,x0,y0] of [[9.6,980,22],[15.8,520,30]]){const ds=since(t,t0);if(ds>0.8)continue;const k=ds/0.8
    const len=150*Math.sin(Math.PI*Math.min(1,k*1.3)); const hx=x0-260*k, hy=y0+90*k; const ux=0.94, uy=-0.33
    const g=c.createLinearGradient(hx,hy,hx+ux*len,hy+uy*len); g.addColorStop(0,'rgba(255,255,255,0.95)'); g.addColorStop(1,'rgba(200,170,255,0)')
    c.save(); c.globalAlpha=1-k*k; c.strokeStyle=g; c.lineWidth=2; c.lineCap='round'; c.beginPath(); c.moveTo(hx,hy); c.lineTo(hx+ux*len,hy+uy*len); c.stroke(); glint(c,hx,hy,7,0.9); c.restore()}
}

// ---------- mountains & hills ----------
export interface Peak {
  x: number
  w: number
  h: number
  /** the summit's skew off centre */
  sk: number
  j: number
}
export function mkPeaks(seed: number,x0: number,x1: number,wr: readonly [number,number],hr: readonly [number,number]): Peak[]{const R=mulberry32(seed);const out: Peak[]=[];let x=x0;while(x<x1){const w=wr[0]+R()*(wr[1]-wr[0]),h=hr[0]+R()*(hr[1]-hr[0]);out.push({x,w,h,sk:(R()-0.5)*0.35*w,j:R()});x+=w*(0.6+R()*0.5)}return out.sort((a,b)=>b.h-a.h)}
export const FAR=mkPeaks(21,-330,330,[24,46],[9,20]), MID=mkPeaks(33,-170,170,[13,26],[5,11])
export function drawPeaks(c: CanvasRenderingContext2D,peaks: readonly Peak[],z: number,cols: readonly string[]): void{
  for(const pk of peaks){const L=P(pk.x-pk.w,0,z),A=P(pk.x+pk.sk,pk.h,z),Rr=P(pk.x+pk.w,0,z),M=P(pk.x+pk.sk,0,z)
    if(Rr.x<-10||L.x>SW+10)continue
    c.fillStyle=cols[0];c.beginPath();c.moveTo(L.x,L.y+2);c.lineTo(A.x,A.y);c.lineTo(M.x,M.y+2);c.closePath();c.fill()
    c.fillStyle=cols[1];c.beginPath();c.moveTo(A.x,A.y);c.lineTo(Rr.x,Rr.y+2);c.lineTo(M.x,M.y+2);c.closePath();c.fill()
    const fr=0.56+pk.j*0.1; const lp={x:lerp(A.x,L.x,fr),y:lerp(A.y,L.y,fr)}, rp={x:lerp(A.x,Rr.x,fr),y:lerp(A.y,Rr.y,fr)}
    const zz: {x: number; y: number}[]=[];for(let i=1;i<6;i++){const k=i/6;zz.push({x:lerp(lp.x,rp.x,k),y:lerp(lp.y,rp.y,k)+((i%2)?-1:1)*(M.y-A.y)*0.07})}
    c.fillStyle=cols[2];c.beginPath();c.moveTo(A.x,A.y);c.lineTo(lp.x,lp.y);for(const q of zz.slice(0,3))c.lineTo(q.x,q.y);c.lineTo(lerp(A.x,M.x,0.42),lerp(A.y,M.y,0.42));c.closePath();c.fill()
    c.fillStyle=cols[3];c.beginPath();c.moveTo(A.x,A.y);c.lineTo(lerp(A.x,M.x,0.42),lerp(A.y,M.y,0.42));for(const q of zz.slice(2))c.lineTo(q.x,q.y);c.lineTo(rp.x,rp.y);c.closePath();c.fill()}
}
export function drawRange(c: CanvasRenderingContext2D,z: number,w: number,h: number,ti: number,x0: number): void{const im=MTN_T[ti];for(let x=x0-6*w;x<x0+6*w;x+=w*0.82){const L=P(x-w/2,0,z),R=P(x+w/2,0,z),Tp=P(x,h,z);if(R.x<-20||L.x>SW+20)continue;c.drawImage(im,L.x,Tp.y,R.x-L.x,L.y-Tp.y+3)}}
export function haze(c: CanvasRenderingContext2D,y: number,h: number,col: RGB,a: number): void{const g=c.createLinearGradient(0,y-h,0,y+4);g.addColorStop(0,rgba(col,0));g.addColorStop(1,rgba(col,a));c.fillStyle=g;c.fillRect(0,y-h,SW,h+4)}
/** A ridge of hills at depth z: three sines (amplitude, wavelength, phase), its fill, pines and town lights. */
export interface Hill {
  z: number
  amp: readonly [number, number, number]
  lam: readonly [number, number, number]
  ph: readonly [number, number, number]
  top: string
  bot: string
  /** which tinted pine (PINE_T) grows on it, how many, from which seed */
  pine: number
  np: number
  seed: number
  town?: number
}
export const HILLS: readonly Hill[]=[{z:60,amp:[3.0,1.5,0.8],lam:[43,17,8],ph:[0.4,1.9,3.1],top:'#3a3274',bot:'#120c28',pine:0,np:70,seed:5,town:1},{z:35,amp:[2.2,1.2,0.6],lam:[31,13,7],ph:[2.2,0.7,4.4],top:'#6a63b0',bot:'#1d1642',pine:1,np:44,seed:9}]
function ridge(H: Hill,x: number): number{return 1.0+H.amp[0]*(0.5+0.5*Math.sin(x/H.lam[0]*TAU+H.ph[0]))+H.amp[1]*0.5*Math.sin(x/H.lam[1]*TAU+H.ph[1])+H.amp[2]*0.3*Math.sin(x/H.lam[2]*TAU+H.ph[2])}
export function miniPine(c: CanvasRenderingContext2D,x: number,y: number,h: number,col: string): void{const w=h*0.42;c.fillStyle=col;c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w*0.55,y-h*0.45);c.lineTo(x+w*0.3,y-h*0.47);c.lineTo(x+w,y);c.lineTo(x-w,y);c.lineTo(x-w*0.3,y-h*0.47);c.lineTo(x-w*0.55,y-h*0.45);c.closePath();c.fill()
  c.fillStyle='rgba(230,226,255,0.55)';c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w*0.28,y-h*0.72);c.lineTo(x-w*0.2,y-h*0.7);c.closePath();c.fill()}
export function drawHill(c: CanvasRenderingContext2D,H: Hill,t: number): void{
  const pts: Proj[]=[];for(let x=-130;x<=130;x+=2)pts.push(P(x,ridge(H,x),H.z))
  let top=1e9;for(const q of pts)top=Math.min(top,q.y)
  const g=c.createLinearGradient(0,top,0,top+70);g.addColorStop(0,H.top);g.addColorStop(1,H.bot)
  c.fillStyle=g;c.beginPath();c.moveTo(pts[0].x,SH);pts.forEach(q=>c.lineTo(q.x,q.y));c.lineTo(pts[pts.length-1].x,SH);c.closePath();c.fill()
  c.strokeStyle='rgba(225,220,255,0.38)';c.lineWidth=1.2;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.stroke()
  const R=mulberry32(H.seed)
  for(let i=0;i<H.np;i++){const x=-120+R()*240, hh=1.8+R()*3.2;R()/* the original's unused cl */;const p=P(x,ridge(H,x)-0.5,H.z);const s=pxm(p.z);if(p.x<-20||p.x>SW+20)continue
    const im=PINE_T[H.pine], ph=hh*s*1.15, pw=ph*im.width/im.height; c.drawImage(im,p.x-pw/2,p.y-ph,pw,ph)}
  if(H.town){const R2=mulberry32(91);for(let i=0;i<26;i++){const x=-60+R2()*120;const p=P(x,ridge(H,x)-0.9-R2()*1.2,H.z);const a=0.55+0.45*Math.sin(TAU*(1+(i%3))*t/T+i);c.fillStyle='rgba(255,207,107,'+(0.5*a+0.3).toFixed(3)+')';c.fillRect(p.x-1,p.y-1,2.2,2.2)}}
}

// ---------- ground ----------
export function drawGround(c: CanvasRenderingContext2D): void{
  const q=[P(-90,0,26),P(90,0,26),P(90,0,-8),P(-90,0,-8)]
  const y0=q[0].y; const g=c.createLinearGradient(0,y0,0,SH)
  g.addColorStop(0,'#211a48'); g.addColorStop(0.3,'#5d579f'); g.addColorStop(0.62,'#a7a2de'); g.addColorStop(1,'#e2dff8')
  polyPath(c,q); c.fillStyle=g; c.fill()
  haze(c,y0+10,24,[60,44,120],0.0)
}
interface Spark {
  x: number
  z: number
  ph: number
  cyc: number
  sz: number
}
const SPARK: Spark[]=[];{const R=mulberry32(55);for(let i=0;i<280;i++)SPARK.push({x:-26+R()*52,z:-6.6+R()*30,ph:R()*TAU,cyc:1+((R()*4)|0),sz:R()})}
export function drawSparkles(c: CanvasRenderingContext2D,t: number): void{for(const s of SPARK){const a=Math.pow(Math.max(0,Math.sin(TAU*s.cyc*t/T+s.ph)),14);if(a<0.03)continue;const p=P(s.x,0.02,s.z);if(p.x<0||p.x>SW||p.y>SH)continue;glint(c,p.x,p.y,(1.5+s.sz*2.5)*pxm(p.z)/55,a)}}
export function groundEllipse(c: CanvasRenderingContext2D,x: number,z: number,rx: number,rz: number,fill: string): void{c.save();faceXf(c,[x,0.01,z],[1,0,0],[0,0,1]);c.beginPath();c.ellipse(0,0,rx,rz,0,0,TAU);c.fillStyle=fill;c.fill();c.restore();c.setTransform(1,0,0,1,0,0)}
export function pool(c: CanvasRenderingContext2D,x: number,z: number,r: number,col: RGB,a: number): void{c.save();c.globalCompositeOperation='lighter';faceXf(c,[x,0.01,z],[1,0,0],[0,0,1]);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore();c.setTransform(1,0,0,1,0,0)}
export function shadowBlob(c: CanvasRenderingContext2D,x: number,z: number,rx: number,rz: number,a: number): void{c.save();faceXf(c,[x,0.01,z],[1,0,0],[0,0,1]);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(30,16,70,'+a+')');g.addColorStop(1,'rgba(30,16,70,0)');c.scale(rx,rz);c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore();c.setTransform(1,0,0,1,0,0)}
`;export{e as default};