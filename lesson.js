let freeMode=false
const freePages=new Set(),records=new Map()
const inkKey=()=>freeMode?'black'+page:page
function resetPage(){
 layers.delete(page);layers.delete('black'+page);freePages.delete(page)
 k=0;records.delete(page);go(n)
}
function modeBoard(v,leaving=false){
 if(v===freeMode)return
 stop();finishInk()
 freeMode=v
 if(!leaving){if(v)freePages.add(page);else freePages.delete(page)}
 main.classList.toggle('free',v)
 slate.hidden=!v
 
 guide.classList.toggle('on',!v);freeBtn.classList.toggle('on',v)
 guide.setAttribute('aria-pressed',!v);freeBtn.setAttribute('aria-pressed',v)
 toggleInk(false)
 if(leaving)return
 if(v){
 note.dataset.was=note.textContent;note.textContent='点画笔可跨栏书写'
 prev.textContent='← 上一页';next.textContent='下一页 →';prev.disabled=!n;next.disabled=n===44
 }else{
 note.textContent=note.dataset.was
 prev.textContent='← 上一步';prev.disabled=!n&&!k;next.disabled=n===44&&k===steps.length
 next.textContent=k===steps.length?(n===44?'本讲结束':'下一页 →'):'下一步 →'
 }
 repaint();fit()
}
guide.classList.add('on');guide.setAttribute('aria-pressed','true')
function anglePick(a){ang=a;setU(u)}
function axisRow(p,obt=false){
 const rev=p===25,dual=p===24
 const labels=rev?['2','4√3']:dual?['1','√2']:['√3','2']
 const sites=obt?[166,350,438]:[86,162,256,350,438],counts=obt?'001':rev?'11210':'01211'
 const y0=rev?59:37
 let body='<path d="M18 '+y0+'H508m-9 -7 9 7 -9 7" fill="none" stroke="currentColor" stroke-width="2"/>'
 const txt=(x,y,str,c='currentColor')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'">'+str+'</text>'
 body+=txt(18,y0-13,0)+txt(523,y0-7,dual?'b':'x')+'<circle cx="18" cy="'+y0+'" r="5" fill="#101b29" stroke="currentColor"/>'
 sites.forEach((x,i)=>{
 const col=['#a6bace','#75f4c8','#fb7185'][counts[i]]
 if(i%2){
 body+='<circle cx="'+x+'" cy="'+y0+'" r="6" fill="'+(obt?'#101b29':col)+'" stroke="'+col+'" stroke-width="2"/>'
 body+=txt(x,y0-13,rev&&x===350?'3':labels[x===350?1:0])
 if(rev&&x===350)body+=txt(x,21,labels[1])+'<path d="M325 26H375" stroke="currentColor" stroke-width="2"/>'
 }else body+='<path d="M'+(i?sites[i-1]+10:27)+' '+y0+'H'+(i===sites.length-1?494:sites[i+1]-10)+'" stroke="'+col+'" stroke-width="5"/>'
 body+=txt(x,y0+31,counts[i]+'解',col)
 })
 return '<button class="axis" '+(dual?'onclick="anglePick('+(obt?120:45)+')"':'tabindex="-1"')+' data-obt="'+obt+'"><strong>'+(dual?obt?'B · 120°':'A · 45°':rev?'邻边 x':'对边 x')+'</strong><svg viewBox="0 0 540 '+(y0+38)+'" text-anchor="middle" font-size="22">'+body+'<line y1="'+(y0-10)+'" y2="'+(y0+10)+'" stroke="#ffca68" stroke-width="3" vector-effect="non-scaling-stroke"/></svg></button>'
}
function drawAxes(){
 if(![23,24,25,26,27].includes(page)||k!==steps.length)return
 const dual=page===24,rev=page===25,obt=ang>=90
 const lo=dual?1:rev?2:2*sin(ang*PI/180),hi=dual?r2:rev?4/r3:2
 let key=[page,dual?'both':ang].join('-')
 if(rulers.firstElementChild?.dataset.key!==key){
 rulers.innerHTML=dual?axisRow(page)+axisRow(page,true):axisRow(page,obt)
 rulers.firstElementChild.dataset.key=key
 }
 for(const row of rulers.children){
 const active=(row.dataset.obt==='true')===obt
 row.setAttribute('aria-pressed',active)
 const l=row.querySelector('line');l.style.display=active?'':'none'
 if(!active)continue
 const px=u>=hi?350+147*(u-hi)/(3.2-hi):obt?18+332*u/hi:u<=lo?18+144*u/lo:162+188*(u-lo)/(hi-lo)
 l.setAttribute('x1',px);l.setAttribute('x2',px)
 }
 if(dual)for(const el of tools.querySelectorAll('button'))if(el.textContent.includes('°'))el.setAttribute('aria-pressed',el.textContent.includes(ang+'°'))
}
function remember(){
 if(!page)return
 const prevRecord=records.get(page)
 if(!k&&prevRecord)return
 records.set(page,{progress:k,question:sheet.innerHTML,steps:k?board.innerHTML:'',axis:k===steps.length?rulers.innerHTML:'',compact:sheet.className})
}
function hasMarks(key){
 let h=layers.get(key)||[]
 return h.slice(h.map(s=>!!s.clear).lastIndexOf(true)+1).some(s=>!s.erase)
}
function usedPages(){
 return order.filter(id=>hasMarks(id)||hasMarks('black'+id)||(withSteps.checked&&records.get(id)?.steps))
}
function openExport(){
 stop();finishInk();remember()
 function update(){
 let num=usedPages().length
 scopeInfo.textContent='本次有板书 '+num+' 页　·　当前第 '+(n+1)+' 页'
 const all=pdfBox.querySelector('[value=used]')
 all.disabled=!num
 if(!num)pdfBox.querySelector('[value=single]').checked=true
 }
 withSteps.onchange=update;update()
 pdfBox.showModal()
}
const layouts=new Map()
function captureQuestion(){
 const r=sheet.getBoundingClientRect(),box=overlay.getBoundingClientRect()
 const stamp=[box.width,box.height,r.width,sheet.scrollTop,document.body.className,verdict.textContent].join('/')
 if(layouts.get(page)?.stamp===stamp)return
 const clone=sheet.cloneNode(true);clone.removeAttribute('id')
 const nodes=[sheet,...sheet.querySelectorAll('h2,small,.opts,button,b,img')]
 const targets=[clone,...clone.querySelectorAll('h2,small,.opts,button,b,img')]
 nodes.forEach((el,i)=>{
  const style=getComputedStyle(el),dst=targets[i]
  for(const prop of ['font-size','line-height','padding','margin','gap','display','border-width','border-style','grid-template-columns','width','height','max-height','font-weight','text-align','letter-spacing','flex-direction','align-items'])dst.style.setProperty(prop,style.getPropertyValue(prop),'important')
  dst.style.borderColor='transparent'
  if(el.tagName==='BUTTON'){dst.className='';for(const a of ['disabled','data-mark','data-state'])dst.removeAttribute(a)}
 })
 Object.assign(clone.style,{position:'absolute',top:r.top-box.top+'px',left:r.left-box.left+'px',overflow:'hidden'})
 layouts.set(page,{stamp,w:box.width,h:box.height,html:clone.outerHTML})
}
function paperInk(key,full=false){
 let h=layers.get(key),s=h[h.length-1]
 const canvas=document.createElement('canvas')
 canvas.width=1500;canvas.height=Math.round(1500*s.h/s.w)
 const c=canvas.getContext('2d')
 const inks=['#92500a','#007964','#bf264c','#142031']
 for(const item of h)if(item.clear)c.clearRect(0,0,canvas.width,canvas.height)
 else trace({...item,c:inks[tone.indexOf(item.c)]||'#142031'},0,true,c)
 let top=0,bottom=canvas.height-1;const w=canvas.width,buf=new Uint32Array(c.getImageData(0,0,w,canvas.height).data.buffer)
 const blank=y=>!buf.subarray(y*w,(y+1)*w).some(Boolean)
 while(top<=bottom&&blank(top))top++;while(bottom>top&&blank(bottom))bottom--
 if(top>bottom)return document.createDocumentFragment()
 top=full?0:Math.max(0,top-24);bottom=full?canvas.height-1:Math.min(canvas.height-1,bottom+24)
 const part=document.createElement('canvas');part.width=w;part.height=bottom-top+1;part.getContext('2d').drawImage(canvas,0,-top)
 const img=new Image();img.src=part.toDataURL();canvas.width=canvas.height=part.width=part.height=0
 return img
}
function buildPrint(ids){
 prints.replaceChildren()
 for(const id of ids){
 const r=records.get(id)
 const leaf=document.createElement('article')
 leaf.innerHTML='<header>正弦定理　·　课堂板书 <span>第 '+(order.indexOf(id)+1)+' 页</span></header><div class="question '+r.compact+'">'+r.question+'</div>'
 for(const b of leaf.querySelectorAll('.opts button')){
 b.className='';b.removeAttribute('disabled');b.removeAttribute('data-state');b.removeAttribute('data-mark')
 }
 if(hasMarks('black'+id)){
 const key='black'+id,h=layers.get(key),layout=layouts.get(id)
 const cross=layout&&h.slice(h.map(s=>!!s.clear).lastIndexOf(true)+1).some(s=>!s.erase&&s.p.some(pt=>pt[0]<s.w*.445))
 if(cross){
  const wrap=document.createElement('div'),box=document.createElement('div')
  wrap.className='spread';wrap.style.height=(184*layout.h/layout.w)+'mm'
  box.style.cssText='width:'+layout.w+'px;height:'+layout.h+'px;transform:scale('+184*96/25.4/layout.w+')'
  box.innerHTML=layout.html
  const img=paperInk(key,true)
  if(img.tagName){img.className='mark';box.append(img);wrap.append(box);leaf.querySelector('.question').replaceWith(wrap)}
 }else leaf.append(paperInk(key))
}
 if(hasMarks(id))leaf.append(paperInk(id))
 if(withSteps.checked&&r.steps){
 const solutions=document.createElement('div')
 solutions.innerHTML=r.steps+(r.axis?'<div class=printAxis>'+r.axis+'</div>':'')
 leaf.append(solutions)
 }
 prints.append(leaf)
 }
}
async function exportLesson(){
 const ids=pdfBox.querySelector('[value=single]').checked?[page]:usedPages()
 if(!ids.length)return
 printAction.disabled=true
 try{
 buildPrint(ids)
 await Promise.all([...prints.querySelectorAll('img')].map(im=>im.decode().catch(()=>{})))
 await document.fonts.ready
 pdfBox.close();window.print()
 }finally{printAction.disabled=false}
}
window.addEventListener('afterprint',()=>prints.replaceChildren())