let panX=0,panY=0
const lensBar=document.createElement('div')
lensBar.id='lens'
lensBar.innerHTML='<button aria-label="缩小">−</button><input aria-label="图形缩放百分比" type="range" min="30" max="300" value="100"><button aria-label="放大">＋</button><output>100%</output><button title="缩放复位" aria-label="缩放复位">⟲</button>'
stage.append(lensBar)
const [smaller,magnify,larger,percent,homeLens]=lensBar.children
function syncCamera(){
 const value=Math.round(100*zoomLab)
 if(percent.textContent!==value+'%'){percent.textContent=value+'%';magnify.value=value}
}
function camera(){
 if(!hasLab||freeMode||!plot.clientWidth)return null
 const a=plot.getBoundingClientRect(),b=overlay.getBoundingClientRect()
 return {l:a.left-b.left,t:a.top-b.top,w:a.width,h:a.height,z:scale,cx:a.left-b.left+a.width*(.5+panX),cy:a.top-b.top+a.height*(.5+panY)}
}
// Split every original stroke at the viewport boundary. Only its plot portion moves.
function replayInk(s){
 const a=s.camera,b=camera(),c=ctxInk
 if(!a||!b)return trace(s,0,s!==stroke)
 const sx=c.canvas.width/s.w,sy=c.canvas.height/s.h
 c.save();c.beginPath();c.rect(0,0,c.canvas.width,c.canvas.height);c.rect(a.l*sx,a.t*sy,a.w*sx,a.h*sy);c.clip('evenodd')
 trace(s,0,s!==stroke);c.restore()
 c.save();c.scale(c.canvas.width/overlay.clientWidth,c.canvas.height/overlay.clientHeight)
 c.beginPath();c.rect(b.l,b.t,b.w,b.h);c.clip()
 c.translate(b.cx,b.cy);c.scale(b.z/a.z,b.z/a.z);c.translate(-a.cx,-a.cy)
 c.beginPath();c.rect(a.l,a.t,a.w,a.h);c.clip()
 c.scale(1/sx,1/sy);trace(s,0,s!==stroke);c.restore()
}
function lensMove(z,X=0,Y=0,dx=0,dy=0){
 if(stroke||!plot.clientWidth)return
 const nextZoom=clamp(z,.3,3),r=nextZoom/zoomLab
 panX=clamp(panX*r+(X*(1-r)+dx)/plot.clientWidth,-nextZoom*.48,nextZoom*.48)
 panY=clamp(panY*r+(Y*(1-r)+dy)/plot.clientHeight,-nextZoom*.48,nextZoom*.48)
 zoomLab=nextZoom;draw();repaint()
}
smaller.onclick=()=>lensMove(zoomLab-.1)
larger.onclick=()=>lensMove(zoomLab+.1)
magnify.oninput=()=>lensMove(+magnify.value/100)
homeLens.onclick=()=>{panX=panY=0;lensMove(1)}
function localPoint(e){
 const r=plot.getBoundingClientRect()
 return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
}
main.addEventListener('wheel',e=>{
 if(!hasLab||freeMode||!plot.clientWidth||e.target.closest('#lens'))return
 const p=localPoint(e)
 if(abs(p.x)>plot.clientWidth/2||abs(p.y)>plot.clientHeight/2)return
 e.preventDefault();lensMove(zoomLab*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0016),p.x,p.y)
},{passive:false})
const fingers=new Map()
function pair(){
 const [a,b]=fingers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(1,hypot(a.x-b.x,a.y-b.y))}
}
main.addEventListener('pointerdown',e=>{
 if(e.target!==plot&&!(e.target===overlay&&e.pointerType==='touch'&&onlyPen))return
 const p=localPoint(e)
 if(stroke||!plot.clientWidth||abs(p.x)>plot.clientWidth/2||abs(p.y)>plot.clientHeight/2||fingers.size>=2)return
 stop();fingers.set(e.pointerId,p);e.target.setPointerCapture(e.pointerId)
},true)
main.addEventListener('pointermove',e=>{
 const old=fingers.get(e.pointerId)
 if(!old)return
 const p=localPoint(e),prevPair=fingers.size===2&&pair()
 fingers.set(e.pointerId,p)
 if(prevPair){
  const now=pair()
  lensMove(zoomLab*now.d/prevPair.d,prevPair.x,prevPair.y,now.x-prevPair.x,now.y-prevPair.y)
  for(const q of fingers.values())q.pinched=true
 }else if(old.pinched)p.pinched=true
 else if(e.shiftKey)lensMove(zoomLab,0,0,p.x-old.x,p.y-old.y)
 else if(!writing){
  touched=true
  moveFigure({movementX:p.x-old.x,movementY:p.y-old.y},(p.x-panX*plot.clientWidth)/scale+300,(p.y-panY*plot.clientHeight)/scale+205)
 }
},true)
for(const name of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(name,e=>fingers.delete(e.pointerId),true)
window.addEventListener('blur',()=>fingers.clear())