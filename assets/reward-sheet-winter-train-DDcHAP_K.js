var e=`// The desktop reward sheet's winter train cut, in TypeScript (the App films tab's "Reward sheet, desktop, winter
// train": public/screens/superbot-xmas-reward-sheet-desktop-winter-train.mp4, a 20 s loop, 1920 x 1366).
//
// A port of films/reward-sheet-winter-train/index.html's script, line for line. The film assembles its script from
// src/part1.js ... part6.js (tools/assemble.mjs) into one module scope; here each part is its own module with real
// imports and exports (index-camera, index-track, index-train, index-land, index-pines, index-scene) and this file is
// part 6's page section: the art, the plate, seek and the live clock. Same constants, beats, springs, seeded randoms
// and draw order, so seek(t) paints the same frame as the rendered MP4 at every t. The markup and styles are
// ts/reward-sheet-winter-train/index.html's (the film page's own); startLive() plays it on its 20 s loop, the poster
// held at 6 s.
//
// The superbot desktop app's reward sheet (the owner's screenshot, the prize grid cleared and the wordmark reading
// "superbot Gifts") with an animated winter village in the grid's place: a toy train lapping a stadium track twice per
// loop under a drifting perspective camera, a Christmas tree, a waving cat snowman, a cabin, lamps, presents that hop,
// the Sleigh Run sleigh past the moon, shooting stars, aurora and three layers of falling snow.

import { fitStage, startLive } from '../runtime/player.ts'
import { CH, CW, IM, RAD, SH, SRC, SW, SX, SY, T, ctx, ctx2d, cv, loadImg, mk, sc, scene, setCam } from './index-camera.ts'
import { buildPatches } from './index-train.ts'
import { buildMoon } from './index-land.ts'
import { buildTints } from './index-pines.ts'
import { drawScene } from './index-scene.ts'

// ---------- page ----------
let PLATE: HTMLCanvasElement|null=null
/** The reward sheet screenshot with the grid area cleared to the page black (the scene's card is drawn over it each
 *  frame). */
function buildPlate(): void{const p=mk(CW,CH),c=ctx2d(p);c.drawImage(IM.base,0,0);c.fillStyle='#0a0a0a';c.fillRect(336,128,1576,484);PLATE=p}
/** The generated art (assets/gen2/<name>.png). */
const GEN=['loco','wagonP','wagonR','snowman','tree','pine','candy','holly','drift','cabin','lamp','presents','mountains'] as const
async function init(): Promise<void>{
  const ent=Object.entries(SRC);const imgs=await Promise.all(ent.map(([,f])=>loadImg('assets/sprites/'+f+'.png')));ent.forEach(([k],i)=>IM[k]=imgs[i])
  const g=await Promise.all(GEN.map(k=>loadImg('assets/gen2/'+k+'.png')));GEN.forEach((k,i)=>IM[k]=g[i])
  IM.base=await loadImg('assets/base-gifts.png')
  for(const k in IM){try{await IM[k].decode()}catch{/* drawn as loaded */}}
  buildMoon(); buildPlate(); buildPatches(); buildTints()
}
const ready=init()
function card(c: CanvasRenderingContext2D,x: number,y: number,w: number,h: number,r: number): void{c.beginPath();c.roundRect(x,y,w,h,r)}
let lastT=0
async function seek(t: number): Promise<void>{
  await ready; lastT=t; const tt=((t%T)+T)%T; setCam(tt); drawScene(tt)
  ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='source-over'; if(PLATE)ctx.drawImage(PLATE,0,0)
  ctx.save(); card(ctx,SX,SY,SW,SH,RAD); ctx.clip(); ctx.drawImage(scene,SX,SY,SW,SH); ctx.restore()
  ctx.save(); card(ctx,SX+0.75,SY+0.75,SW-1.5,SH-1.5,RAD); ctx.strokeStyle='rgba(255,255,255,0.14)'; ctx.lineWidth=1.5; ctx.stroke(); ctx.restore()
}

// ---------- live: fitted to the window, painted at the size it is shown ----------
// The film page shows its canvas at its own size (the renderer's viewport is the frame); here it is also fitted to
// the window, centred, so it plays whole in the assets page's iframe tile. At the frame size it sits at 0, 0, scale 1.
cv.style.position='absolute'
cv.style.width=CW+'px'
cv.style.height=CH+'px'
fitStage(cv,CW,CH)

/** The live render scale: played live, the page and the scene are painted into backing stores at the size they are
 *  shown (the fitted scale times the device pixel ratio, never above the film's own size), so a 450 x 320 tile paints
 *  about a twentieth of the film's pixels. Every setTransform on the two contexts is premultiplied by it, so the same
 *  drawing code paints the same picture, smaller. Under the renderer, and for a held ?t= frame, it stays 1 and
 *  nothing is patched: seek(t) paints exactly the film's frame. */
let RS=1
function scaleTransforms(g: CanvasRenderingContext2D): void{
  const set=CanvasRenderingContext2D.prototype.setTransform
  Object.defineProperty(g,'setTransform',{value:(a: number,b: number,c: number,d: number,e: number,f: number): void=>set.call(g,{a:a*RS,b:b*RS,c:c*RS,d:d*RS,e:e*RS,f:f*RS})})
}
function renderScale(): void{
  const q=Math.min(1,Math.min(innerWidth/CW,innerHeight/CH)*(devicePixelRatio||1))
  if(q===RS)return
  RS=q
  cv.width=Math.ceil(CW*q); cv.height=Math.ceil(CH*q)
  scene.width=Math.ceil(SW*q); scene.height=Math.ceil(SH*q)
  void seek(lastT)
}
if(!window.__RENDER__&&!new URLSearchParams(location.search).has('t')){
  scaleTransforms(ctx); scaleTransforms(sc)
  renderScale()
  addEventListener('resize',renderScale)
}

/** The film's length: the MP4 on the page is this long and loops. */
const DUR=T
startLive({ dur: DUR, posterT: 6, seek })
`;export{e as default};