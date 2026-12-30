'use strict';
const $=id=>document.getElementById(id), data=JSON.parse($('payload').textContent);
const {questions,pages}=data, stage=$('stage'),world=$('world');
const shapes={
 pen:'m4 16 12-12q2-2 4 0t0 4L8 20l-6 1zM14 6l4 4',
 marker:'M4 16l11-12 6 6-12 11zM6 18l-3 3h4l1-1M11 9l6 6',
 eraser:'m4 16 11-12q1-1 2 0l4 4q1 1 0 2L11 20H7l-3-3q-.5-.5 0-1M9 11l6 6M10 20h11',
 line:'M5 19 19 5m-16 14a2 2 0 1 1 4 .1 2 2 0 1 1-4-.1M17 5a2 2 0 1 1 4 .1 2 2 0 1 1-4-.1',
 note:'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8M8 11h4',
 type:'M4 7V4h16v3M12 4v16M9 20h6',
 hand:'M5 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-9a1.5 1.5 0 0 1 3 0v9-7a1.5 1.5 0 0 1 3 0v9l2-3c2-2 4 0 3 2l-5 7q-1 2-5 2H9q-4-1-4-9z',
 undo:'M3 9h11a6 6 0 0 1 0 12H8M8 4 3 9l5 5',
 redo:'M21 9H10a6 6 0 0 0 0 12h6M16 4l5 5-5 5',
 replay:'M3 11a9 9 0 1 1 2 7M3 4v7h7M11 9l4 3-4 3z',
 list:'M9 6h12M9 12h12M9 18h12M3 6h.5M3 12h.5M3 18h.5',
 dots:'M4 12h.5M12 12h.5M20 12h.5',
 grip:'M8 5h.7M15 5h.7M8 12h.7M15 12h.7M8 19h.7M15 19h.7',
 bulb:'M9 21h6m-6-4c0-3-4-3-4-8a7 7 0 1 1 14 0c0 5-4 5-4 8z',
 pin:'M9 4h11v3h-2l-2 6 2 3H6l2-3 2-6H9zM12 16v6',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12 12 14M12 17h.01',
 full:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
 up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M6 6l12 12M18 6 6 18',
 fit:'M9 3H3v6m12-6h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8z',
 file:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h6',
 next:'M3 12h17M14 6l6 6-6 6',back:'M21 12H4m6-6-6 6 6 6',
 restart:'M3 11a9 9 0 1 1 2 7M3 4v7h7',check:'m5 12 4 4 10-10'
};
const icon=n=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="'+(['dots','grip'].includes(n)?3.2:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[n]+'"/></svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(tag,cls,parent,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;parent.appendChild(n);return n};
const btn=(parent,cls,html,fn,title='')=>{const n=el('button',cls,parent,html);n.onclick=fn;if(title){n.title=title;n.setAttribute('aria-label',title)}return n};
const pos=(node,x,y,w,h)=>Object.assign(node.style,{left:x+'px',top:y+'px',...(w!=null?{width:w+'px'}:{}),...(h!=null?{height:h+'px'}:{})});
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const palette={ask:'#cf4436',given:'#aa6906',link:'#2462c7',idea:'#8351bc',calc:'#176b89',check:'#087968',warn:'#cb650a'};

// Primary IDs match paper hotspots. Additional cards share only the question data.
const qs=questions.slice();
const groups=questions.map((q,i)=>[i,...(q.methods||[]).slice(1).map(()=>qs.push(q)-1)]);
const states=[];
groups.forEach((ids,root)=>ids.forEach((id,method)=>{
 states[id]={root,method,open:false,parts:new Map()};
}));
// Diagnostic cards share drag/layout behavior but never enter method navigation.
const redCards=questions.map((q,root)=>{
 if(!q.diagnosis)return null;
 const id=qs.push(q)-1;
 states[id]={root,method:-1,open:false,parts:new Map()};
 return id;
});
// Each question owns one reading sequence, independent of all solution cards.
const readings=questions.map(q=>{
 const steps=[];
 for(const s of q.methods?.[0]?.steps||[]){
   if(!['ask','given','link','warn'].includes(s.kind))break;
   if(s.reading!==false&&(s.reading||!s.eq))steps.push({...s,message:s.reading||s.body});
 }
 return {steps,count:0};
});
const sheets=[], boxes=[], slots=new Map(), wires=$('wires');
const method=i=>qs[i].methods?.[states[i].method];
const view={x:0,y:0,k:1};
const expanded=i=>states[i].open;
let ink, active=0, page=0, layer=10, small=false, unit=1, noticeTimer;
const mobile=()=>stage.clientWidth<700;
function toast(msg){
 $('notice').textContent=msg;
 $('notice').className='show';
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('notice').className='',2000);
}
function legend(){
 const symbols=['<ellipse cx="13" cy="9" rx="11" ry="6.5" transform="rotate(-8 13 9)"/>','<path d="M2 10L24 8" stroke="#ffe07b" stroke-width="9"/>','<path d="M2 12L24 11"/>','<path d="M2 13Q10 5 23 5l-4 -3M23 5l-4 5"/>','<path d="M5 9l5 5L21 3"/>','<path d="M2 11q3-6 6 0t6 0t6 0t5 0"/>'];
 $('legend').innerHTML=['设问关键词','已知条件','数量关系','解题思路','验算检查','易错提示'].map((t,i)=>'<div class="legenditem"><svg viewBox="0 0 26 18" stroke="'+palette[['ask','given','link','idea','check','warn'][i]]+'" stroke-width="2.3" stroke-linecap="round" fill="none">'+symbols[i]+'</svg>'+t+'</div>').join('');
}
function markSVG(step,rect){
 const [p,x,y,w,h]=rect,k=step.kind,col=palette[k],cx=x+w/2,cy=y+h/2;
 const big=h>45;
 let path='';
 if(big)path='<rect x="'+(x-2)+'" y="'+(y-2)+'" width="'+(w+4)+'" height="'+(h+4)+'" rx="7" fill="none" stroke="'+col+'" stroke-dasharray="7 4" stroke-width="2.2"/>';
 else if(k==='ask')path='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(w/2+6)+'" ry="'+(h/2+5)+'" transform="rotate(-2 '+cx+' '+cy+')" fill="none" stroke="'+col+'" stroke-width="2.2"/>';
 else if(k==='given')path='<rect x="'+(x-2)+'" y="'+(y+1)+'" width="'+(w+4)+'" height="'+h+'" fill="#ffdf43" opacity=".56" rx="3" style="mix-blend-mode:multiply"/>';
 else if(k==='warn'){
   let d='M'+x+' '+(y+h+2);for(let a=0;a<w-4;a+=8)d+='q2 -3 4 0t4 0';
   path='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.3"/>';
 }else path='<path d="M '+x+' '+(y+h+2)+' q '+w/2+' 2 '+w+' -1" fill="none" stroke-linecap="round" stroke="'+col+'" stroke-width="2.6"/>';
 return path;
}
function drawMarks(p,container){
 container.querySelector('.sheetmarks')?.remove();
 const paths=[];
 readings.forEach(({steps,count},i)=>steps.slice(0,count).forEach((s,n)=>{
   const marks=(s.marks||[]).filter(a=>a[0]===p);
   for(const rect of marks)paths.push('<g data-q="'+i+'" data-n="'+n+'" class="mark">'+markSVG(s,rect)+'</g>');
   for(const [page,a,b,c,d,e,f] of s.arrows||[]){
     if(page!==p)continue;
     const angle=Math.atan2(f-d,e-c)*180/Math.PI;
     paths.push('<g class="trail" data-q="'+i+'" data-n="'+n+'" stroke="#8351bc" stroke-width="2.2" fill="none"><path d="M'+a+' '+b+' Q'+c+' '+d+' '+e+' '+f+'"/><path transform="translate('+e+' '+f+')rotate('+angle+')" d="M-7 -4L0 0-7 4"/></g>');
   }
 }));
 container.insertAdjacentHTML('beforeend','<svg class="sheetmarks" width="660" height="'+pages[p-1].height+'">'+paths.join('')+'</svg>');

}

// All object positions use the same 660-unit page scale as the annotation data.
// Moving an attached card converts its page-relative position to a world position.
function measure(node){return {w:node.offsetWidth*unit,h:node.offsetHeight*unit}}
function locateNode(node,p){
 node.style.left=p.x+'px';node.style.top=p.y+'px';
}
function createSheet(p){
 const paper=el('div','paper',world);
 paper.dataset.page=p;
 pos(paper,0,0,660,pages[p].height);
 const grip=btn(paper,'pageGrip',icon('grip')+'第 '+(p+1)+' 页 <span>'+esc(data.grade)+'</span>',()=>goPage(p),'移动第 '+(p+1)+' 页');
 grip.dataset.drag='page';
 const img=el('img','',paper);
 img.src=pages[p].src;img.alt=data.title+' 第 '+(p+1)+' 页';img.draggable=false;
 const sheet={node:paper,x:0,y:0,w:660,h:pages[p].height};
 sheets.push(sheet);
 questions.forEach((q,i)=>q.areas.forEach(([num,x,y,w,h],j)=>{
   if(num!==p+1)return;
   const hit=btn(paper,'hit'+(q.pending?' warn':''),'',()=>readNext(i,j),'第 '+q.id+' 题 · '+q.title);
   hit.dataset.q=i;hit.dataset.area=j;
   pos(hit,x,y,w,h);
   if(q.diagnosis && q.areas.findIndex(a=>a[0]===num)===j && q.diagnosis.mark[0]===num){
     const [,l,t,a,b]=q.diagnosis.mark;
     pos(el('span','mistake',paper),l,t,a,b);
   }
 }));
}
function createBox(i){
 const node=el('article','box',world);
 node.dataset.q=i;
 node.dataset.root=states[i].root;
 node.dataset.method=states[i].method;
 node.setAttribute('aria-label','第 '+qs[i].id+' 题');
 const box={node,i,pin:null,x:0,y:0,p:0};
 boxes.push(box);
 renderBox(i);
}
function rowHeights(){
 const rack=el('div','measureRack',stage);
 const nodes=qs.map((q,i)=>{
   const node=el('article','box',rack);
   renderBox(i,node,true);
   return node;
 });
 const heights=nodes.map(node=>node.offsetHeight);
 rack.remove();
 return heights;
}
function arrangement(reset=true){
 small=mobile();unit=small?1.82:1;
 if(reset)for(const r of readings)if(r.card)r.card.moved=false;
 const heights=rowHeights();
 slots.clear();
 let y=0;
 sheets.forEach((sheet,p)=>{
   if(reset||!sheet.moved)Object.assign(sheet,{x:0,y});
   if(reset)sheet.moved=false;
   const rows=[];
   questions.forEach((q,i)=>q.areas.forEach(([num,x,t,w,h],j)=>{
     if(j===0&&num===p+1)rows.push({i,j,t,h});
   }));
   rows.sort((a,b)=>a.t-b.t);
   let cursor=small?sheet.h+36:0;
   rows.forEach(({i,j,t,h})=>{
     const red=redCards[i],hasRed=red!==null;
     const top=small?cursor:Math.max(cursor,hasRed?t-165:t);
     if(hasRed)slots.set(red+':'+j,{x:small?39:714,y:top});
     const y=top+(small&&hasRed?(heights[red]+50)*unit:0);
     groups[i].forEach((id,k)=>slots.set(id+':'+j,{x:(small?39:714+(hasRed?424:0))+k*368*unit,y}));
     cursor=Math.max(y+Math.max(...groups[i].map(id=>heights[id]))*unit,hasRed?top+heights[red]*unit:0)+20*unit;
   });
   y+=Math.max(sheet.h,cursor)+106;
 });
 boxes.forEach((box,i)=>{
   if(reset)box.pin=null;
   box.node.style.transform='scale('+unit+')';
   for(const obj of states[i].parts.values()){
     if(reset)obj.node.remove();
     else obj.node.style.transform='scale('+unit+')';
   }
   if(reset)states[i].parts.clear();
   renderBox(i);
 });
 arrangeObjects();
}
function cardHome(i){
 const j=0,a=qs[i].areas[j],p=a[0]-1,s=sheets[p],slot=slots.get(i+':'+j);
 return {x:s.x+slot.x,y:s.y+slot.y,p};
}
function setBox(i){
 const box=boxes[i],home=cardHome(i);
 box.p=home.p;
 Object.assign(box,box.pin||home,measure(box.node));
 box.node.classList.toggle('pinned',!!box.pin);
 locateNode(box.node,box);
}
function shownParts(i){
 const st=states[i];
 if(!expanded(i))return [];
 return [...st.parts.values()];
}
function arrangeObjects(){
 sheets.forEach(s=>locateNode(s.node,s));
 for(const r of readings)if(r.card)placeReading(r.card);
 boxes.forEach((b,i)=>{
   setBox(i);
   for(const obj of states[i].parts.values()){
     obj.node.hidden=!shownParts(i).includes(obj);
     if(!obj.node.hidden){Object.assign(obj,measure(obj.node));locateNode(obj.node,obj)}
   }
 });
 connect();
}
function raise(node){node.style.zIndex=++layer}
function connector(area,obj,cls){
 const [num,x,y,w,h]=area,sheet=sheets[num-1];
 if(cls==='diagnosticLink'&&obj.x>sheet.x+670){
   const sx=sheet.x+x+w,sy=sheet.y+y+h/2,ex=obj.x,ey=clamp(sy,obj.y+25,obj.y+obj.h-25);
   const mid=(sheet.x+660+ex)/2;
   return '<g class="diagnosticLink"><path d="M'+sx+' '+sy+' H'+(sheet.x+660)+' C'+mid+' '+sy+' '+mid+' '+ey+' '+ex+' '+ey+'"/><circle cx="'+sx+'" cy="'+sy+'" r="4.5"/></g>';
 }
 return edgeLink(sheet.x+x,sheet.y+y,w,h,obj,cls);
}
function edgeLink(left,top,w,h,obj,cls){
 // Project the card centre onto the closest edge of the source rectangle.
 const cx=obj.x+obj.w/2,cy=obj.y+obj.h/2;
 const dx=cx-left-w/2,dy=cy-top-h/2;
 const horizontal=(cls==='questionLink'&&obj.x>=left+w+65)||Math.abs(dx)-w/2>=Math.abs(dy)-h/2;
 const sx=horizontal?left+(dx>0?w:0):clamp(cx,left,left+w);
 const sy=horizontal?clamp(cy,top,top+h):top+(dy>0?h:0);
 const ex=horizontal?obj.x+(dx>0?0:obj.w):cx;
 const ey=horizontal?(cls==='questionLink'&&obj.x>=left+w+65?clamp(sy,obj.y+26,obj.y+obj.h-26):cy):obj.y+(dy>0?0:obj.h);
 const mx=(sx+ex)/2,my=(sy+ey)/2;
 const curve=horizontal?[mx,sy,mx,ey]:[sx,my,ex,my];
 let label='';
 if(cls==='questionLink'&&!qs[obj.i].pending){
   // The symmetric cubic passes through its midpoint at t=0.5.
   let x=mx,y=my;
   const gap=horizontal?(ex-sx)*Math.sign(dx):(ey-sy)*Math.sign(dy);
   if(gap<(horizontal?80:40)){
     x=horizontal?ex+(dx>0?38:-38):obj.x+obj.w+39;
     y=horizontal?obj.y-17:my-17;
   }
   label='<g class="thinkingLabel" transform="translate('+x+' '+y+')"><rect x="-34" y="-12" width="68" height="24" rx="12"/><text y="4.5">学霸思维</text></g>';
 }
 return '<g class="'+cls+'"><path d="M'+sx+' '+sy+' C'+curve.join(' ')+' '+ex+' '+ey+'"/><circle cx="'+sx+'" cy="'+sy+'" r="4.5"/>'+label+'</g>';
}
function connect(){
 const links=[];
 for(const b of boxes){
   const i=b.i,areas=qs[i].areas;
   // Methods are ordered by difficulty in the source data, independent of dragging.
   const {root,method:k}=states[i];
   if(k===-1)links.push(connector(qs[i].diagnosis.mark,b,'diagnosticLink'));
   else if(k===0&&redCards[root]!==null){
     const r=boxes[redCards[root]];
     links.push(edgeLink(r.x,r.y,r.w,r.h,b,'questionLink'));
   }else if(k===0)links.push(connector(areas[0],b,'questionLink'));
   else{
     const prev=boxes[groups[root][k-1]];
     links.push(edgeLink(prev.x,prev.y,prev.w,prev.h,b,'methodLink'));
   }
   for(const obj of shownParts(i))links.push(connector(areas[obj.area],obj,'pinned'));
 }
 for(const {card} of readings)if(card)links.push(connector(card.area,card,'readingLink'));
 wires.innerHTML=links.join('');
}
function unpin(i,obj){
 if(obj){obj.node.remove();states[i].parts.delete(obj.key)}
 else boxes[i].pin=null;
 refreshBox(i);reveal(boxes[i]);
}
function handle(parent,i,label,kind){
 const n=btn(parent,'grip',icon('grip')+'<small>'+esc(label)+'</small>',()=>{active=i},'拖动'+label);
 n.dataset.drag=kind;
 return n;
}
function partHTML(s,kind,i){

 if(kind==='math')return '<div class="eq">'+esc(s.eq)+'</div>';
 const max=Math.max(...s.bars.map(a=>a[1]+a[2]));
 return s.bars.map(([name,v,extra])=>'<div class="barline"><label>'+esc(name)+'</label><div class="segments"><span style="width:'+v/max*100+'%"></span>'+(extra?'<span style="width:'+extra/max*100+'%">'+extra+'</span>':'')+'</div></div>').join('');
}
const partTitles={math:'算式',graph:'图解'};
function embedPart(i,kind,parent,at,preview){
 const obj=!preview&&states[i].parts.get(at+':'+kind);
 if(obj){
   btn(parent,'goto',icon('pin')+'定位已拖出的'+partTitles[kind],()=>{raise(obj.node);reveal(obj)});
   return;
 }
 const n=el('div','part '+kind,parent);
 n.dataset.part=kind;n.dataset.at=at;
 const top=el('div','partTop',n);
 handle(top,i,partTitles[kind],'part');
 el('div','',n,partHTML(method(i).steps[at],kind,i));
}
function detach(i,kind,x,y,at){
 const st=states[i],key=at+':'+kind;
 if(st.parts.has(key))return st.parts.get(key);
 const node=el('article','piece '+kind,world);
 node.dataset.q=i;node.dataset.key=key;
 node.style.transform='scale('+unit+')';
 const obj={node,key,x,y,at,area:method(i).steps[at].area||0};
 st.parts.set(key,obj);
 const top=el('div','top',node);
 handle(top,i,'第 '+qs[i].id+' 题 · '+partTitles[kind],'piece');
 btn(top,'unpin',icon('restart')+'归位',()=>unpin(i,obj));
 el('div','',node,partHTML(method(i).steps[at],kind,i));
 Object.assign(obj,measure(node));
 refreshBox(i);raise(node);
 return obj;
}

// Replay only the current reading action. All earlier marks stay still.
function playStep(i){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const query='[data-q="'+i+'"][data-n="'+(readings[i].count-1)+'"]';
 const animate=(node,frames,duration,delay=0)=>{
   if(!node)return;
   for(const a of node.getAnimations())a.cancel();
   node.animate(frames,{duration,delay,fill:'backwards',easing:'ease-in-out'});
 };
 for(const {node:surface} of sheets){
   let delay=0;
   const trace=path=>{
     const length=path.getTotalLength()+1;
     animate(path,[{strokeDasharray:length+'',strokeDashoffset:length+''},{strokeDasharray:length+'',strokeDashoffset:'0'}],700,delay);
   };
   for(const g of surface.querySelectorAll('.mark'+query)){
     const line=g.firstElementChild;
     if(line.getAttribute('fill')==='none')trace(line);
     else animate(line,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],620,delay);
  
     delay+=650;
   }
   for(const g of surface.querySelectorAll('.trail'+query)){
     trace(g.firstElementChild);
     animate(g.lastElementChild,[{opacity:0},{opacity:1}],150,delay+560);
     delay+=670;
   }
 }
}
function renderBox(i,node=boxes[i].node,preview=false){
 const q=qs[i],m=method(i),open=expanded(i);
 node.replaceChildren();
 node.className='box'+(open?' open':'')+(q.pending?' warn':'');
 const title='第'+q.id+'题·'+(states[i].method===-1?'错题分析':m?.name||'待确认');
 node.setAttribute('aria-label',title);
 const top=el('div','top',node);
 handle(top,i,title,'card');
 if(!preview&&boxes[i].pin)btn(top,'unpin',icon('restart')+'归位',()=>unpin(i),'重新跟随试卷');
 btn(top,'source',icon('file'),()=>locateArea(i),'定位原题');
 if(states[i].method===-1){
   node.classList.add('diagnosis');
   const d=q.diagnosis,root=states[i].root;
   const report=el('div','report',node);
   el('h3','',report,'① 错在哪里');
   el('div','badline',report,esc(d.line));
   el('div','',report,esc(d.error));
   el('h3','',report,'② 可能的薄弱点');
   const list=el('ul','',report);
   for(const key of ['知识掌握','数学思维','解题习惯']){
     if(d.weaknesses[key])el('li','',list,'<strong>'+key+'</strong>　'+esc(d.weaknesses[key]));
   }
   el('h3','',report,'③ 改进建议');
   el('div','',report,esc(d.tip));
   btn(node,'visit','查看学霸思维 →',()=>{active=root;if(!expanded(root))collapse(root);reveal(boxes[root])});
   return;
 }
 if(q.summary && m && !q.pending){el('div','choiceReason',node,esc(m.reason));return}
 if(m&&!q.pending)btn(top,'focusMethod',icon('full'),()=>focusMethod(i),'全屏查看此解法');
 btn(top,'back',open?'收起'+icon('up'):'展开'+icon('down'),()=>collapse(i));
 if(q.pending){el('div','pending',node,esc(q.pending));return}
 renderSolution(i,node,open,preview);
}
function renderSolution(i,node,open,preview){
 const m=method(i);
 const reason=m.reason||m.steps.find(s=>s.kind==='idea'||s.kind==='calc')?.why;
 if(reason)el('div','choiceReason',node,'<b>为什么想到这种方法？</b>'+esc(reason));
 if(!open)return;
 const work=m.steps.filter(s=>['idea','calc','check'].includes(s.kind)||s.eq||s.bars||s.tip);
 (work.length?work:m.steps).forEach(s=>{
   const content=el('section','solution',node);
   el('h3','',content,esc(s.title));
   el('div','bodyText',content,esc(s.body));
   if(s.eq)embedPart(i,'math',content,m.steps.indexOf(s),preview);
   if(s.bars)embedPart(i,'graph',content,m.steps.indexOf(s),preview);
   if(s.tip)el('div','tip',content,'<b>举一反三</b>'+esc(s.tip));
 });
}
// Keep the comparison independent of the canvas, including detached parts.
function focusMethod(i){
 const root=states[i].root,ids=groups[root],q=questions[root];
 const dialog=el('dialog','comparison',document.body);
 dialog.setAttribute('aria-label','原题与解法对照');
 const header=el('header','',dialog);
 const title=el('strong','',header);
 title.setAttribute('aria-live','polite');
 const prev=btn(header,'',icon('back'),()=>show(index-1),'上一种方法');
 const count=el('span','',header);
 const next=btn(header,'',icon('next'),()=>show(index+1),'下一种方法');
 btn(header,'exit',icon('close')+'退出',()=>dialog.close(),'退出全屏');
 const left=el('section','original',dialog);
 el('h2','',left,'第'+esc(q.id)+'题 · 原题');
 for(const [num,x,y,w,h] of q.areas){
   const page=pages[num-1];
   const crop=el('div','crop',left);
   crop.style.aspectRatio=w+' / '+h;
   const img=el('img','',crop);
   img.alt='第'+num+'页原题';img.src=page.src;
   Object.assign(img.style,{width:660/w*100+'%',left:-x/w*100+'%',top:-y/h*100+'%'});
 }
 const steps=readings[root].steps;
 if(steps.length){
   const notes=el('article','notes',left);
   el('h2','',notes,'审题思考');
   for(const step of steps)el('p','',notes,esc(step.message));
   if(steps.some(s=>s.diagram)){
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox','0 0 260 132');
     svg.setAttribute('aria-label','数量关系示意图');
     notes.append(svg);
     steps.forEach((s,k)=>addLayer(svg,s.diagram,k));
   }
 }
 const right=el('section','detail',dialog);
 let index=states[i].method;
 function show(k){
   index=k;
   const id=ids[k];
   title.textContent=method(id).name;
   count.textContent=(k+1)+' / '+ids.length;
   prev.disabled=k===0;next.disabled=k===ids.length-1;
   right.replaceChildren();
   renderSolution(id,right,true,true);
   right.querySelectorAll('.partTop').forEach(n=>n.remove());
   right.scrollTop=0;
 }
 dialog.onkeydown=e=>{
   if(e.key==='ArrowLeft'&&!prev.disabled)show(index-1);
   if(e.key==='ArrowRight'&&!next.disabled)show(index+1);
 };
 show(index);
 dialog.onclose=()=>dialog.remove();
 dialog.showModal();
}
function refreshBox(i){renderBox(i);arrangeObjects()}

// The viewport is independent of the saved positions, so fitting and panning do
// not discard a layout. Only restoreLayout reattaches objects.
function apply(){
 world.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.k+')';
 stage.style.backgroundPosition=view.x+'px '+view.y+'px';
 $('zoom').textContent=Math.round(view.k*100)+'%';
 let best=-1;
 for(const [i,s] of sheets.entries()){
   const l=view.x+view.k*s.x,t=view.y+view.k*s.y;
   const w=Math.max(0,Math.min(stage.clientWidth,l+s.w*view.k)-Math.max(0,l));
   const h=Math.max(0,Math.min(stage.clientHeight,t+s.h*view.k)-Math.max(0,t));
   if(w*h>best&&w*h>0){best=w*h;page=i}
 }
 $('pageNum').textContent=(page+1)+' / '+pages.length;
}
function zoomTo(k,x=stage.clientWidth/2,y=stage.clientHeight/2){
 k=clamp(k,.08,4.5);
 view.x=x-(x-view.x)*k/view.k;
 view.y=y-(y-view.y)*k/view.k;
 view.k=k;apply();
}
function fitPage(p){

 const s=sheets[p],w=stage.clientWidth,h=stage.clientHeight;
 const width=small?660:(questions.some(q=>q.diagnosis&&q.areas[0][0]===p+1)?1780:1344);
 view.k=Math.min((w-(small?26:86))/width,Math.max(.7,h/825),1.22);
 view.x=(w-width*view.k)/2+((small?0:310)-s.x)*view.k;
 view.y=18+(36-s.y)*view.k;
 page=p;apply();
}
function fitAll(){

 const objects=[...sheets,...readings.flatMap(r=>r.card?[r.card]:[]),...ink.bounds(),...boxes,...boxes.flatMap(b=>shownParts(b.i))];
 const minX=Math.min(...objects.map(o=>o.x),...sheets.map(s=>s.x-310)),minY=Math.min(...objects.map(o=>o.y))-36;
 const w=Math.max(...objects.map(o=>o.x+o.w))-minX,h=Math.max(...objects.map(o=>o.y+o.h))-minY;
 view.k=Math.min((stage.clientWidth-40)/w,(stage.clientHeight-115)/h,1.3);
 view.x=(stage.clientWidth-w*view.k)/2-minX*view.k;
 view.y=(stage.clientHeight-80-h*view.k)/2-minY*view.k;apply();
}
function reveal(o,center=false){
 const margin=16,right=stage.clientWidth-margin,bottom=stage.clientHeight-88;
 const x=view.x+o.x*view.k,y=view.y+o.y*view.k;
 const w=o.w*view.k,h=o.h*view.k;
 if(center){
  view.x+=(stage.clientWidth-w)/2-x;
  view.y+=Math.max(margin,(bottom-h)/2)-y;
 }else{
  if(x<margin||x+w>right)view.x+=clamp(x,margin,Math.max(margin,right-w))-x;
  if(y<margin||y+h>bottom)view.y+=clamp(y,margin,Math.max(margin,bottom-h))-y;
 }
 apply();
}
function refreshAll(){
 sheets.forEach((s,p)=>drawMarks(p+1,s.node));
 arrangement(false);
}
function locateArea(i){

 const mark=states[i].method===-1?qs[i].diagnosis.mark:null;
 const j=mark?qs[i].areas.findIndex(a=>a[0]===mark[0]):0,[p,x,y,w,h]=mark||qs[i].areas[j],sheet=sheets[p-1];
 if(view.k*w>stage.clientWidth-22||view.k<.45)fitPage(p-1);
 reveal({x:sheet.x+x,y:sheet.y+y,w,h},true);
 sheet.node.querySelector('[data-q="'+states[i].root+'"][data-area="'+j+'"]').focus({preventScroll:true});
}
// Reading overlays are separate from the page's ink and the solution cards.
function clearReading(i){
 const r=readings[i];
 r.card?.node.remove();
 r.card=null;r.count=0;connect();
 for(const num of new Set(questions[i].areas.map(a=>a[0])))drawMarks(num,sheets[num-1].node);
}
function addLayer(svg,layer,n){
 if(!layer)return;
 svg.hidden=false;
 svg.style.display='block';
 const color=['#157c70','#2462b8','#b45309'][n%3];
 const group=document.createElementNS(svg.namespaceURI,'g');
 group.setAttribute('color',color);
 if(layer.path){
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',layer.path);
   path.setAttribute('fill',layer.shade?'#ffd58b99':'none');
   path.setAttribute('stroke','currentColor');
   path.setAttribute('stroke-width',2.3);
   path.setAttribute('pathLength',1);
   group.append(path);
 }
 for(const [x,y,label] of layer.labels||[]){
   const text=document.createElementNS(svg.namespaceURI,'text');
   text.setAttribute('x',x);text.setAttribute('y',y);
   text.textContent=label;group.append(text);
 }
 svg.append(group);
}
function placeReading(card){
 const {node,i,p,area}=card,sheet=sheets[p];
 const [,x,y,w,h]=area;
 node.style.transform='scale('+unit+')';
 Object.assign(card,measure(node));
 if(!card.moved){
   card.x=sheet.x+(small?(660-card.w)/2:-card.w-14);
   card.y=sheet.y+y+(small?h+8:0);
   // Prefer a visible empty space near the question when the margin is offscreen.
   if(!small&&view.x+view.k*card.x<8){
     const left=sheet.x+x,top=sheet.y+y;
     const candidates=[[left+w+12,top],[left,top+h+12],[left,top-card.h-12]];
     const obstacles=[...boxes,...readings.map(r=>r.card).filter(c=>c&&c!==card),
       ...questions.flatMap(q=>q.areas.filter(a=>a[0]===p+1).map(([,u,v,w,h])=>({x:sheet.x+u,y:sheet.y+v,w,h})))];
     const free=candidates.find(([u,v])=>view.x+u*view.k>=8&&view.y+v*view.k>=8&&
       view.x+(u+card.w)*view.k<stage.clientWidth-8&&view.y+(v+card.h)*view.k<stage.clientHeight-85&&
       !obstacles.some(o=>u<o.x+o.w&&u+card.w>o.x&&v<o.y+o.h&&v+card.h>o.y));
     if(free)[card.x,card.y]=free;
   }
   for(const other of readings.map(r=>r.card).filter(c=>c&&c!==card).sort((a,b)=>a.y-b.y)){
     if(card.x<other.x+other.w&&card.x+card.w>other.x&&card.y<other.y+other.h+10&&card.y+card.h>other.y)
       card.y=other.y+other.h+10;
   }
 }
 locateNode(node,card);
}
function makeReading(i){
 const node=el('article','readingCard',world);
 node.dataset.q=i;
 const top=el('div','top',node);
 handle(top,i,'第'+questions[i].id+'题·审题思考','reading');
 btn(top,'restartReading',icon('replay'),()=>readNext(i,0,true),'重新审题');
 btn(top,'dismissReading',icon('close'),()=>clearReading(i),'关闭并重置审题');
 const note=el('div','readingText',node);
 note.setAttribute('aria-live','polite');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 260 132');
 svg.setAttribute('aria-label','数量关系示意图');
 svg.style.display='none';
 node.append(svg);
 return {node,svg,note,i};
}
function guideReading(){
 const candidates=[...world.querySelectorAll('.hit:not(.warn)')].filter(n=>readings[n.dataset.q].steps.length);
 const hit=candidates.find(n=>questions[n.dataset.q].featured)||candidates.find(n=>!questions[n.dataset.q].summary)||candidates[0];
 if(!hit)return;
 const paper=hit.closest('.paper');
 const i=Number(hit.dataset.q),j=Number(hit.dataset.area);
 const [,x,y,,h]=questions[i].areas[j];
 const guide=el('aside','readingGuide',paper);
 guide.style.top=Math.max(4,y+Math.min(48,h/2)-45)+'px';
 guide.style.setProperty('--reach',x+24+'px');
 hit.classList.add('guided');
 const start=btn(guide,'startReading','<strong>点击题目，查看审题思考</strong><span>再点一次，看下一步提示</span>',()=>{
   hit.focus({preventScroll:true});
   readNext(i,j);
 });
 start.setAttribute('aria-label','开始第'+questions[i].id+'题的审题思考');
 btn(guide,'dismissGuide',icon('close'),dismissGuide,'关闭引导');
}
function dismissGuide(){
 world.querySelector('.readingGuide')?.remove();
 world.querySelector('.guided')?.classList.remove('guided');
}
function readNext(i,j,restart=false){
 active=i;
 const r=readings[i],q=questions[i];
 if(q.pending){toast(q.pending);return}
 if(!r.steps.length)return;
 dismissGuide();
 if(restart){
   r.count=0;r.card.svg.replaceChildren();r.card.svg.style.display='none';
 }
 if(r.count===r.steps.length){raise(r.card.node);reveal(r.card);return}
 const s=r.steps[r.count++],p=(s.marks?.[0]?.[0]||q.areas[s.area??j][0])-1;
 for(const num of new Set(q.areas.map(a=>a[0])))drawMarks(num,sheets[num-1].node);
 if(page!==p)fitPage(p);
 const card=r.card??=makeReading(i);
 if(card.p!==p){card.moved=false;}
 card.p=p;
 card.area=q.areas[s.area??j]?.[0]===p+1?q.areas[s.area??j]:q.areas.find(a=>a[0]===p+1);
 card.note.textContent=s.message;
 
 addLayer(card.svg,s.diagram,r.count-1);
 placeReading(card);connect();raise(card.node);
 reveal(card);playStep(i);
}
function collapse(i){
 active=i;states[i].open=!states[i].open;
 arrangement(false);
}
function goPage(p){
 if(p>=0&&p<sheets.length){page=p;fitPage(p)}
}
function choose(i,j){
 active=i;closeMenus();
 const [p,x,y,w,h]=qs[i].areas[j],sheet=sheets[p-1];
 if(view.k<.45||view.k*w>stage.clientWidth-22)fitPage(p-1);

 reveal({x:sheet.x+x,y:sheet.y+y,w,h},true);
 sheet.node.querySelector('[data-q="'+states[i].root+'"][data-area="'+j+'"]').focus({preventScroll:true});
}
function directory(){
 $('toc').replaceChildren();
 sheets.forEach((sheet,p)=>{
   btn($('toc'),'pageRow',icon('file')+'第 '+(p+1)+' 页',()=>{closeMenus();goPage(p)});
   questions.forEach((q,i)=>q.areas.forEach(([num],j)=>{
     if(num!==p+1)return;
     const status=q.pending?'待确认':readings[i].count+' / '+readings[i].steps.length;
     btn($('toc'),'tocRow'+(states[active].root===i?' active':''),'<b>'+esc(q.id)+'</b><span>'+esc(q.title)+(j?'（续）':'')+'</span><small>'+status+'</small>',()=>choose(i,j));
   }));
 });
}
function closeMenus(){
 for(const name of ['choose','more','write','brush']){
  const b=$(name);
  b.setAttribute('aria-expanded','false');$(b.getAttribute('aria-controls')).hidden=true;
 }
}
function menu(id){
 const b=$(id),popup=$(b.getAttribute('aria-controls')),show=popup.hidden;
 closeMenus();if(!show)return;
 if(id==='choose')directory();
 else if(id==='more'){
   const open=states.every(st=>st.method===-1||st.open);
   $('expand').innerHTML=icon('book')+(open?'收起全部':'展开全部');
   $('full').innerHTML=icon('full')+(document.fullscreenElement?'退出全屏':'全屏');
 }
 b.setAttribute('aria-expanded','true');popup.hidden=false;
}
function tools(){
 $('choose').onclick=()=>menu('choose');
 $('more').onclick=()=>menu('more');
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popup,[aria-controls]'))closeMenus()});
 $('options').addEventListener('click',closeMenus);
 document.querySelector('[data-close]').onclick=closeMenus;
 $('fit').onclick=()=>fitPage(page);
 $('zoom').onclick=()=>zoomTo(1);
 $('plus').onclick=()=>zoomTo(view.k*1.18);
 $('minus').onclick=()=>zoomTo(view.k/1.18);
 $('all').onclick=fitAll;
 $('restore').onclick=()=>{arrangement();fitPage(page);toast('已恢复布局，保留讲解进度')};
 $('expand').onclick=()=>{
  const open=!states.every(st=>st.method===-1||st.open);
  states.forEach(st=>{if(st.method!==-1)st.open=open});
  refreshAll();
 };
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('请使用浏览器全屏功能')}
 };
 $('help').onclick=()=>$('guide').showModal();
 $('dismiss').onclick=()=>$('guide').close();
}
function move(obj,x,y){
 if(obj.node.classList.contains('paper')){
   obj.moved=true;obj.x=x;obj.y=y;arrangeObjects();apply();
 }else{
   if(obj.node.classList.contains('readingCard'))obj.moved=true;
   if(obj.node.classList.contains('box'))obj.pin={x,y};
   obj.x=x;obj.y=y;locateNode(obj.node,obj);connect();
 }
}
function startPoint(target,event){
 const item=ink.movable(target);
 if(item)return item;
 if(stage.dataset.ink==='hand'&&!target.closest('[data-drag]'))return view;
 const overlay=target.closest('.readingCard');
 if(overlay){active=Number(overlay.dataset.q);raise(overlay);return readings[active].card}
 const b=target.closest('.box,.piece'),paper=target.closest('.paper');
 if(b){
   const i=Number(b.dataset.q);active=i;raise(b);
   const part=target.closest('.part');
   if(part){
    const rect=part.getBoundingClientRect();
    return {kind:part.dataset.part,at:Number(part.dataset.at),i,x:(rect.left-view.x)/view.k,y:(rect.top-view.y)/view.k};
   }
   if(b.classList.contains('piece'))return states[i].parts.get(b.dataset.key);
   if(target.closest('.top'))return boxes[i];
 }else if(paper&&!target.closest('.hit')){
   if(target.closest('.pageGrip')||!event)return sheets[Number(paper.dataset.page)];
   const r=paper.getBoundingClientRect();
   if(Math.min(event.clientX-r.left,r.right-event.clientX,event.clientY-r.top,r.bottom-event.clientY)<32*view.k)
     return sheets[Number(paper.dataset.page)];
 }
 return view;
}
function gestures(){
 const points=new Map();
 let drag,origin,moved=false,pinching=false;
 function mid(){
   const [a,b]=points.values();
   return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[...a,0];
 }
 stage.addEventListener('wheel',e=>{
   if(e.target.closest('textarea'))return;
   e.preventDefault();
   if(ink.busy())return;
   if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){
     view.y-=e.deltaY;view.x-=e.deltaX;apply();
   }else zoomTo(view.k*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-230,230)*.0017),e.clientX,e.clientY);
 },{passive:false});
 stage.addEventListener('pointerdown',e=>{
   if(e.button!==0||(!points.size&&e.target.closest('textarea,select,button:not([data-drag]):not(.hit)')))return;
   if(!points.size){
     moved=false;pinching=false;origin=[e.clientX,e.clientY];
     const drawing=ink.begin(e);
     if(drawing){moved=true;stage.setPointerCapture(e.pointerId)}
     const obj=drawing?view:startPoint(e.target,e);
     drag={obj,x:obj.x,y:obj.y};
   }
   points.set(e.pointerId,[e.clientX,e.clientY]);
   if(points.size>1){ink.end(true);moved=true;pinching=true}
 });
 stage.addEventListener('pointermove',e=>{
   if(!points.has(e.pointerId))return;
   if(ink.busy()){ink.draw(e);return}
   const dx=e.clientX-origin[0],dy=e.clientY-origin[1];
   if(!moved&&Math.hypot(dx,dy)<5)return;
   const prev=mid();points.set(e.pointerId,[e.clientX,e.clientY]);
   if(!moved){
    
     moved=true;
     const o=drag.obj;
     if(o.kind)drag.obj=detach(o.i,o.kind,o.x,o.y,o.at);
     drag.obj.node?.classList.add('dragTarget');
     if(drag.obj.node?.classList.contains('paper'))drag.obj.node.style.zIndex=2;
   }
   stage.setPointerCapture(e.pointerId);
   stage.classList.add('dragging');
   if(pinching){
     const cur=mid();
     view.x+=cur[0]-prev[0];view.y+=cur[1]-prev[1];
     if(prev[2]&&cur[2])zoomTo(view.k*cur[2]/prev[2],cur[0],cur[1]);else apply();
   }else if(drag.obj===view){
     view.x=drag.x+dx;view.y=drag.y+dy;apply();
   }else move(drag.obj,drag.x+dx/view.k,drag.y+dy/view.k);
 });
 function finish(e){
   if(!points.delete(e.pointerId)||points.size)return;
   if(ink.busy()){ink.draw(e);ink.end(e.type==='pointercancel')}
   if(moved){
     const obj=drag.obj;
     ink.moved(obj,drag.x,drag.y);
     obj.node?.classList.remove('dragTarget');
     if(obj.pin)refreshBox(obj.i);
   }
   stage.classList.remove('dragging');
   setTimeout(()=>{if(!points.size)moved=false},0);
 }
 for(const name of ['pointerup','pointercancel'])window.addEventListener(name,finish);
 stage.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault()}},true);
 stage.addEventListener('focusin',e=>{
   const box=e.target.closest('.box,.piece,.hit,.pageGrip,.readingCard');
   if(!box||!e.target.matches(':focus-visible'))return;
   const r=e.target.getBoundingClientRect();
   if(r.top<0||r.left<0||r.bottom>stage.clientHeight-74||r.right>stage.clientWidth)reveal({x:(r.x-view.x)/view.k,y:(r.y-view.y)/view.k,w:r.width/view.k,h:r.height/view.k});
 });
}
function keyboard(e){
 if(document.querySelector('.comparison[open]'))return;
 if(e.target.matches('textarea'))return;
 if(!$('guide').open&&ink.shortcut(e))return;
 if($('guide').open||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('select'))return;
 if(e.key==='Escape'){
   if(document.querySelector('.popup:not([hidden])')){closeMenus();return}
   if(ink.enabled())ink.exit();else if(expanded(active))collapse(active);return;
 }
 const q=e.target.closest('[data-q]');
 if(q)active=Number(q.dataset.q);
 if(e.shiftKey&&e.target.dataset.drag&&e.key.startsWith('Arrow')){
   e.preventDefault();
   let o=startPoint(e.target);
   if(o.kind)o=detach(o.i,o.kind,o.x,o.y,o.at);
   const dx=(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)*20;
   const dy=(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0)*20;
   move(o,o.x+dx,o.y+dy);
   if(o.pin)refreshBox(o.i);
   o.node.querySelector('[data-drag]')?.focus({preventScroll:true});
   return;
 }
 if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();goPage(page+(e.key==='PageDown'?1:-1))}
 if(e.key==='ArrowRight'){e.preventDefault();readNext(states[active].root,0)}
}
function init(){
 document.title=data.title;
 $('name').textContent=data.title+(data.sample?' · 示例卷':'');
 $('info').textContent=data.grade+'　'+pages.length+' 页 · '+questions.length+' 题';
 document.querySelectorAll('[data-icon]').forEach(b=>{
   b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));
   if(!b.textContent.trim())b.setAttribute('aria-label',b.title);
 });
 pages.forEach((_,i)=>createSheet(i));
 qs.forEach((_,i)=>createBox(i));
 arrangement();legend();tools();ink=setupInk();gestures();fitPage(0);
 refreshAll();guideReading();
 document.addEventListener('keydown',keyboard);
 window.addEventListener('resize',()=>{if(small!==mobile())arrangement(false);else arrangeObjects();fitPage(page)});
}
init();
