'use strict';
// A pair of hand-coloured 2 px pyrotechnic shells. All times are local seconds.
const TAU=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const noise=n=>{const v=1567.218*Math.sin(n*72.31+.321);return v-Math.floor(v)};
const px=x=>Math.round(x*.5)*2;
const shells=[
 {x:365,y:103,at:.49,phase:.07,drift:4,flame:'#ffbe78',edge:'#b34078',inner:'#ffd69a',pale:'#fffac1',rim:'#ff8aa8',glint:'#ffffde'},
 {x:1240,y:90,at:1.49,phase:.169,drift:-3,flame:'#a1ffe9',edge:'#4763ae',inner:'#ffe196',pale:'#dbffef',rim:'#52eadc',glint:'#fffed4'}
];
for(const s of shells){
 s.paths=[];
 for(const [count,rad,offset,ttl] of [[28,74,0,1.75],[20,55,.35,1.41],[12,34,.08,1.13],[6,17,.4,.74]]) {
  for(let i=0;i<count;i++){
   let id=31*s.at+i*13+count*43;
   const theta=(i+offset)*TAU/count+s.phase+.045*(noise(id)-.5);
   const extent=rad*(.945+.068*noise(id+1));
   const dx=Math.cos(theta)*extent,dy=Math.sin(theta)*extent*(Math.sin(theta)>0?.90:1);
   s.paths.push({dx,dy,life:ttl*(.84+.16*noise(id+2)),id,
    color:count===28&&i%4!==1?s.rim:count===20&&i%3!==0?s.flame:s.inner,
    large:count===28&&i%3===1, blink:noise(id+3)*TAU});
  }
 }
}
function festival(c,t){
 if(!(t>0&&t<3.4))return;
 c.save();
 const base=c.globalAlpha;
 function dot(x,y,w,h,col,alpha=1){
  if(alpha<.07)return;
  c.globalAlpha=base*Math.min(1,alpha);c.fillStyle=col;
  c.fillRect(px(x)-Math.floor(w/2),px(y)-Math.floor(h/2),w,h);
 }
 function glitter(x,y,r,color,a){
  dot(x,y,r,2,color,a);dot(x,y,2,r,color,a);dot(x,y,3,3,'#fffef1',a);
 }
 for(const s of shells){
  const age=t-s.at;
  if(age<-.49||age>=1.83)continue;
  const {x,y}=s;
  // Rocket slows before breaking. Copper cinders fall behind it.
  if(age<.20){
   for(let i=8;i>=0;i--){
    const u=(age+.49-i*.028)/.49;
    if(u<0||u>1)continue;
    const dx=x-9*(1-u)+1.8*Math.sin(TAU*u), dy=y+79*(1-u)*(1-.46*u);
    const a=ease(u*8)*(1-i*.103);
    if(i===0){
     dot(dx,dy,6,8,s.edge,.6*a);dot(dx,dy,4,6,s.inner,a);glitter(dx,dy,8,s.glint,a);
    }else{
     dot(dx+2*noise(i)-1,dy+1,2,4,i>3?s.rim:s.glint,a);
    }
   }
  }
  if(age<0)continue;
  // Shell velocity experiences drag. Gravity pulls the lower petals into a curtain.
  const flash=1-ease(age/.32);
  if(flash>0){
   dot(x,y,18,12,s.edge,.33*flash);dot(x,y,12,18,s.edge,.33*flash);
   dot(x,y,10,10,s.inner,flash);glitter(x,y,18,s.glint,flash);
  }
  for(const k of s.paths){
   const u=age/k.life;
   if(u>=1)continue;
   const bright=(1-ease((u-.61)/.39))*(u<.6?1:.84+.16*Math.sin(17*age+k.blink));
   const end=1-Math.exp(-2.72*age);
   const hx=x+k.dx*end+s.drift*age,hy=y+k.dy*end+6.15*age*age;
   // Discrete, receding points on a ballistic path, with sparse glimmering tips.
   for(let i=5;i>=1;i--){
    const dt=age-i*(.039+.064*u);
    if(dt<=.023)continue;
    const f=1-Math.exp(-2.72*dt);
    const tx=x+k.dx*f+s.drift*dt,ty=y+k.dy*f+6.15*dt*dt+2*(age-dt);
    if(Math.abs(hx-tx)+Math.abs(hy-ty)<2.5)continue;
    const opacity=bright*(1-i*.115)*(1-.32*u);
    dot(tx,ty,2,2,s.x<800?(i<4?s.pale:s.edge):(i<3?k.color:s.rim),opacity);
   }
   if(age<.035)continue;
   dot(hx,hy,6,4,s.edge,.42*bright);dot(hx,hy,4,6,s.edge,.38*bright);
   dot(hx,hy,4,4,k.color,bright);
   dot(hx,hy,2,2,u<.8?s.glint:s.pale,bright);
   if(k.large&&u>.23){
    const spark=Math.max(0,Math.cos(k.blink+9*age))**4;
    glitter(hx,hy,9,s.pale,bright*spark);
   }
  }
 }
 c.restore();
}
module.exports=festival;

