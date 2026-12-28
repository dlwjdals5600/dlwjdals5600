'use strict';
const {sin,cos,PI,round:r,min,max,abs}=Math,TAU=2*PI;
const {sat,sm,at,lerp,rand,dot,cross,glow,burst,path}=require('./gal-util.cjs');
const {days,cat,city}=require('./max-time.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const clips=require('./finale-clips.cjs');
function flower(c,t,v){
 if(v<.012)return;
 const k=sm(v),Y=155-29*min(1,k*1.33);
 c.save();
 const stem=[187,169,187,Y+2,191,Y,190,169];
 path(c,stem);c.strokeStyle='#25170d';c.lineWidth=2;c.fillStyle='#568907';c.stroke();c.fill();
 c.translate(188,Y);c.rotate(sin(t*3.4)*.068+.35*(1-v));
 for(let i=0;i<5;i++){
  const a=i*TAU/5;
  const b=sm((k-i*.055)/.77);if(b<=.01)continue;
  c.save();c.rotate(a);
  const u=b*(1+.11*sin(PI*b));c.scale(u,u);c.translate(0,-2-b*4);
  const rows=[[4,-16],[7,-14],[9,-12],[10,-10],[11,-7],[11,-4],[10,-1],[8,2],[5,5]];
  for(const [w,y] of rows)dot(c,-w-1,y-1,2*w+2,4,'#4d1431');
  dot(c,-5,-17,10,4,'#4d1431');
  for(const [w,y] of rows)dot(c,-w+1,y+1,2*w-2,3,y>=-4?'#f84870':y>=-12?'#ff819d':'#ffaabb');
  dot(c,-4,-14,8,3,'#ffe7ce');dot(c,-7,-11,5,3,'#ffcfce');dot(c,-2,-5,3,8,'#ffb8a6');
  c.restore()
 }
 const s=7*min(1,v*4);dot(c,-s,-s+2,2*s,2*s-4,'#b24336');dot(c,-s+2,-s,2*s-4,2*s,'#b24336');
 dot(c,-s+2,-s+2,2*s-4,2*s-4,'#ffb62c');dot(c,-3,-5,5,7,'#fffabe');dot(c,-5,-2,9,4,'#fff38c');c.restore()
}

// Atlas-space attachment pins for the sprout, kerchief knot and pendant.
const pins=[
 [191,85,157,198,199,207],[504,85,469,198,514,207],[817,85,782,198,827,207],[1132,85,1098,198,1140,207],
 [192,461,146,542,180,564],[491,407,449,492,475,505],[824,411,775,482,794,504],[1136,453,1092,548,1113,568],
 [188,736,149,806,199,839],[487,707,464,804,516,812],[785,695,763,793,819,797],[1092,714,1055,806,1123,821],
 [148,1078,102,1155,0,0],[486,1087,434,1156,0,0],[801,1088,763,1163,0,0],[1106,1031,1068,1132,1110,1148]
];
const streakTime = n => days.find(d=>d.streak===n)?.at ?? Infinity;
const ribbon=streakTime(3),scarf=streakTime(30),flare=streakTime(100);
const layers=new Map();
function material(atlas,pose,k){
 const tag=pose+'/'+k;if(layers.has(tag))return layers.get(tag);
 const p=clips[pose],w=p[2]-p[0]+15,h=p[3]-p[1]+15,b=createCanvas(w,h),z=b.getContext('2d');
 z.drawImage(atlas,p[0]-7,p[1]-7,w,h,0,0,w,h);
 const q=z.getImageData(0,0,w,h),a=q.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let d=(j*w+i)*4,R=a[d],G=a[d+1],B=a[d+2],top=j+p[1]-7<pins[pose][1]+9;
   if(a[d+3]<15||G<22||G<B+4||G<R*.855||B>R*2.5||G<(R+B)*.63||!top&&k===1)continue;
   const warm=top?k===3:k>=2;
   const u=sat((G+R*.36-18)/300);
   const ramp=warm?['341128','8a3222','cd6019','ffa427','ffc73b','ffea67','fff9bb','ffffea']:['152441','0a5564','078579','0ca788','1fcda1','60e4b2','a5ffb9','ecffe7'];
   const col=parseInt(ramp[min(7,Math.floor(u*8.65))],16);
   a[d]=col>>16;a[d+1]=col>>8&255;a[d+2]=col&255
 }
 z.putImageData(q,0,0);layers.set(tag,b);return b
}
function bow(c,t){
 for(let side of [-1,1]){
   c.save();c.scale(side,1);c.rotate(.075*sin(t*5));
   for(let b=0;b<2;b++){dot(c,1+b,-6+b,9-2*b,12-2*b,b?'#e9304c':'#5f203a');dot(c,6+b,-9+b,8-2*b,18-2*b,b?'#fa5664':'#5f203a')}
   dot(c,8,-7,4,3,'#ffbfaa');c.restore()
 }
 dot(c,-4,-5,8,10,'#8f203c');dot(c,-3,-4,6,7,'#ffc67c');
}
function bell(c,t,p){
 c.save();c.rotate(.09*sin(t*5)+sin(14*(t-city[1]))*.32*Math.exp(-2*(t-city[1])));
 c.scale(p,p);
 const b=(x,y,w,h,k)=>dot(c,x,y,w,h,k);
 b(-5,-6,10,8,'#452034');b(-3,-5,6,5,'#ffdb56');
 for(const [k,tone] of [[13,'#481f28'],[10,'#c15d1a'],[9,'#ffbb29']]){
   b(-k,10-k+4,2*k,2*k-8,tone);b(-k+3,10-k,2*k-6,2*k,tone);b(-k+1,10-k+2,2*k-2,2*k-4,tone)
 }
 b(-10,7,20,4,'#f79c20');b(-8,4,12,6,'#ffe95e');b(-6,3,5,5,'#fffede');
 b(-3,10,6,5,'#42192a');b(-1,14,3,6,'#52251d');
 cross(c,7,3,6*(.5+.5*cos(4*t))**5);c.restore()
}
function body(c,atlas,t,pose,s,w,h){
 const p=clips[pose],pin=pins[pose],x=pin[0],y=pin[1],g=at(t,cat[5],cat[5]+.42),guard=at(t,cat[4],cat[4]+.47);
 c.save();c.translate(-s*w*.5,-s*h*.5);c.scale(s,s);c.translate(7-p[0],7-p[1]);
 if(t>=flare){
   const a=at(t,flare,flare+.4);
   for(let j=0;j<18;j++){
     let u=(t*.87+rand(j*41))%1,dx=p[0]+31+14*sin(6*u+j*11),dy=pin[1]+64-64*u+8*sin(j*8);
     glow(c,dx,dy,15,'#ff9533',a*sin(u*PI)*.46);cross(c,dx,dy,(j%4===0?6:3)*a*sin(u*PI),'#ffde6c');
   }
 }
 if(g>0)glow(c,x,y-29,105,'#ffb71b',.57*g);
 if(!guard)c.drawImage(atlas,p[0]-7,p[1]-7,w,h,p[0]-7,p[1]-7,w,h);
 else c.drawImage(material(atlas,pose,t>=cat[5]+.15?3:t>=scarf?2:1),p[0]-7,p[1]-7);
 if(t>ribbon){let k=at(t,ribbon,ribbon+.22);c.save();c.translate(pin[2],pin[3]);c.scale(k,k);bow(c,t);c.restore()}
 if(t>city[1]&&pin[4]){
   const a=at(t,city[1],city[1]+.31);
   c.save();c.translate(pin[4],pin[5]);
   bell(c,t,a*(1+.23*sin(a*PI))*(pose>=4&&pose<=7?.7:1));c.restore();
   burst(c,pin[4],pin[5],(t-city[1])/.52,45,'#ffce39',10)
 }
 c.translate(x,y);
 const young=at(t,cat[1],cat[1]+.35)*(1-at(t,cat[2],cat[2]+.21));
 if(young>.01){
   c.save();c.translate(0,-26);c.scale(young,young);c.rotate(.12*sin(5*t));
   for(let j=0;j<18;j++){
     const w=1+r(10*Math.sin(PI*j/17)**.7),X=-r(j*.39);
     dot(c,X-w,-j*2,2*w,2,'#2b4515');
     if(w>2){dot(c,X-w+2,-j*2,2*w-4,2,'#89cc17');dot(c,X+1,-j*2,w-3,2,'#daff66')}
   }c.restore()
 }
 let f=at(t,cat[2],cat[2]+.64)*(1-at(t,cat[5]-.24,cat[5]+.21));
 if(f>.01){
   c.save();c.translate(-1,-24);c.scale(1.22,1.22);c.translate(-188,-172);flower(c,t,f);c.restore()
 }
 if(t>=cat[3]){
   const power=at(t,cat[3],cat[3]+.63),tone=g>.5?'#ffcb42':guard>.1?'#39ffcc':'#f7fe6a';
   glow(c,0,-42,73,tone,(.21+.09*sin(t*4))*power);
   for(let i=0;i<14;i++){
     const u=(t*.66+rand(9*i))%1,dx=87*sin(i*45+u*.71),dy=-103*u+10*sin(i);
     const p=sin(PI*u)**2*power;glow(c,dx,dy,8,tone,p*.71);
     cross(c,dx,dy,(i%4?3.4:7)*p,i%2===0?tone:'#fffacf')
   }
 }
 if(g>0){
   for(let [dx,dy,j] of [[-61,-32,.3],[45,-60,1.75],[-25,-51,.4],[2,-19,0],[62,-41,2]]){
     const v=.5+.5*sin(j*5+5*t);cross(c,dx,dy,g*(3+7*v),'#fffdda');glow(c,dx,dy,15,'#ffca1c',v*g*.8)
   }
 }
 c.restore();
}
module.exports=body;
