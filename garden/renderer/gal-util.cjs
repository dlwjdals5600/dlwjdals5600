'use strict';
const {sin,cos,PI,round:r,min,max,floor,abs}=Math,TAU=PI*2;
const sat=v=>min(1,max(0,v)), sm=x=>{x=sat(x);return x*x*(3-2*x)}, lerp=(a,b,s)=>a+(b-a)*s;
const at=(t,a,b)=>sm((t-a)/(b-a)), rand=n=>{let a=sin(227*n+.116)*38133.07;return a-floor(a)};
function dot(c,x,y,w,h,tone){c.fillStyle=tone;c.fillRect(r(x),r(y),r(w),r(h));}
function cross(c,x,y,size,tone='#fffbd1'){
 if(size<.9)return;
 const b=max(1,r(size*.165));
 dot(c,x-b,y-size,2*b,2*size,tone);dot(c,x-size*.8,y-b,size*1.6,2*b,tone);
 if(size>4){dot(c,x-2*b,y-2*b,4*b,4*b,tone);dot(c,x-b,y-b,b*2,b*2,'#ffffec')}
}
function glow(c,x,y,rad,hot,a){
 if(a<.02||rad<1)return;
 c.save();c.globalAlpha*=min(1,a);const f=c.createRadialGradient(x,y,0,x,y,rad);f.addColorStop(0,hot);f.addColorStop(.4,hot+'65');f.addColorStop(1,hot+'00');
 c.fillStyle=f;c.fillRect(r(x-rad),r(y-rad),r(rad*2),r(rad*2));c.restore();
}
function burst(c,x,y,v,rad,color,num=13){
 if(v<0||v>1)return;
 c.save();c.globalAlpha*=min(1,sin(PI*v)*2.45);
 for(let i=0;i<num;i++){
  const theta=TAU*i/num+rand(i*34)*.33;
  const k=rad*(.54+.52*rand(i*21))*(.12+.88*(1-(1-v)**3));
  const tx=x+k*cos(theta),ty=y+k*sin(theta)+rad*.32*v*v;
  const size=(i%3?4:8)*sin(v*PI)**.68;
  if(i%4===1)dot(c,tx,ty,3,3,color);else cross(c,tx,ty,size,i%2===0?'#fffcd3':color)
 }
 c.restore()
}
function path(c,coords){
 c.beginPath();c.moveTo(coords[0],coords[1]);
 for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath()
}
function track(t,k){
 let i=0;while(i+2<k.length&&k[i+1][0]<t)i++;
 const a=k[max(0,i-1)],b=k[i],d=k[i+1],e=k[min(k.length-1,i+2)];
 const dt=d[0]-b[0],u=sat((t-b[0])/dt),u2=u*u,u3=u*u*u;
 return [1,2].map(j=>b[j]*(2*u3-3*u2+1)+d[j]*(3*u2-2*u3)+(d[j]-a[j])*dt/(d[0]-a[0])*(u3-2*u2+u)+(e[j]-b[j])*dt/(e[0]-b[0])*(u3-u2));
}
module.exports={sat,sm,lerp,at,rand,dot,cross,glow,burst,path,track};
