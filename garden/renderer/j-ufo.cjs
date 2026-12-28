'use strict';
// Native grid 89 x 49, pivot where the tractor light leaves the belly.
module.exports=function ufo(c,t,alarm=0){
 const {cos,sin,floor,abs,round,sqrt,PI}=Math;
 const night='#201a42',rim='#3a3464',red='#ff6b66',cyan='#52ebfc',ice='#c9fff8',cream='#fffad0',peach='#ffad7a',gold='#ffdc55';
 c.save();c.translate(-1,-98);c.scale(2,2);
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const strip=(v,y,k,x=0)=>v.forEach((w,i)=>box(x-w,y+i,w*2+1,1,Array.isArray(k)?k[i]:k));
 const dot=(x,y,k)=>box(x,y,1,1,k);
 const panic=alarm>.38;
 const cycle=t*(panic?12:4.6);
 // Segmented underside and beam aperture
 strip([33,31,29,27,25,22,18,14,12,11,10,8],37,night);
 strip([31,29,27,25,22,19,15,12],38,['#443666','#453970','#594b8e','#7150a1','#645395','#473773','#5a4d92','#8783cf']);
 for(let side of [-1,1]){
  for(let i=0;i<4;i++){
   box(side*(21-i)-1,39+i,2,1,rim);
   box(side*(18-i)-1,39+i,2,1,'#bc83ce');
  }
  box(side*14-1,42,3,1,ice);dot(side*12,43,'#5ef4df');
 }
 strip([12,12,11,10,8],44,night);strip([10,10,8],45,['#9473c6',panic?red:cyan,panic?peach:ice]);
 box(-5,47,11,1,cream);
 // Hull outline
 strip([21,26,30,33,36,38,40,42,43,44,44,44,44,43,42,39,35,31,26,20,11],21,night);
 strip([23,29,32,35,37,39,41,42,43,43,43,43,42,40,38,34,30,25,19,10],22,
  ['#e2a0b2','#fff0d6','#efcdc7','#d8b6cb','#c59dc3','#b694c3','#9d83c0','#7f75ae','#6c609d','#685d9b','#514280','#453670','#473974','#493f75','#504576','#665084','#5c457e','#50426a','#383057','#2a254b']);
 for(let side of [-1,1]){
  for(let i=0;i<7;i++) {
   const hh=[27,31,34,36,38,40,41][i],ww=[3,6,8,9,9,10,9][i];
   box(side>0?hh-ww+1:-hh,23+i,ww,1,side>0?'#7d74bc':'#ffc48d');
   box(side>0?hh-ww+2:-hh+ww-3,23+i,2,1,side>0?'#8fbefb':'#ffecb7');
   if(side>0)dot(hh,23+i,'#cca9f5');else dot(-hh,23+i,cream);
  }
 }
 // Cockpit glass
 const canopy=[6,10,13,15,16,17,18,19,20,20,21,21,22,22,22,23,23,23,23,23,23,23,23,22,21,19,16,13,8];
 strip(canopy,0,night);
 for(let y=1;y<=27;y++){
   let w=canopy[y]-1;
   box(-w,y,2*w+1,1,y<=2?'#e8fbff':y<=5?'#91eefc':y<=10?'#5ecfe8':y<=16?'#48a1ce':y<=22?'#436ea5':'#433b76');
   if(y>=3) {
    box(-w,y,2,1,y<12?ice:'#7cc8ff');box(w-1,y,2,1,cyan);
    if(y>=6)box(w-4,y,3,1,'#4576ad');
   }
 }
 for(let i=0;i<5;i++)box(-17+floor(i/2),16-i,3,1,ice);
 box(-14,9,2,3,ice);box(-13,8,2,2,cream);box(-11,7,2,2,cream);box(-10,6,3,1,cream);
 dot(-18,18,ice);box(17,18,2,3,'#77dcfb');dot(17,22,'#ffefb8');
 // Little driver
 const lift=panic?round(sin(t*30)):round(sin(t*4)*.6);
 c.save();c.translate(panic?round(cos(t*32)):0,lift);
 const leaf='#8bdf5d',lime='#c6f77e',jade='#3eae64',skin='#227071';
 const tip=round(sin(t*6)*1.1);
 box(-1,6,3,6,night);box(0,6,1,6,jade);
 strip([1,2,2,2,1],3,night,tip);strip([1,1,1],4,[cream,panic?peach:gold,panic?red:peach],tip);
 strip([4,7,9,10,11,12,12,12,12,12,12,12,11,10,9,7,6,5,5,5],9,night);
 strip([4,7,9,10,10,11,11,11,11,11,11,10,9,8,6,5,4,4],10,[lime,lime,leaf,leaf,leaf,leaf,leaf,leaf,leaf,leaf,leaf,jade,jade,jade,skin,skin,skin,skin]);
 for(let i=0;i<6;i++)box(8+Math.min(1,i),14+i,2,1,jade);
 box(-8,12,4,1,lime);box(-9,13,2,2,lime);
 for(let side of [-1,1]){
   box(side*8-1,19,3,2,'#ef9182');
   if(panic){box(side*8,14,1,4,ice);box(side*8-1,16,3,1,ice);}
 }
 if(!panic&&((t+1.36)%2.7)<.13){
   box(-4,17,9,1,night);box(-3,18,7,1,skin);
 }else{
  strip([2,4,5,5,5,5,5,4,2],12,night);
  strip([2,3,4,4,4,3,2],13,'#fffdea');
  let gaze=panic?0:round(sin(t*2.25));
  if(!panic){box(-2+gaze,15,5,4,'#3b2360');box(-1+gaze,14,3,6,'#34224f');box(-1+gaze,15,2,2,'#fffef2');}
  else {box(-1,16,3,3,night);dot(-1,16,cream);}
 }
 if(panic){
   strip([1,2,2,2,1],21,night);box(-1,24,3,1,red);
 }else{
   box(-2,21,1,1,night);box(2,21,1,1,night);box(-1,22,3,1,night);
 }
 c.restore();
 for(let s of [-1,1]){
   let ax=s*9,ay=panic?21+rnd(s):25;
   function rnd(s){return round(sin(t*19+s)*1.4)}
   strip([1,3,3,3,2],ay-2,night,ax);
   strip([1,2,2],ay-1,[lime,leaf,jade],ax);
   dot(ax,ay+1,skin);
 }
 // Canopy seat ring
 for(let i=-29;i<=29;i++){
   let y=30-floor((i/29)**2*5);
   box(i,y-1,1,4,night);box(i,y,1,1,i<0?'#fff0d9':'#ada7f7');
   box(i,y+1,1,1,i<0?'#c993ae':'#7f6ac5');
 }
 for(let i=-43;i<=43;i++){
   const y=38-floor((i/43)**2*7);
   box(i,y-4,1,7,night);box(i,y-3,1,4,'#493776');
   box(i,y+1,1,1,i<0?'#ffd69a':'#c1aefa');
   box(i,y+2,1,1,i<0?'#bc78a3':'#7969b0');
 }
 // Running lamps
 for(let j=0;j<9;j++){
  const x=(j-4)*10,y=36-floor((x/43)**2*7),active=((floor(cycle)+9*100)%9===j);
  const a=panic?red:j%2?cyan:gold,b=panic?'#ffc795':j%2?ice:cream;
  strip([2,3,3,3,2],y-2,night,x);
  strip([1,2,1],y-1,[a,b,a],x);
  if(active){
    box(x-2,y-1,5,3,cream);box(x-1,y-3,3,7,b);dot(x,y,'#ffffff');
  }
 }
 c.restore();
}
