'use strict';
const {sin,cos,PI,round:r,min,max,abs,floor}=Math,TAU=2*PI;
const {sat,sm,lerp,at,rand,dot,cross,glow,burst,path,track}=require('./gal-util.cjs');
const {city,bothMax}=require('./max-time.cjs'),{skyline,island}=require('./max-city.cjs');
const pavilion=require('./max-pavilion.cjs');
const lockedTower=require('./finale-tower.cjs');
const {sprites}=require('./shuttle.cjs'),festival=require('./festival.cjs');
const W=1254,H=414;
const seasons=[[1.50,2.28,0],[10.09,10.94,1],[15.48,16.28,2],[20.71,21.67,0]];
function backdrop(c,art,t){
 c.save();c.imageSmoothingEnabled=false;
 let which=2,next,prog;
 for(let [lo,hi,k] of seasons){
   if(t>=hi)which=k;
   else if(t>=lo){prog=at(t,lo,hi);next=k;break}
 }
 c.drawImage(art,0,418*which+1,W,H,0,0,W,H);
 if(next!=null){
  c.save();const xx=r(-86+prog*(W+172));c.beginPath();c.moveTo(-1,0);
  const xs=[];
  for(let y=0;y<=H+4;y+=4){
    const x=xx+r(17*cos(.034*y)+.22*(200-y)+8*rand(y));c.lineTo(x,y);xs.push(x)
  }
  c.lineTo(-1,H+4);c.clip();
  c.drawImage(art,0,418*next+1,W,H,0,0,W,H);c.restore();
  c.save();
  for(let j=0;j<xs.length;j+=2){
   let x=xs[j]+32*sin(j*13),y=j*4;
   if(x>0&&x<W){
     c.globalAlpha=.85*sin(PI*prog);if(j%6===0)cross(c,x,y,2+6*rand(j*488));else dot(c,x,y,4,3,next===0?'#ffbfda':next===1?'#ffdc97':'#deefff')
   }
  }
  c.restore()
 }
 c.restore()
}
function air(c,t){
 for(let i=0;i<60;i++){
   const x=215+rand(i*36)*1025,y=7+rand(i*72+3)*130,u=(.5+.5*cos((t*(10+i%7)/28+rand(i*71))*TAU));
   if(i%3===0)cross(c,x,y,4*u*u,'#fff8c9');else if(u>.74)dot(c,x,y,2,2,u>.92?'#fff6da':'#cbc9ff')
 }
 if(t>4.06&&t<10.06)for(let j=0;j<5;j++){
  const q=(t-4.06)/6,xx=1310-1450*q+abs(j-2)*19,y=111-89*sin(q*PI)+j*6+sin(t*3+j)*4;
  const p=sin(11.8*t+j)*4;
  c.lineWidth=1.75;c.strokeStyle='#302c59';c.beginPath();c.moveTo(xx-6,y+p);c.lineTo(xx-2,y+.4*p-1);c.lineTo(xx,y+1);c.lineTo(xx+2,y+.4*p-1);c.lineTo(xx+6,y+p);c.stroke()
 }
 
}
function train(c,t){
 if(t<7.9||t>11.18)return;
 const x=1280-(t-7.9)*419;
 c.save();c.translate(r(x),346);c.scale(-.56,.56);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(let i=3;i>=0;i--)c.drawImage(sprites[i],-129-i*115,-83);
 c.restore();
}
function river(c,t){
 c.save();
 for(let i=0;i<117;i++){
  const u=(rand(i*36+23)+t*(12+i%13)/28)%1;
  const x=442+rand(89+i*34)*809-8*u+4*cos(i*7+u*PI),y=373+rand(i*128+9)*37+2*u;
  const s=sin(PI*u)**3;if(s<.14)continue;c.globalAlpha=.85*s;
  dot(c,x,y,s*(6+rand(i*12)*14),i%4?1:2,['#fede8b','#8bdfff','#fffbd9','#ffae7b','#387cf0'][i%5]);
  if(i%12===0)cross(c,x,y,s*4.2,'#fff8b0')
 }
 c.globalAlpha=1;
 for(let x of [510,860,952,1049,1234])glow(c,x,295,10,'#ffb454',.37+.18*sin(TAU*t*(8+x%6)/28+x));
 for(let j=0;j<10;j++){const u=(t*1.5+rand(j+43))%1;c.globalAlpha=.81*sin(u*PI);dot(c,417+j*3,325+12*u,2,4,'#e0fcff')}
 c.restore();
}
function climate(c,t){
 c.save();const snow=1-at(t,1.54,2.25)+at(t,15.57,16.24)-at(t,20.8,21.58);
 const summer=at(t,7.01,7.72)*(1-at(t,10.06,10.89));
 const fall=at(t,10.09,10.86)*(1-at(t,15.54,16.27));
 if(summer>.01){
  for(let i=0;i<34;i++){
   const x=269+rand(i*347)*969+11*sin(3*t+i),y=238+rand(i*21)*99+8*sin(t*2+i);
   c.globalAlpha=summer*(.5+.5*cos(4*t+i*1.16));glow(c,x,y,6,'#e6ff67',.77);dot(c,x,y,3,3,'#fffaa1')
  }
 }
 if(snow<1)for(let j=0;j<28;j++){
  const u=(rand(140*j+21)+t*(4+j%4)/28)%1;
  let x=rand(56*j)*166-45+u*258+19*cos(11*u+j);
  let y=rand(j*4+32)*81-60+277*u+6*sin(TAU*3*u+j*.71);
  if(j>=19){x=(j%2?916:489)+194*rand(j*55)+58*u+7*sin(12*u);y=244+77*u+sin(j*6+5*u)*12}
  if(x>96&&x<240&&y>177)continue;
  c.globalAlpha=(1-snow)*min(1,sin(u*PI)*1.94)*.93;
  const w=(j>=19?1.6:2.8)*(1+.65*sin(5*PI*u+j));
  dot(c,x,y,w*2,3,fall>.4?'#ea572a':summer>.45?'#6cb449':'#ff84ae');dot(c,x+w*.6,y-1,w*1.3,2,fall>.4?'#ffbe46':summer>.45?'#deff79':'#ffd8ef');
 }
 if(snow>0){
  for(let j=0;j<89;j++){
   const u=(rand(7*j)+t*(2+j%4)/28)%1,v=(rand(651*j)*1254+u*88+14*sin(j*4+10*u))%1254;
   const y=u*420-5,k=1.8+j%3;
   if(v>64&&v<263&&y>169&&y<328)continue;
   c.globalAlpha=snow*min(1,sin(PI*u)*3)*(.45+.22*(j%3));if(j%15===0)cross(c,v,y,3.4,'#f1f8ff');else dot(c,v,y,k,k,'#f0f6ff')
  }
  c.globalAlpha=snow;
  cross(c,1067,255,5+sin(t*2*PI)*2,'#fff5b3')
 }
 c.restore()
}

// The construction beats follow each level crossing in the simulated ledger.
const clock=[[0,0],[city[1],3.23],[city[2],4.51],[city[3],6.41]];
if(city[3]<14 && city[4]>14)clock.push([14,9]);
clock.push([city[4],15.45],[city[5],20.73],[28,26.15]);
function phase(t){
 for(let j=1;j<clock.length;j++){let [a,k]=clock[j-1],[b,l]=clock[j];if(t<=b)return lerp(k,l,(t-a)/(b-a))}
 return 26.15
}
function clockTower(c,t){
 const k=at(t,city[2],city[2]+.91);
 if(k<=0)return;
 c.save();c.beginPath();c.rect(506,100,87,147);c.clip();
 const x=551,y=r(247+100*(1-k));c.translate(x,y);
 function b(x,y,w,h,k){dot(c,x,y,w,h,k)}
 b(-22,-20,44,20,'#261f43');b(-17,-74,34,74,'#25203e');b(-14,-73,29,73,'#965f5c');
 for(let s of [-14,10]){b(s,-73,4,73,'#ffc476');b(s+1,-73,1,73,'#fff9c5')}
 b(-10,-38,20,38,'#3c3457');
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)b(-8+6*i,-33+j*12,4,8,j===1&&i===0?'#c57952':'#ffdd86');
 b(-19,-45,38,6,'#241d3c');b(-19,-44,38,2,'#ffbf58');b(-20,-77,40,8,'#27214b');
 b(-22,-74,44,2,'#ffd579');
 for(let a=0;a<=17;a++){
  let h=r(a*1.39);b(-a-2,-99+h,4+a*2,4,'#241744');
  b(1-a,-98+h,a,2,'#644997');b(a-1,-99+h,2,3,'#f1924a');b(-a,-99+h,2,3,'#ffdf84');
 }
 b(-1,-108,3,14,'#ffc759');b(-3,-106,7,3,'#fcefb8');
 for(let v of [13,11,9]){c.fillStyle=v===13?'#2c223a':v===11?'#ffae51':'#fffed4';c.beginPath();c.arc(0,-57,v,0,TAU);c.fill()}
 c.strokeStyle='#542d38';c.lineWidth=2;c.beginPath();c.moveTo(-4,-61);c.lineTo(0,-57);c.lineTo(6*sin(t*.6),-57-6*cos(t*.6));c.stroke();
 cross(c,0,-107,5+2*sin(t*4));c.restore();burst(c,x,155,(t-city[2]-.54)/.7,43,'#ffe390')
}
function emblem(c,t){
 const k=at(t,city[4],city[4]+.73);if(!k)return;
 c.save();c.translate(413,238);c.scale(k,k);c.imageSmoothingEnabled=false;
 const y=-54+3*sin(t*3);
 for(let i=0;i<4;i++){let w=16+i*4;dot(c,-w,-16+4*i,w*2,4,'#1c2554');dot(c,-w+2,-16+4*i,w*2-4,2,i%2?'#7efcff':'#a686ff')}
 c.globalAlpha=.75;const g=c.createLinearGradient(0,-15,0,y);g.addColorStop(0,'#75eaffb8');g.addColorStop(1,'#7777ff04');path(c,[-9,-15,9,-15,23,y,-23,y]);c.fillStyle=g;c.fill();c.globalAlpha=1;
 c.translate(0,r(y));glow(c,0,0,35,'#3886ff',.64);
 for(let side of [-1,1])for(let i=0;i<14;i++){
  const w=r((1-Math.abs(i-6.5)/7)*15);
  dot(c,side<0?-w:0,i*3-20,w,3,side<0?'#30cef3':'#6e73ef');dot(c,side*w,i*3-20,2,3,'#a4fffc')
 }
 dot(c,-1,-18,2,36,'#e9ffff');cross(c,0,-19,5+sin(4*t)*4);
 c.restore()
}
function gild(c,t){
 let v=at(t,22.74,23.86);if(!v)return;
 c.save();const d=c.createLinearGradient(0,25,0,390);
 d.addColorStop(0,'#ffb96d00');d.addColorStop(.44,'#ffb12d39');d.addColorStop(.78,'#ff8e310f');d.addColorStop(1,'#ff9d382f');
 c.globalAlpha=v;c.globalCompositeOperation='lighter';c.fillStyle=d;c.fillRect(0,0,1254,414);
 const f=at(t,22.8,24.89);
 for(let j=0;j<57;j++){
   const x=286+j*17,y=160+77*rand(j*411),s=sin(t*3+j*1.67)**6,amp=Math.max(0,1-Math.abs(x-1320*f)/112);
   if(x>1320*f+20)continue;
   const k=amp+.47*s;glow(c,x,y,18,'#ffbf3a',k*.71);
   if(j%2)cross(c,x,y,k*8,'#ffed95');
 }
 for(let j=0;j<26;j++){
   const x=401+36*j,y=371+rand(j*71)*36,k=.53+.48*sin(t*3+j);
   c.globalAlpha=k*.72;dot(c,x,y,7+r(k*18),2,'#ffc95b')
 }
 c.restore()
}
module.exports=function(c,art,sky,t){
 backdrop(c,art,t);air(c,t);skyline(c,sky,phase(t),false);
 clockTower(c,t);emblem(c,t);island(c,sky,t,false);
 const power=city[4]===city[5]?Number(t>=city[5]):at(t,city[4],city[5]);
 c.save();c.translate(808,246);c.scale(.61,.61);c.translate(-808,-240);pavilion(c,t-city[1],power);c.restore();
 if(t>=city[1]){
   c.save();c.globalAlpha=at(t,city[1],city[1]+.46);
   for(let [i,w] of [[0,44],[1,46],[2,49]]){
     dot(c,808-w,244+i*2,w*2,2,i===1?'#a07062':'#221c39')
   }c.restore()
 }
 river(c,t);
 if(t>=city[2])train(c,t);
 if(city[5]>28)lockedTower(c,t);
 if(bothMax && t>=22.7){
   c.save();c.translate(62,1);c.scale(.858,.858);festival(c,t-22.74);c.restore();
   c.save();c.translate(304,0);c.scale(.684,.784);festival(c,t-24.4);c.restore()
 }
 climate(c,t);if(bothMax)gild(c,t)
}
