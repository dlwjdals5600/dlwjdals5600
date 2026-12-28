'use strict';
// A serpentine guardian, hand drawn on a reduced-resolution pixel plane.
// Distance along the spine transports scales, crest, and feet together.
const {createCanvas} = require('@napi-rs/canvas');
const {PI,ceil,round,sin,cos,min,max,atan2,hypot,pow}=Math;
const {at,sat,rand,cross,glow,burst}=require('./gal-util.cjs');
const TAU=2*PI, W=1254,H=174;
const sprite=createCanvas(836,116),g=sprite.getContext('2d');
const ink='#321930',tealink='#19233c',russet='#9f481b',burnt='#e27918',gold='#ffb922',sun='#ffe44e',lite='#fff9ac',ivory='#fff7d6',white='#fffff2',jade='#048b80',teal='#0e506a',mint='#38e6bd',ice='#abffe1';
function line(k,w,...p) {
 g.beginPath();g.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
 g.lineWidth=w;g.strokeStyle=k;g.stroke()
}
function poly(k,s,w,...p) {
 g.beginPath();g.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
 g.closePath();if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}
 g.fillStyle=k;g.fill()
}
const patch=(k,...p)=>poly(k,null,0,...p);
function dot(x,y,w,h,k){g.fillStyle=k;g.fillRect(x-w/2,y-h/2,w,h)}
function oval(x,y,rx,ry,k,s,w=3){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);
 if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}
 g.fillStyle=k;g.fill()
}
function ribbon(k,w,start,...pieces){
 g.beginPath();g.moveTo(...start);
 for(let piece of pieces)g.bezierCurveTo(...piece);
 g.lineWidth=w;g.strokeStyle=k;g.stroke()
}
function star(x,y,s,k){
 dot(x,y,s*.42,s*2,k);dot(x,y,s*1.66,s*.42,k);dot(x,y,s*.77,s*.84,white)
}
function plume(t,l){
 const d=3*sin(t*7+l);
 poly(teal,tealink,4,-9,1,1,-10,17,-14,28,-22+d,25,-11,17,-5,34,-7+d,46,-14+d,40,-2,29,5,20,6,30,10+d,39,10+d,29,18+d,16,18,4,15,-7,8);
 patch(jade,-7,-2,5,-11,15,-12,25,-19+d,22,-9,9,-3,25,-4,43,-11+d,34,0,12,6,22,12,34,12+d,25,16+d,9,13,-5,5);
 patch(mint,-6,-3,6,-11,15,-12,24,-17+d,14,-8,4,-5,11,-1,29,-5,40,-8+d,32,-2,15,2,4,0,0,5,12,10,26,14,10,13,-1,9,-6,4);
 line(ice,2,-3,-3,4,-8,15,-11);
 line(ice,2,3,-2,15,0,27,-3)
}
function leg(t,num,near){
 const s=sin(6*t+.76*num+(near?0:PI));
 const kick=num?1:-1;
 g.save();g.scale(kick,1);g.rotate(.26*s);
 const k=near?gold:'#ce762b',col=near?ivory:'#e89844';
 const end=18+4*s;
 poly(k,ink,4,-10,-3,1,-7,12,-5,18,3,13,11,22,end-1,19,end+7,9,end+5,2,13,3,7,-5,6);
 patch(near?burnt:russet,-7,1,10,3,8,9,17,end,11,end,3,12,4,6,-7,4);
 patch(near?sun:gold,6,-4,12,-4,16,3,10,7,11,3);
 poly(jade,ink,2,9,12,14,9,19,13,10,18,7,16);
 line(mint,2,10,15,16,12);
 g.translate(19,end+2);g.scale(kick,1);
 oval(0,0,8,5,col,ink,3);
 for(let i=0;i<3;i++){
   const x=-6+5*i,y=1+sin(i*1.5)*2;
   poly(col,ink,2,x-2,y-3,x+3,y-2,x+2,y+2,x-4,y+4,x-4,y)
 }
 g.restore()
}
function horn(x,y,angle){
 g.save();g.translate(x,y);g.rotate(angle);
 poly('#db8833',ink,4,-5,2,-6,-13,-3,-24,1,-30,1,-15,7,-20,9,-31,14,-36,15,-24,12,-17,24,-22,22,-16,13,-10,6,-8,4,0);
 patch('#ffe68d',-4,2,-5,-13,0,-25,0,-12,10,-18,11,-30,14,-34,12,-18,8,-14,22,-20,17,-14,4,-9,2,0);
 line(white,2,-3,-5,-3,-14,0,-21);line(white,2,9,-20,13,-33);
 g.restore()
}
function eye(x,y,r,smile){
 g.save();g.translate(x,y);g.scale(r,r);
 if(smile>.75){
   line(ink,4,-6,0,-4,-3,0,-5,4,-4,7,0);g.restore();return
 }
 g.scale(1,1-.68*smile);oval(0,0,9,11,white,ink,3);
 oval(-1,0,7.4,9.5,'#33131a');oval(0,4,5.8,5.4,'#9e4825');
 oval(-1,1,5,7,'#301828');
 oval(-3,-4,3.5,3.5,white);
 dot(3,3,3.6,3.6,white);dot(0,8,4,1.7,'#ffca57');g.restore()
}
function dragonHead(t,nod){
 // crest, cheek fans and branching deer horns
 const f=sin(t*8),s=cos(t*6);
 g.save();g.translate(-15,-17);g.rotate(-1.14);g.scale(.8,.8);plume(t,2);g.restore();
 horn(-22,-18,-.14);horn(13,-19,.26);
 g.save();g.translate(15,-9);g.rotate(-.07);plume(t,1.2);g.restore();
 g.save();g.translate(17,10);g.rotate(.34);g.scale(.95,.94);plume(t,3);g.restore();
 g.save();g.translate(3,21);g.rotate(.38);g.scale(.77,.6);plume(t,.8);g.restore();
 poly(gold,ink,4,7,-13,21,-25,29,-25,41,-29,37,-17,23,-8,17,-6);
 patch('#f58266',19,-17,28,-22,37,-25,33,-18,21,-11);
 line(lite,2,18,-20,25,-24,36,-25);
 const fore=[[-31,4],[-45,-12+f*4,-48,-26,-62,-22+s*4],[-72,-16+s*4,-66,-11,-63,-13]];
 for(let [k,w] of [[ink,4],[sun,2.3]])ribbon(k,w,...fore);
 // Round face and two lobes of the jaw
 poly(gold,ink,5,-34,10,-37,-4,-34,-14,-25,-23,-14,-27,3,-28,17,-23,25,-12,28,0,24,13,16,20,2,26,-25,25);
 patch(sun,-34,3,-35,-6,-31,-16,-21,-22,-7,-26,8,-24,16,-18,15,-9,10,-5,18,-6,15,8,-21,14,-33,6);
 patch(lite,-33,-9,-28,-17,-21,-21,-10,-23,-16,-18,-25,-16);
 patch(burnt,15,-19,23,-11,26,-2,23,11,12,18,18,1,14,-1,23,-7);
 for(let [x,y] of [[17,-12],[23,-5],[19,1]])line(lite,2,x-2,y-1,x+1,y+1,x+3,y-1);
 poly(ivory,ink,3,-35,11,-11,8,12,6,23,10,19,18,10,25,1,28,-6,26,-9,33,-17,30,-24,34,-32,30,-35,24);
 patch(white,2,13,14,9,24,9,33,4,30,13,24,17,31,17,22,23,11,22);
 patch('#ffd18c',21,18,12,23,4,23,12,21);
 // mane meeting forehead and raised eyebrows
 g.save();g.translate(-10,-21);g.rotate(-.44);g.scale(.84,.59);plume(t,2.3);g.restore();
 poly(mint,tealink,3,-30,-19,-21,-26,-5,-24,5,-28,-1,-19,-12,-14,-19,-19);
 line(ice,2,-25,-21,-20,-23,-9,-20,-3,-23);
 poly('#fc714b',ink,2,-17,-17,-13,-23,-9,-17,-13,-11);
 dot(-14,-18,2.8,3.1,white);
 const blink=max(nod>0?at(nod,.25,.75):0,1-at(Math.abs(t-25.35),.02,.10));
 eye(-29,-1,.67,blink);eye(1,-1,1,blink);
 line(ink,2,-7,-14,1,-15,9,-19);
 line(ivory,2,-6,-16,2,-18,9,-21);
 oval(13,11,6,3.3,'#fc8879');line('#fff6c9',1.5,11,10,10,12);line('#fff6c9',1.5,16,10,15,12);
 // Bean-shaped muzzle, smile and a pair of little teeth
 poly('#6b2634',ink,3,-38,14,-15,11,-6,12,0,13,-6,23,-14,27,-25,27,-34,23);
 patch('#fa7671',-30,24,-26,21,-20,20,-11,21,-8,23,-16,26,-25,26);
 poly(white,ink,1.5,-36,15,-29,16,-32,21);
 poly(white,ink,1.5,-15,16,-7,14,-10,21);
 poly('#ffe9b1',ink,4,-41,6,-35,3,-24,4,-17,7,-12,11,-5,13,-12,17,-19,17,-25,15,-33,18,-42,16,-45,12);
 patch(white,-41,7,-36,4,-24,5,-18,8,-17,11,-25,9,-35,9,-43,11);
 oval(-39,9,2,2.4,ink);oval(-28,10,2.3,2.6,ink);
 line('#ffe99c',2,-22,29,-14,29,-9,26);
 // Golden, windswept whisker curls
 let p=[[-16,12],[-3,16,0,29,17,30+s*3],[34,33+s*3,44,20+6*f,54,25+5*f],[67,31+6*f,55,40+5*f,52,35+5*f]];
 for(let [col,w] of [[ink,5],['#fc9727',3.5],[lite,1.7]])ribbon(col,w,...p);
}

module.exports=function guardian(c,t){
 if(t<23.85)return;
 const opacity=c.globalAlpha;if(opacity<=0)return;
 const v=sat((t-23.85)/3.05);
 const x=316+1007*pow(1-v,1.37);
 const nod=at(t,26.96,27.27)*(1-at(t,27.37,27.76));
 const rest=at(t,26.18,26.89),clock=t-26.9;
 const y=85+12*sin(clock*4.17)*(1-rest)+rest*(13+3*sin(clock*4.5))+12*nod;
 const phase=clock*5.7-2.5*Math.pow(max(0,-clock),1.3)-.18;
 const span=389;
 function height(dx){
  const a=dx*.0309-phase,k=at(dx,-10,107);
  return y*(1-k)+(78-32*sin(a)-4*sin(dx*.047+phase*.75))*k;
 }
 function frame(dx){
  const rad=19.5-14.8*(dx/span)**2;
  const slope=(height(dx+.5)-height(dx-.5));
  return {x:dx,y:height(dx),ang:atan2(slope,1),r:rad};
 }
 g.save();g.clearRect(0,0,836,116);g.scale(2/3,2/3);g.translate(round(x),0);g.lineJoin='round';g.lineCap='round';
 const spine=[];
 let dist=0;
 for(let d=0;d<=span;d++){
   let p=frame(d);if(d)dist+=hypot(1,p.y-spine[d-1].y);
   p.s=dist;spine.push(p)
 }
 function align(p){g.save();g.translate(p.x,p.y);g.rotate(p.ang)}
 function sample(l,from=0){
   let a=from;return spine.filter(p=>{if(p.s<a)return false;a+=l;return true})
 }
 for(let d of [122,288]){
   align(spine[d]);g.translate(0,8);g.scale(.75,.75);leg(t,d===122?0:1,false);g.restore()
 }
 for(const p of sample(13,26)){
   align(p);const k=.52+.48*p.r/20;g.translate(0,-p.r+2);g.scale(k,k);
   let tip=sin(t*7+p.s*.074)*2;
   poly(teal,tealink,3,-9,1,-3,-7,1,-9,14,-14+tip,9,-5,13,-4,7,5,-3,7);
   patch(mint,-9,1,-2,-7,12,-13+tip,6,-7,0,-3,-6,1);
   dot(-3,-5,4,2,ice);g.restore()
 }
 align(spine[span]);g.rotate(.1*sin(t*5));plume(t,-1);g.restore();
 function strip(a,b,k,edge=0){
   const pts=[];
   for(let i=0;i<=span;i+=1){
     const p=spine[i],d=p.r*a-edge;
     pts.push(p.x-sin(p.ang)*d,p.y+cos(p.ang)*d)
   }
   for(let i=span;i>=0;i--){
     const p=spine[i],d=p.r*b+edge;
     pts.push(p.x-sin(p.ang)*d,p.y+cos(p.ang)*d)
   }
   patch(k,...pts)
 }
 strip(-1,1,ink,2.6);strip(-1,1,burnt);strip(-.98,.42,gold);strip(-.9,-.28,sun);
 strip(-.89,-.78,lite);strip(.23,1,russet);strip(.36,.96,'#ffc376');strip(.4,.80,ivory);
 for(const p of sample(12,38)){
   align(p);const h=.25+.75*p.r/20;g.scale(h,h);
   line('#d98729',1.5,2,8,-2,13,-3,17);line(white,1.8,4,9,1,13,1,15);
   line('#d87419',2,-7,-4,-4,0,0,1,4,-3);line(lite,2,-7,-7,-3,-3,1,-3);
   line('#fb9c2e',2,0,-12,3,-8,7,-9,10,-11);
   dot(3,-12,5,3,white);
   g.restore()
 }
 for(let d of [91,257]){
   align(spine[d]);g.translate(0,3);g.scale(.90,.90);leg(t,d===91?0:1,true);g.restore()
 }
 for(const p of sample(32,59)){
   let q=pow(.5+.5*sin(t*8+p.s*.034),6);
   if(q>.06)star(p.x,p.y-p.r*.49,6*q,ivory)
 }
 const theta=-.14-.23*nod-.11*rest+.065*sin(t*5.6);
 g.save();g.translate(0,y);g.rotate(theta);dragonHead(t,nod);g.restore();
 g.restore();
 c.save();
 for(let j=0;j<55;j++){
   const u=(t*.85+rand(j*7))%1,d=5+rand(j*19)*428+u*90;
   const xx=x+d,yy=height(d)+(j%2?1:-1)*(19+rand(j*11)*24+9*u);
   if(xx>=W||yy<7||yy>159)continue;
   const k=sin(u*PI)*at(yy,8,18)*(1-at(yy,149,158));c.globalAlpha=opacity*k;
   if(j%4===0)glow(c,xx,yy,13,'#ffb22a',.71);
   cross(c,xx,yy,(j%4===0?7:3.6)*k,j%3?lite:ice)
 }
 c.globalAlpha=opacity;
 glow(c,x,y,78,'#ffcf3d',.47);
 c.imageSmoothingEnabled=false;c.drawImage(sprite,0,0,W,H);
 const bx=x-63,by=y+35+3*sin(6*t)-3*nod;
 glow(c,bx,by,18,'#ffbe29',.76);
 cross(c,bx,by,6+2*sin(t*7),'#ffffeb');
 c.restore()
};

