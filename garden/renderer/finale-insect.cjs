'use strict';
const {sin,cos,PI,round:r,min,max,floor,abs}=Math,TAU=PI*2;
const {sat,sm,at,rand,dot,cross,glow,burst,path,track}=require('./gal-util.cjs');
const face=require('./gal-face.cjs');
function bell(c,im,t,post){
 const f=at(t,10.16,10.42)*post;
 if(f<.015)return;
 c.save();c.translate(203,277);
 c.rotate(-.45*sin(max(0,t-10.16)*16)*Math.exp(-max(0,t-10.16)*1.98)+.046*sin(t*4));
 const q=f*(1+.24*sin(f*PI));
 c.scale(q,q);c.imageSmoothingEnabled=false;
 path(c,[-4,0,4,0,4,4,10,9,12,15,9,22,5,25,-5,25,-11,20,-12,13,-9,7,-4,4]);c.clip();
 c.drawImage(im,188,418+277,30,27,-15,0,30,27);c.restore();
 cross(c,210,282,f*5*max(0,cos(3.14*(t-10.5)))**18)
}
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
function heart(c,x,y,size,hot='#ff5571'){
 if(size<.1)return;
 c.save();c.translate(r(x),r(y));c.scale(size/11,size/11);
 const rows=['01100110','12211221','13222221','12222221','01222210','00122100','00011000'];
 rows.forEach((s,j)=>{[...s].forEach((a,i)=>{if(a!='0')dot(c,(i-4)*3,(j-3)*3,3,3,['','#9f3142',hot,'#fff8c4'][+a])})});c.restore()
}
const points=[[1.97,-56,94],[2.42,54,95],[2.95,145,121],[3.45,262,209],[3.85,316,152],[4.31,350,126],[4.7,393,99],[5.12,421,141],[5.62,364,118],[6.05,270,117],[6.57,205,120],[7.04,197,146],[7.45,195,145],[7.90,297,64],[8.53,508,-38]];
function butterfly(c,t){
 if(t<1.97||t>8.53)return;
 const [x,y]=track(t,points),after=track(t+.025,points),before=track(t-.025,points);
 const flow=sin(PI*2*(t*2.34+.14*sin(2*t)));
 const folded=(t>6.91&&t<7.5);
 const flap=folded?.66+.11*flow:.90+.36*flow;
 for(let j=1;j<14;j++){
   const [tx,ty]=track(t-j*.026,points),f=(1-j/14);
   const lx=tx+8*sin(t*9+j*1.16),ly=ty+5+j*1.26+5*cos(t*7-j);
   c.save();c.globalAlpha=f*(.66+.34*sin(t*12+j*1.2));if(j%4===0)cross(c,lx,ly,f*6);
   else dot(c,lx,ly,2+f*2,2+f*2,j%2===1?'#ffdba1':'#ffc0dd');c.restore();
 }
 const s=1.16-.32*at(t,6.3,7);
 c.save();c.translate(r(x),r(y));c.rotate(.38*sat(abs(after[0]-before[0])*.06)*Math.sign(after[0]-before[0])+.09*cos(7*t));
 c.scale(s,s);
 const bar=(x,y,w,h,k)=>dot(c,x,y,w,h,k);
 const ink='#4c153e',glint='#fff9ce',hot='#ff7e95';
 for(const i of [-1,1]){
  c.save();c.scale(flap*i,1);
  let z=0;
  for(let [left,end] of [[14,20],[10,23],[7,24],[4,24],[3,24],[1,22],[0,20],[0,16],[0,12],[0,15],[0,16],[1,17],[2,17],[3,16],[5,14],[7,12]]){
    bar(left,-19+2*z,end-left,3,ink);z++
  }
  bar(14,-16,6,2,'#ffbeb4');bar(9,-14,13,7,'#ff758f');bar(5,-11,14,7,hot);bar(3,-8,12,7,'#ef4481');bar(2,-4,8,4,'#ff9f39');
  bar(14,-13,5,4,glint);bar(8,-10,4,4,'#ffd2bb');bar(16,-6,3,2,'#ffce95');
  bar(4,0,8,2,'#ef4481');bar(3,2,11,5,'#ff7086');bar(6,6,7,3,'#ffe2a1');bar(8,3,3,2,glint);
  c.restore()
 }
 bar(-3,-8,6,7,ink);bar(-2,-3,4,13,ink);bar(-1,-6,2,4,glint);bar(-1,1,2,6,'#ffb147');
 for(let i of [-1,1]){bar(i*3-1,-11,2,4,ink);bar(i*5-1,-14,2,4,ink);bar(i*6-1,-16,3,3,glint)}
 c.restore();
}
module.exports={butterfly,heart};