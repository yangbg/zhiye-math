'use strict';
function setupInk(){
 const tools={pen:'铅笔',marker:'荧光笔',line:'辅助线',eraser:'橡皮擦',hand:'移动'};
 const colors=['#1e384e','#2671d3','#008772','#da4935','#9551ca','#ffd039'];
 const names=['墨黑','蓝色','绿色','红色','紫色','黄色'];
 const prefs={pen:[1,1],marker:[5,1],line:[3,1]};
 const widths=[1.6,2.8,5],wide=[10,17,25];
 const items=new Map(),layers=new Map(),undo=[],redo=[];
 let tool='',last='pen',writing=null,serial=0;
 const enabled=()=>!!tool;
 const sync=()=>{
   $('undo').disabled=!undo.length;
   $('redo').disabled=!redo.length;
 };
 function record(back,forward){
   undo.push({back,forward});
   if(undo.length>400)undo.shift();
   redo.length=0;sync();
 }
 function history(reverse){
   if(writing)return;
   const from=reverse?redo:undo,to=reverse?undo:redo;
   if(!from.length)return;
   const action=from.pop();
   action[reverse?'forward':'back']();to.push(action);sync();
 }
 function shortcut(e){
   if(!(e.ctrlKey||e.metaKey)||!['z','y'].includes(e.key.toLowerCase()))return false;
   e.preventDefault();history(e.shiftKey||e.key.toLowerCase()==='y');return true;
 }
 function settings(){
   const [color,size]=prefs[last];
   for(const n of $('swatches').children)n.setAttribute('aria-pressed',+n.dataset.c===color);
   for(const n of $('widths').children)n.setAttribute('aria-pressed',+n.dataset.w===size);
   for(const n of $('palette').querySelectorAll('[data-tool]'))n.setAttribute('aria-pressed',n.dataset.tool===tool);
   $('brush').innerHTML=icon(last)+tools[last]+icon('down');
   $('brush').style.setProperty('--pen',colors[color]);
   $('brush').setAttribute('aria-pressed',tool===last);
   $('rub').setAttribute('aria-pressed',tool==='eraser');
   $('pan').setAttribute('aria-pressed',tool==='hand');
 }
 function select(next){
   closeMenus();tool=next;
   if(prefs[tool])last=tool;
   $('dock').hidden=!!tool;$('inkDock').hidden=!tool;
   stage.dataset.ink=tool;
   settings();sync();
 }
 for(const [i,color] of colors.entries()){
   const swatch=btn($('swatches'),'swatch','',()=>{
     prefs[last][0]=i;settings();
     if(tool&&tool!==last)select(last);
   },names[i]);
   swatch.dataset.c=i;swatch.style.setProperty('--c',color);
 }
 for(let i=0;i<3;i++){
   const thick=btn($('widths'),'thick','<span style="height:'+widths[i]+'px"></span>',()=>{
     prefs[last][1]=i;settings();if(tool&&tool!==last)select(last);
   },['细','中','粗'][i]+'笔画');
   thick.dataset.w=i;
 }
 for(const n of $('palette').querySelectorAll('[data-tool]'))n.onclick=()=>select(n.dataset.tool);
 for(const n of $('palette').querySelectorAll('[data-add]'))n.onclick=()=>addItem(n.dataset.add);
 $('write').onclick=()=>menu('write');
 $('brush').onclick=()=>tool===last?menu('brush'):select(last);
 $('rub').onclick=()=>select(tool==='eraser'?last:'eraser');
 $('pan').onclick=()=>select(tool==='hand'?last:'hand');
 $('undo').onclick=()=>history(false);$('redo').onclick=()=>history(true);
 $('finishInk').onclick=()=>select('');
 settings();sync();

 // Every sheet and piece of scratch paper owns its own ink in local coordinates.
 function layerFor(owner){
   const root=owner?.node||world;
   if(!layers.has(root)){
     const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
     node.setAttribute('class','inkLayer');
     node.setAttribute('aria-hidden','true');
     root.appendChild(node);layers.set(root,{node,strokes:new Set(),owner});
   }
   return layers.get(root);
 }
 function show(layer,r,on){
   if(on){layer.node.appendChild(r.path);layer.strokes.add(r)}
   else{r.path.remove();layer.strokes.delete(r)}
 }
 function local(e){
   const owner=writing.layer.owner;
   return [(e.clientX-view.x)/view.k-(owner?.x||0),(e.clientY-view.y)/view.k-(owner?.y||0)].map(n=>n/(owner?.scale||1));
 }
 function begin(e){
   if(!tool||tool==='hand'||e.target.closest('.box,.piece,.readingCard,.pageGrip,.itemHead,textarea'))return false;
   const sheet=e.target.closest('.paper'),item=e.target.closest('.scratch');
   const owner=sheet?sheets[Number(sheet.dataset.page)]:items.get(item);
   const layer=layerFor(owner);
   if(owner&&item)raise(item);
   if(tool==='eraser')writing={layer,removed:[]};
   else{
     const [c,w]=prefs[tool];
     const width=(tool==='marker'?wide:widths)[w];
     const path=document.createElementNS(layer.node.namespaceURI,'path');
     path.setAttribute('stroke',colors[c]);
     path.setAttribute('stroke-width',width);
     path.setAttribute('class',tool);
     writing={layer,path,width,points:[],line:tool==='line'};
     show(layer,writing,true);
   }
   draw(e);e.preventDefault();return true;
 }
 function near([x,y],[x1,y1],[x2,y2],limit){
   const dx=x2-x1,dy=y2-y1;
   const u=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1);
   return Math.hypot(x-x1-dx*u,y-y1-dy*u)<=limit;
 }
 function erase(point){
   const {layer,removed}=writing;
   for(const r of layer.strokes){
     if(r.points.some((a,i)=>near(point,a,r.points[i+1]||a,r.width/2+8/view.k/(layer.owner?.scale||1)))){
       removed.push(r);show(layer,r,false);
     }
   }
 }
 function draw(e){
   const r=writing,pt=local(e);
   if(r.removed){
     const a=r.previous||pt;
     const segments=clamp(Math.ceil(Math.hypot(pt[0]-a[0],pt[1]-a[1])*view.k/6),1,256);
     for(let i=1;i<=segments;i++)erase(a.map((x,j)=>x+(pt[j]-x)*i/segments));
     r.previous=pt;return;
   }
   const pts=r.points;
   const pair=([x,y])=>x.toFixed(2)+' '+y.toFixed(2);
   if(!pts.length){pts.push(pt);r.d='M'+pair(pt)}
   if(r.line){
     if(e.shiftKey){
       const [x,y]=pts[0],len=Math.hypot(pt[0]-x,pt[1]-y);
       const angle=Math.round(Math.atan2(pt[1]-y,pt[0]-x)*4/Math.PI)*Math.PI/4;
       pt[0]=x+Math.cos(angle)*len;pt[1]=y+Math.sin(angle)*len;
     }
     pts[1]=pt;
     r.path.setAttribute('d',r.d+' L'+pair(pt));
   }else{
     const last=pts[pts.length-1];
     if(pts.length>1&&Math.hypot(last[0]-pt[0],last[1]-pt[1])*view.k<.45)return;
     pts.push(pt);r.d+=' L'+pair(pt);
     r.path.setAttribute('d',r.d);
   }
 }
 function end(cancel){
   const r=writing;if(!r)return;
   writing=null;
   const change=on=>{
     if(r.removed)r.removed.forEach(s=>show(r.layer,s,!on));
     else show(r.layer,r,on);
   };
   if(cancel)change(false);
   else if(!r.removed||r.removed.length)record(()=>change(false),()=>change(true));
 }

 function addItem(type){
   const draft=type==='draft';
   select(draft?'pen':'hand');
   const node=el('article','scratch '+type,world);
   const head=el('div','itemHead',node);
   const label=({draft:'草稿纸',note:'便签',text:'文字'})[type];
   const handle=btn(head,'grip',icon('grip')+label,()=>raise(node),'移动'+label);
   handle.dataset.drag='scratch';
   const discard=btn(head,'discard',icon('close'),()=>{},'移除'+label);
   let field;
   if(!draft){
     field=el('textarea','entry',node);
     field.setAttribute('aria-label',label+'内容');field.placeholder=type==='note'?'记下一个想法…':'输入文字…';
     field.spellcheck=false;
     if(type==='text')field.style.color=colors[prefs[last][0]];
     let before='';
     field.onfocus=()=>{before=field.value;raise(node)};
     field.onblur=()=>{
       const start=before,finish=field.value;
       if(start!==finish)record(()=>field.value=start,()=>field.value=finish);
     };
   }
   const w=node.offsetWidth,h=node.offsetHeight;
   const k=clamp(1/view.k,.6,2);
   const scale=Math.min(k,(stage.clientWidth-32)/(w*view.k),(stage.clientHeight-140)/(h*view.k));
   node.style.transform='scale('+scale+')';
   const offset=(serial++%4)*14;
   const x=Math.max(12,Math.min(stage.clientWidth-w*view.k*scale-12,stage.clientWidth*.53+offset));
   const y=Math.max(15,Math.min(stage.clientHeight-h*view.k*scale-100,stage.clientHeight*.25+offset));
   const obj={node,x:(x-view.x)/view.k,y:(y-view.y)/view.k,w:w*scale,h:h*scale,scale};
   const mount=()=>{world.appendChild(node);items.set(node,obj);raise(node);locateNode(node,obj)};
   const remove=()=>{node.remove();items.delete(node)};
   mount();record(remove,mount);
   discard.onclick=()=>{remove();record(mount,remove)};
   field?.focus({preventScroll:true});
 }
 function movable(target){
   const n=target.closest('.scratch');
   if(!n)return null;
   raise(n);
   return target.closest('.itemHead')?items.get(n):view;
 }
 function moved(obj,x,y){
   if(!items.has(obj.node)||(obj.x===x&&obj.y===y))return;
   const toX=obj.x,toY=obj.y;
   record(()=>move(obj,x,y),()=>move(obj,toX,toY));
 }
 function bounds(){
   const result=[...items.values()];
   const loose=layers.get(world);
   if(loose?.strokes.size){
     const {x,y,width:w,height:h}=loose.node.getBBox();
     result.push({x,y,w,h});
   }
   return result;
 }
 return {enabled,exit:()=>select(''),busy:()=>!!writing,begin,draw,end,shortcut,movable,moved,bounds};
}
