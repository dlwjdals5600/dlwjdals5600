'use strict';
const {createCanvas}=require('@napi-rs/canvas');
const {byYear,state,cat,city,totals,ac,ct,isPublic}=require('./max-time.cjs');
const {at,sat,sm,dot,cross,glow,path}=require('./gal-util.cjs');
const {sin,cos,PI,round:r,min,max,floor}=Math;
const top=414,W=1254,H=744,colors=['#253450','#16583b','#218c48','#3dc862','#87ed80'];
const ink='#0d172f',muted='#b4c5dd',pearl='#f8f5e9',leaf='#9dfaab',gold='#ffdd8a',blue='#8fdfff';
const text=(c,s,x,y,sz,col,align='left',weight='bold')=>{
 c.font=weight+' '+sz+'px "Malgun Gothic"';c.fillStyle=col;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,r(x),r(y));return c.measureText(s).width
};
function rr(c,x,y,w,h,rad,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,rad);c.fill()}
const icons={
 sprout:['         3333','       333332',' 333  3322222','3222232222221',' 22222122111 ','  1112111    ','     11      ','      1      ','      1      '],
 town:['       33    ','      2222   ','      2442   ',' 3333 2442   ',' 2442 2222222',' 2222 2442442',' 2442 2442442',' 2222 2222222',' 2442 2442442','1111111111111'],
 bell:['    111    ','   12221   ','  1233221  ',' 123432221 ',' 124332221 ',' 123332221 ',' 123332221 ','12333222221','11111111111','    22     ']
};
function icon(c,key,x,y,k=3){
 const pal=key==='sprout'?['','#319f68','#58d279','#c4fb81']:key==='town'?['','#437bc6','#679cec','#adfafa','#ffe5a4']:['','#ad6522','#ffac27','#ffda5a','#fffde0'];
 icons[key].forEach((s,j)=>Array.from(s,(z,i)=>{if(z!==' ')dot(c,x+i*k,y+j*k,k,k,pal[+z])}));
}
function metric(c,x,key,val,tone){
 const len=text(c,val,x,458,26,tone,'right');
 text(c,key,x-len-11,457,21,muted,'right')
}
const cache=new Map();
function grid(b){
 if(cache.has(b.i))return cache.get(b.i);
 const q=createCanvas(W,H-top),c=q.getContext('2d');c.translate(0,-top);
 dot(c,0,top,W,H-top,ink);dot(c,0,top,W,2,'#416188');
 for(const d of b.cells){
  if(d.date.endsWith('-01'))text(c,parseInt(d.date.slice(5,7))+'월',d.x-8,566,18,muted);
  rr(c,d.x-9,d.y-9,18,18,3,colors[0])
 }
 for(let i=0;i<3;i++)text(c,['월','수','금'][i],22,618+44*i,17,muted,'center');
 if(cache.size>=8)cache.delete(cache.keys().next().value);
 cache.set(b.i,q);return q
}
function ledger(c,t,data){
 const {b,activity,cumulative,al,cl}=data;
 text(c,isPublic?'공개 기록':'가상 기록',46,457,22,muted);
 dot(c,157,437,2,20,'#405274');text(c,b.year+'년',181,458,26,pearl);
 for(let j=0;j<2;j++){
  const l=j?cl:al,when=(j?city:cat)[l-1],x=j?801:349,amt=j?cumulative:activity;
  const col=j?gold:leaf,elapsed=t-when,m=when===0?0:1-at(elapsed,.39,1);
  icon(c,j?'town':'sprout',x,431);
  text(c,(j?'도시':'잔디')+' Lv.'+l,x+52,456,25,m?col:pearl);
  const w=text(c,amt.toLocaleString('en-US')+(j?'건':'일'),j?1208:730,458,27,col,'right');
  if(w<130)text(c,j?'누적 기여':'누적 활동',(j?1208:730)-w-13,456,19,muted,'right');
  if(m>0){
    glow(c,x+145,449,37,col,.29*m);
    for(let k=0;k<4;k++)cross(c,x+112+k*17,440+10*(k%2)-18*elapsed,(k%2?6:4)*Math.sin(elapsed*Math.PI),col)
  }
 }
 dot(c,313,434,2,27,'#304765');dot(c,763,434,2,27,'#304765');
 const first=max(0,min(byYear.length-6,b.i-2));
 const last=min(first+5,byYear.length-1);
 const start=80,end=1170,y=495,step=(end-start)/max(1,last-first);
 dot(c,start,y-1,end-start,3,'#324463');
 let cursor=start+step*(b.i-first+min(.982,b.i<last?(t-b.begin)/(b.end-b.begin+.16):0));
 if(cursor>start)dot(c,start,y-1,cursor-start,3,'#65dba5');
 for(let i=first;i<=last;i++){
  const xx=start+step*(i-first),on=i===b.i,done=i<b.i,col=on?gold:done?'#7eeabd':'#94aaca';
  rr(c,xx-8,y-8,16,16,4,ink);rr(c,xx-5,y-5,10,10,2,col);
  if(on){
    glow(c,xx,y,18,'#ffc367',.53);dot(c,xx-5,y-5,10,10,gold);
    c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.roundRect(xx-9,y-9,18,18,5);c.stroke()
  }
  text(c,String(byYear[i].year),xx,531,on?21:19,col,'center')
 }
 cross(c,cursor,y,5.4,'#d7fff4');
}
function results(c,t){
 dot(c,625,434,2,91,'#344c6d');
 for(let j=0;j<2;j++){
   const x=j?678:49,w=527,amt=j?totals.contributions:totals.active;
   const col=j?gold:leaf;
   icon(c,j?'town':'sprout',x,430);
   const levels=j?ct:ac, level=levels.filter(n=>n<=amt).length, next=levels[level];
   const name=next?(j?'도시':'잔디'):(j?'미래 도시':'전설의 잔디');
   text(c,name+' Lv.'+level,x+52,456,26,pearl);
   const label=text(c,amt.toLocaleString('en-US')+(j?'건':'일'),x+w,456,amt>=1000000?23:28,col,'right');
   if(label<210)text(c,j?'누적 기여':'누적 활동',x+w-label-12,455,19,muted,'right');
   const phase=at(t,24.15+j*.10,25.10+j*.10);
   const width=next?min(w-1,r(phase*w*amt/next)):r(phase*w);
   rr(c,x,473,w,14,6,'#2b3958');
   if(width>2)rr(c,x,473,width,14,6,j?'#ffb23a':'#50d990');
   if(width>9)dot(c,x+4,475,width-8,3,j?'#ffec91':'#acffaa');
   if(phase>=1&&!next){
     c.save();c.beginPath();c.rect(x,473,w,14);c.clip();
     const k=x-60+(w+120)*((t-25.10-j*.1)%1.28)/1.28;
     for(let i=-4;i<5;i++){
       c.globalAlpha=(5-Math.abs(i))*.12;for(let v=0;v<7;v++)dot(c,k-2*v+6*i,473+v*2,7,2,'#fffce7')
     }c.restore()
   }
   for(let i=1;i<10;i++)dot(c,x+r(w*i/10),473,2,14,ink);
   if(width>4&&phase<1){glow(c,x+width,480,15,col,.64);cross(c,x+width,480,9)}
   if(next){
     text(c,'Lv.'+(level+1)+'까지',x,522,21,muted);
     text(c,(next-amt).toLocaleString('en-US')+(j?'건':'일')+' 남음',x+w,522,23,col,'right');
     continue;
   }
   const mark=at(t,24.53,25.22);
   c.save();c.translate(x+12,512);c.scale(2,2);
   for(let [y,k] of [[-5,2],[-4,3],[-3,5],[-2,6],[-1,6],[0,5],[1,4],[2,3],[3,2],[4,1]])dot(c,-k,y,k*2,1,'#ffb63e');
   dot(c,-5,-4,10,6,'#ffe065');dot(c,-6,-5,2,3,'#ffec93');dot(c,4,-5,2,3,'#ffec93');dot(c,-2,-6,4,4,'#fff397');dot(c,-5,4,10,2,'#e88739');dot(c,-5,4,10,1,'#ffed99');
   dot(c,-1,-2,2,2,'#ff9254');c.restore();
   text(c,j?'하늘섬 해금':'황금 새싹 획득',x+36,522,21,pearl);
   text(c,'MAX',x+w,522,23,gold,'right');
   cross(c,x+w-65,512,mark*(6+2*sin(t*7)),gold);
 }
}
function board(c,t){
 const progress=state(t);
 c.drawImage(grid(progress.b),0,top);
 for(let d of progress.list){
   rr(c,d.x-9,d.y-9,18,18,3,colors[d.level]);const a=t-d.at;
   if(a<.19){
     c.save();c.globalAlpha=.83*(1-at(a,.02,.19));c.lineWidth=1.8;c.strokeStyle='#edffd4';c.beginPath();
     c.roundRect(d.x-9,d.y-9,18,18,3);c.stroke();c.restore()
   }
 }
 const latest=progress.list.at(-1);
 if(latest){
   const x=latest.x,y=571;
   path(c,[x-5,y,x+5,y,x,y+6]);c.fillStyle=gold;c.fill();
 }
 dot(c,47,540,1160,1,'#263657');
 if(t<24)ledger(c,t,progress);else results(c,t);
}
module.exports={board};
