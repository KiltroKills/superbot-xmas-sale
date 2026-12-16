var e=`// The winter train reward sheet, part 5 of 6: pines, the tree and the snowman (src/part5.js of
// films/reward-sheet-winter-train, ported line for line): the tinted far art, the near pines, the Christmas tree with
// its lights, light chase and star, and the waving cat snowman. Each is a depth-sorted object the scene draws in
// order (part 6).

import { mulberry32 } from '../runtime/motion.ts'
import { type RGB, IM, P, SW, T, TAU, clamp, ctx2d, mk, pxm, sc, since } from './index-camera.ts'
import { type Hop, glint, glow, hopState, sprite } from './index-train.ts'
import { MTN_T, PINE_T, shadowBlob } from './index-land.ts'

/** Something in the scene the painter's sort orders by depth z (farthest first). */
export interface DrawObj {
  z: number
  draw: () => void
}

// ---------- illustrated props ----------
/** Tints the mountains and the pine (at half size) toward the night for the far ranges and hills. */
export function buildTints(): void{
  for(const [a,col] of [[0.5,'rgb(14,9,34)'],[0.22,'rgb(22,14,48)']] as const){const im=IM.mountains;const c=mk(im.width,im.height),g=ctx2d(c);g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=a;g.fillStyle=col;g.fillRect(0,0,c.width,c.height);MTN_T.push(c)}
  for(const [a,col] of [[0.72,'rgb(14,9,34)'],[0.5,'rgb(22,16,52)']] as const){const im=IM.pine;const c=mk(im.width>>1,im.height>>1),g=ctx2d(c);g.drawImage(im,0,0,c.width,c.height);g.globalCompositeOperation='source-atop';g.globalAlpha=a;g.fillStyle=col;g.fillRect(0,0,c.width,c.height);PINE_T.push(c)}
}
/** The near pines: [x, z, height] (m). */
export const NEAR_PINES: readonly (readonly [x: number, z: number, h: number])[]=[[-17.4,2.6,4.6],[-19.6,7.6,5.6],[-14.2,13.2,4.8],[-21.6,12.4,6.0],[-11.0,16.2,4.0],[16.6,2.4,4.6],[18.9,7.4,5.8],[14.8,12.6,5.0],[20.8,13.2,5.8],[10.6,16.6,4.2],[-6.8,15.2,3.6],[7.2,14.6,3.8],[-1.8,18.4,3.2],[2.8,19.4,3.4],[-24,4,5.2],[24.5,4.5,5.0],[-9.0,19.5,3.8],[12.5,19.8,4.0]]
export function pineObj(x: number,z: number,h: number,i: number): DrawObj{const p=P(x,0,z);return {z:p.z,draw:()=>{const p=P(x,0,z);const s=pxm(p.z);if(p.x+h*s<0||p.x-h*s>SW)return
  shadowBlob(sc,x+0.4,z,h*0.32,h*0.2,0.32)
  sprite(sc,IM.pine,[x,0,z],h,{flip:i%2===1,rot:0.012*Math.sin(TAU*2*t_now/T+i)})}}}
let t_now=0
/** The instant the scene is painting (the pines sway on it): set by drawScene before it draws. */
export function setTNow(t: number): void{t_now=t}
export const TREE={x:0,z:0.9,h:5.4} as const
interface TreeLight {
  /** across the tree (fraction of its width) and up it (fraction of its height) */
  u: number
  v: number
  col: RGB
  ph: number
  cyc: number
}
const TREE_LIGHTS: TreeLight[]=[];{const R=mulberry32(303);const cols: RGB[]=[[255,213,74],[255,77,109],[94,240,214],[211,107,255],[255,255,255]]
  for(let i=0;i<46;i++){const v=0.12+R()*0.72;const half=0.42*(1-(v-0.12)/0.9);TREE_LIGHTS.push({u:(R()*2-1)*half,v,col:cols[i%5],ph:R()*TAU,cyc:2+((R()*4)|0)})}}
export function treeObj(t: number): DrawObj{const p=P(TREE.x,0,TREE.z);return {z:p.z,draw:()=>{
  const p=P(TREE.x,0,TREE.z),s=pxm(p.z), im=IM.tree, H=TREE.h*s, Wd=H*im.width/im.height
  const chase=[7.5,17.5].map(t0=>since(t,t0)).find(d=>d<1.6)
  const flare=chase===undefined?0:Math.sin(Math.PI*clamp(chase/1.6,0,1))
  sprite(sc,im,[TREE.x,0,TREE.z],TREE.h,{sy:1+0.008*Math.sin(TAU*2*t/T)})
  for(const L of TREE_LIGHTS){let a=0.25+0.75*Math.pow(Math.max(0,Math.sin(TAU*L.cyc*t/T+L.ph)),3);if(chase!==undefined){a=Math.max(a,1-Math.min(1,Math.abs(L.v-chase/1.4)/0.12))}
    const x=p.x+L.u*Wd, y=p.y-L.v*H; glow(sc,x,y,0.28*s*a,L.col,0.6*a); if(a>0.8)glint(sc,x,y,0.16*s*a,(a-0.8)*4)}
  const sx=p.x, sy=p.y-H*0.955; glow(sc,sx,sy,(1.0+0.9*flare)*s,[255,214,110],0.55+0.3*flare)
  glint(sc,sx,sy,(0.45+0.8*flare)*s,0.35+0.65*flare)
}}}
export const SNOWMAN={x:6.3,z:-5.15,h:2.55} as const
export function snowmanObj(t: number): DrawObj{const p=P(SNOWMAN.x,0,SNOWMAN.z);return {z:p.z,draw:()=>{
  const ds=[1.5,11.5].map(t0=>since(t,t0)).find(d=>d<2.6)
  let hs: Hop={hy:0,sx:1,sy:1,rot:0}; if(ds!==undefined){const d2=ds%1.3; hs=hopState(d2)}
  shadowBlob(sc,SNOWMAN.x+0.2,SNOWMAN.z,0.95*(1-0.25*hs.hy),0.55,0.45)
  const sway=0.035*Math.sin(TAU*4*t/T)+(ds!==undefined?0.05*Math.sin(TAU*ds/0.65):0)
  sprite(sc,IM.snowman,[SNOWMAN.x,0.3*hs.hy,SNOWMAN.z],SNOWMAN.h,{rot:sway,sx:hs.sx,sy:hs.sy*(1+0.012*Math.sin(TAU*5*t/T))})
}}}
`;export{e as default};