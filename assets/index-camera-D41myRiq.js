var e=`// The winter train reward sheet, part 1 of 6: the frame, the camera and the shared helpers (src/part1.js of
// films/reward-sheet-winter-train, ported line for line): the page and scene sizes, colour and vector helpers, the
// scene canvases, the perspective camera, the art registry, the brand split edge and the faceted solids.
//
// The solids (boxS, prismU, prismY, drawSolid), the split edge (chroma) and faceImage are kept from the original
// script, where the scene no longer calls them either (the train became illustrated sprites, part 3).

/** An RGB triple (0-255) or a world point / direction (metres). */
export type Vec3 = [number, number, number]
export type RGB = readonly [number, number, number]
/** A world point projected by the camera: screen x, y (scene px) and its depth along the view axis. */
export interface Proj {
  x: number
  y: number
  z: number
}
/** A screen box: left, top, right, bottom. */
export type BBox = [number, number, number, number]
/** An image the scene draws scaled (a loaded PNG or a canvas made from one). */
export type Art = HTMLImageElement | HTMLCanvasElement

export const CW=1920, CH=1366, SX=366, SY=140, SW=1520, SH=457, RAD=16
export const T=20, LAP=10, TAU=Math.PI*2
export const CYAN='#5ef0d6', MAG='#cf3cf0'
export const clamp=(v: number,a: number,b: number): number=>v<a?a:v>b?b:v
export const lerp=(a: number,b: number,t: number): number=>a+(b-a)*t
export const sstep=(a: number,b: number,x: number): number=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)}
export const dot=(a: Vec3,b: Vec3): number=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const add=(a: Vec3,b: Vec3): Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a: Vec3,b: Vec3): Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a: Vec3,s: number): Vec3=>[a[0]*s,a[1]*s,a[2]*s]
export const norm=(a: Vec3): Vec3=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
const HEXC: Record<string, Vec3>={}
export const hex=(h: string): Vec3=>HEXC[h]||(HEXC[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)])
export const rgba=(c: RGB,a?: number): string=>'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:a)+')'
export const mixc=(a: RGB,b: RGB,k: number): Vec3=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)]
export const since=(t: number,t0: number): number=>((t-t0)%T+T)%T
export const wrapL=(t: number,t0: number): number=>((t-t0)%LAP+LAP)%LAP
export const UP: Vec3=[0,1,0]

/** The scene's 2D contexts are made with willReadFrequently (software raster), as in the film page: on the renderer's
 *  SwiftShader GPU the same frames take about 30x longer and the renderer can crash (the film's README). Played live,
 *  the page paints them at the size they are shown (index.ts, the live render scale). */
export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g=c.getContext('2d',{willReadFrequently:true})
  if(!g) throw new Error('reward-sheet-winter-train: no 2D context')
  return g
}
export const cv=document.getElementById('c') as HTMLCanvasElement, ctx=ctx2d(cv)
export function mk(w: number,h: number): HTMLCanvasElement{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export const scene=mk(SW,SH), sc=ctx2d(scene)
export const scr=mk(SW,SH), xc=ctx2d(scr)
export const tnt=mk(SW,SH), tc=ctx2d(tnt)

// ---------- camera ----------
export interface Camera {
  x: number
  y: number
  z: number
  /** focal length (px) */
  f: number
  cx: number
  cy: number
  /** sine and cosine of the downward pitch */
  s: number
  c: number
}
export const cam: Camera={x:0,y:4.2,z:-17,f:880,cx:SW/2,cy:SH*0.5,s:0,c:1}
export function setCam(t: number): void{
  const ph=TAU*t/T
  cam.x=0.9*Math.sin(ph)
  cam.y=4.2+0.12*Math.sin(2*ph+0.7)
  cam.z=-17+0.45*Math.sin(ph+1.3)
  const p=7.5*Math.PI/180; cam.s=Math.sin(p); cam.c=Math.cos(p)
}
export function P(x: number,y: number,z: number): Proj{const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z;const zc=-dy*cam.s+dz*cam.c;const yc=dy*cam.c+dz*cam.s;return {x:cam.cx+cam.f*dx/zc,y:cam.cy-cam.f*yc/zc,z:zc}}
export const Pv=(v: Vec3): Proj=>P(v[0],v[1],v[2])
export const camPos=(): Vec3=>[cam.x,cam.y,cam.z]
export const pxm=(zc: number): number=>cam.f/zc

// ---------- assets ----------
/** The pack's own sprites (assets/sprites/<file>.png), by the name the scene draws them under. */
export const SRC: Readonly<Record<string, string>>={santa:'santa',elf:'elf',reindeer:'reindeer',giftcat:'giftcat',duo:'duo',stacked:'stacked',pile:'pile',heap:'heap',mound:'mound',icon:'icon',sleigh:'sleigh',
 coins1:'gift-open-1000',coins2:'gift-open-10000',deck1:'image-pack-10',deck2:'image-pack-50',vid1:'video-pack-5',vid2:'video-pack-10',crown1:'free-plus-1-day',crown2:'free-plus-3-days'}
/** Every loaded image, by name (filled by the page's init before the first frame). */
export const IM: Record<string, HTMLImageElement>={}
export function loadImg(src: string): Promise<HTMLImageElement>{return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('img '+src));i.src=src})}

// ---------- brand split edge (cyan up-left, magenta down-right) ----------
export function chroma(bb: BBox,off: number,fn: (c: CanvasRenderingContext2D)=>void): void{
  const m=Math.ceil(off)+3
  const x0=Math.max(0,Math.floor(bb[0]-m)), y0=Math.max(0,Math.floor(bb[1]-m))
  const x1=Math.min(SW,Math.ceil(bb[2]+m)), y1=Math.min(SH,Math.ceil(bb[3]+m))
  const w=x1-x0, h=y1-y0; if(w<=0||h<=0) return
  xc.setTransform(1,0,0,1,0,0); xc.globalCompositeOperation='source-over'; xc.globalAlpha=1; xc.clearRect(x0,y0,w,h)
  xc.save(); fn(xc); xc.restore(); xc.setTransform(1,0,0,1,0,0)
  tc.globalCompositeOperation='copy'; tc.drawImage(scr,x0,y0,w,h,x0,y0,w,h)
  tc.globalCompositeOperation='source-in'; tc.fillStyle=MAG; tc.fillRect(x0,y0,w,h)
  sc.drawImage(tnt,x0,y0,w,h,x0+off,y0+off*0.6,w,h)
  tc.fillStyle=CYAN; tc.fillRect(x0,y0,w,h)
  sc.drawImage(tnt,x0,y0,w,h,x0-off,y0-off*0.6,w,h)
  sc.drawImage(scr,x0,y0,w,h,x0,y0,w,h)
}
export const offAt=(zc: number): number=>clamp(1.0+26/zc,1.2,3.2)
export function bbOf(pts: readonly Proj[],pad?: number): BBox{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){if(p.x<a)a=p.x;if(p.y<b)b=p.y;if(p.x>c)c=p.x;if(p.y>d)d=p.y}pad=pad||0;return [a-pad,b-pad,c+pad,d+pad]}

// ---------- solids ----------
/** A local frame on the ground: a centre and the heading (dir) with its left-hand normal (perp). */
export interface Frame {
  cx: number
  cz: number
  dir: Vec3
  perp: Vec3
}
/** Paints a face's decoration in the face's own plane (y up, metres, centred on F.o). */
export type FaceDeco = (c: CanvasRenderingContext2D, F: Face) => void
/** One flat face of a solid: its corners, normal, centre, in-plane axes and half sizes, fill colour and decoration. */
export interface Face {
  k: string
  pts: Vec3[]
  n: Vec3
  o: Vec3
  ax?: Vec3
  ay?: Vec3
  hx?: number
  hy?: number
  uc?: number
  col?: string
  deco?: FaceDeco
  /** a wall's top edge (wallSet), for its rim */
  top?: [Vec3, Vec3]
}
export interface Solid {
  center: Vec3
  faces: Face[]
}
export const LD=norm([0.5,0.82,-0.28]); export const SHADOW: RGB=[34,18,74]
export function shade(col: string,n: Vec3): string{const b=hex(col);const d=clamp(dot(n,LD),0,1);let r=mixc(b,SHADOW,(1-d)*0.5);if(n[1]>0.9)r=mixc(r,[255,255,255],0.08);return rgba(r)}
export function Lw(f: Frame,u: number,w: number,y: number): Vec3{return [f.cx+u*f.dir[0]+w*f.perp[0], y, f.cz+u*f.dir[2]+w*f.perp[2]]}
export function frameAt(x: number,z: number,yaw: number): Frame{const d: Vec3=[Math.cos(yaw),0,Math.sin(yaw)];return {cx:x,cz:z,dir:d,perp:[-d[2],0,d[0]]}}
export function faceXf(c: CanvasRenderingContext2D,o: Vec3,ax: Vec3,ay: Vec3): void{const e=0.01;const p0=Pv(o),px=Pv(add(o,mul(ax,e))),py=Pv(add(o,mul(ay,e)));c.setTransform((px.x-p0.x)/e,(px.y-p0.y)/e,(py.x-p0.x)/e,(py.y-p0.y)/e,p0.x,p0.y)}
export function visible(F: Face): boolean{return dot(F.n,sub(camPos(),F.o))>0}
export function polyPath(c: CanvasRenderingContext2D,pp: readonly Proj[]): void{c.beginPath();for(let i=0;i<pp.length;i++){const q=pp[i];if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y)}c.closePath()}
export function drawF(c: CanvasRenderingContext2D,F: Face,fill?: string): Proj[]{
  const pp=F.pts.map(Pv); c.setTransform(1,0,0,1,0,0); polyPath(c,pp)
  c.fillStyle=fill||shade(F.col??'#000000',F.n); c.fill(); c.strokeStyle=c.fillStyle; c.lineWidth=0.7; c.stroke()
  if(F.deco&&F.ax&&F.ay){c.save();c.clip();faceXf(c,F.o,F.ax,F.ay);F.deco(c,F);c.restore();c.setTransform(1,0,0,1,0,0)}
  return pp
}
export function boxS(f: Frame,u0: number,u1: number,w0: number,w1: number,y0: number,y1: number,col: string,deco?: FaceDeco): Solid{
  const p=(u: number,w: number,y: number): Vec3=>Lw(f,u,w,y), D=f.dir, Pp=f.perp, nD=mul(D,-1), nP=mul(Pp,-1)
  const uc=(u0+u1)/2, wc=(w0+w1)/2, yc=(y0+y1)/2, hu=(u1-u0)/2, hw=(w1-w0)/2, hy=(y1-y0)/2
  return {center:p(uc,wc,yc),faces:[
   {k:'s+',pts:[p(u0,w1,y0),p(u1,w1,y0),p(u1,w1,y1),p(u0,w1,y1)],n:Pp,o:p(uc,w1,yc),ax:D,ay:UP,hx:hu,hy,col,deco},
   {k:'s-',pts:[p(u1,w0,y0),p(u0,w0,y0),p(u0,w0,y1),p(u1,w0,y1)],n:nP,o:p(uc,w0,yc),ax:D,ay:UP,hx:hu,hy,col,deco},
   {k:'e+',pts:[p(u1,w1,y0),p(u1,w0,y0),p(u1,w0,y1),p(u1,w1,y1)],n:D,o:p(u1,wc,yc),ax:Pp,ay:UP,hx:hw,hy,col,deco},
   {k:'e-',pts:[p(u0,w0,y0),p(u0,w1,y0),p(u0,w1,y1),p(u0,w0,y1)],n:nD,o:p(u0,wc,yc),ax:nP,ay:UP,hx:hw,hy,col,deco},
   {k:'t',pts:[p(u0,w0,y1),p(u1,w0,y1),p(u1,w1,y1),p(u0,w1,y1)],n:UP,o:p(uc,wc,y1),ax:D,ay:Pp,hx:hu,hy:hw,col,deco}]}
}
export function prismU(f: Frame,u0: number,u1: number,yc: number,r: number,n: number,col: string,deco?: FaceDeco,capDeco?: FaceDeco): Solid{
  const faces: Face[]=[]
  for(let k=0;k<n;k++){const a0=k/n*TAU,a1=(k+1)/n*TAU,am=(a0+a1)/2
    const w0=r*Math.cos(a0),y0=yc+r*Math.sin(a0),w1=r*Math.cos(a1),y1=yc+r*Math.sin(a1)
    const nl=norm(add(mul(f.perp,Math.cos(am)),[0,Math.sin(am),0]))
    const tang=norm(sub(Lw(f,0,w1,y1),Lw(f,0,w0,y0)))
    faces.push({k:'p'+k,pts:[Lw(f,u0,w0,y0),Lw(f,u1,w0,y0),Lw(f,u1,w1,y1),Lw(f,u0,w1,y1)],n:nl,o:Lw(f,(u0+u1)/2,(w0+w1)/2,(y0+y1)/2),ax:f.dir,ay:tang,hx:(u1-u0)/2,hy:Math.hypot(w1-w0,y1-y0)/2,uc:(u0+u1)/2,col,deco})}
  const cap=(u: number): Vec3[]=>Array.from({length:n},(_,k)=>{const a=k/n*TAU;return Lw(f,u,r*Math.cos(a),yc+r*Math.sin(a))})
  faces.push({k:'c+',pts:cap(u1),n:f.dir,o:Lw(f,u1,0,yc),ax:f.perp,ay:UP,hx:r,hy:r,col,deco:capDeco})
  faces.push({k:'c-',pts:cap(u0).reverse(),n:mul(f.dir,-1),o:Lw(f,u0,0,yc),ax:mul(f.perp,-1),ay:UP,hx:r,hy:r,col})
  return {center:Lw(f,(u0+u1)/2,0,yc),faces}
}
export function prismY(f: Frame,u: number,w: number,r0: number,r1: number,y0: number,y1: number,n: number,col: string,topCol?: string): Solid{
  const faces: Face[]=[]; const c0=Lw(f,u,w,0)
  const at=(a: number,r: number,y: number): Vec3=>{const d=add(mul(f.dir,Math.cos(a)),mul(f.perp,Math.sin(a)));return [c0[0]+d[0]*r,y,c0[2]+d[2]*r]}
  for(let k=0;k<n;k++){const a0=k/n*TAU,a1=(k+1)/n*TAU,am=(a0+a1)/2;const d=add(mul(f.dir,Math.cos(am)),mul(f.perp,Math.sin(am)))
    const nl=norm([d[0],(r0-r1)/(y1-y0),d[2]])
    faces.push({k:'y'+k,pts:[at(a0,r0,y0),at(a1,r0,y0),at(a1,r1,y1),at(a0,r1,y1)],n:nl,o:at(am,(r0+r1)/2,(y0+y1)/2),col})}
  faces.push({k:'t',pts:Array.from({length:n},(_,k)=>at(k/n*TAU,r1,y1)),n:UP,o:[c0[0],y1,c0[2]],col:topCol||col})
  return {center:[c0[0],(y0+y1)/2,c0[2]],faces}
}
export function drawSolid(c: CanvasRenderingContext2D,S: Solid): void{const fs=S.faces.filter(visible);fs.sort((a,b)=>Pv(b.o).z-Pv(a.o).z);for(const F of fs)drawF(c,F)}
export function faceImage(c: CanvasRenderingContext2D,img: Art,x: number,y: number,w: number,h: number): void{c.save();c.translate(x,y);c.scale(1,-1);c.drawImage(img,-w/2,-h/2,w,h);c.restore()}
`;export{e as default};