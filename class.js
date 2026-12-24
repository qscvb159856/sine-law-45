const keys={4:'BC',6:'ABD',20:'A',22:'D',24:'A',26:'D',30:'A',32:'A',37:'A',38:'C',39:'C',40:'C',41:'A',44:'C'}
function quiz(){
 const ans=keys[page],multi=ans?.length>1
 const opts=[...sheet.querySelectorAll('.opts button')]
 grade.hidden=!opts.length
 if(!opts.length)return
 if(!ans)throw Error('缺少答案 '+page)
 tag.textContent=multi?'多选题':'单选题'
 let done=false
 function paint(){
 let picked='',wrong=false
 opts.forEach((b,i)=>{
 const c='ABCD'[i],s=b.classList.contains('on'),ok=ans.includes(c)
 if(s){picked+=c;if(!ok)wrong=true}
 b.setAttribute('aria-pressed',s)
 b.disabled=done
 b.dataset.mark=!done?'':s?ok?'✓':'×':ok?multi?'漏选':'正确':''
 b.dataset.state=!done?'':s?ok?'yes':'no':ok?multi?'miss':'yes':''
 })
 check.disabled=!picked;check.textContent=done?'重做':'提交检查'
 verdict.textContent=done?(picked===ans?'✓ 正确':wrong?'× 错选 · 正解':'△ 漏选 · 正解')+' '+ans:''
 verdict.style.color=picked===ans?mint:wrong?red:gold
 }
 opts.forEach(b=>b.onclick=()=>{
 if(done)return
 if(!multi)opts.forEach(o=>{if(o!==b)o.classList.remove('on')})
 b.classList.toggle('on');paint()
 })
 check.onclick=()=>{if(done)opts.forEach(b=>b.classList.remove('on'));done=!done;paint()}
 paint()
}
const layers=new Map(), tone=['#ffca68','#75f4c8','#ff8196']
let writing=false,color=0,stroke
function toggleInk(active){
 writing=active;stroke=null
 if(active)stop()
 overlay.style.pointerEvents=active?'auto':'none'
 pencil.classList.toggle('on',active);pencil.setAttribute('aria-pressed',active)
 pencil.textContent=active?'结束手写':'手写批注'
}
function repaint(){
 const ratio=Math.min(devicePixelRatio||1,2)
 for(const el of [paper,overlay]){
 const w=Math.round(el.clientWidth*ratio),h=Math.round(el.clientHeight*ratio)
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 const ctx=el.getContext('2d');ctx.clearRect(0,0,w,h)
 for(const s of layers.get(page)||[])if(s.el===el)trace(ctx,s,0)
 }
}
function trace(ctx,s,start){
 const {width:w,height:h}=s.el
 ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=3*w/s.el.clientWidth;ctx.strokeStyle=s.c;ctx.beginPath()
 for(let i=start;i<s.p.length;i++){
 const [x,y]=s.p[i]
 if(i===start)ctx.moveTo(x*w,y*h)
 ctx.lineTo(x*w+.01,y*h)
 }
 ctx.stroke()
}
function clearInk(){stroke=null;layers.delete(page);repaint()}
for(const el of [paper,overlay]){
 function add(e){
 if(!stroke||stroke.id!==e.pointerId||stroke.el!==el)return
 const r=el.getBoundingClientRect()
 stroke.p.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height])
 trace(el.getContext('2d'),stroke,Math.max(0,stroke.p.length-2))
 }
 el.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 el.setPointerCapture(e.pointerId)
 if(!layers.has(page))layers.set(page,[])
 stroke={el,id:e.pointerId,p:[],c:tone[color]}
 layers.get(page).push(stroke);add(e)
 }
 el.onpointermove=add
 el.onlostpointercapture=e=>{if(stroke?.id===e.pointerId)stroke=null}
 new ResizeObserver(repaint).observe(el)
}
swatch.onclick=()=>{color=(color+1)%tone.length;swatch.style.color=tone[color]}
pencil.onclick=()=>toggleInk(!writing)
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleInk(false)})