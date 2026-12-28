'use strict';
const {sin,cos,PI,round:r,min,max,abs}=Math,TAU=2*PI;
const {sat,sm,at,lerp,rand,dot,cross,glow,burst,path,track}=require('./gal-util.cjs');
const {butterfly,heart}=require('./finale-insect.cjs'),clips=require('./finale-clips.cjs'),ship=require('./j-ufo.cjs'),roof=require('./j-roof.cjs');
const Y=x=>r(414-(640-roof.y(x/.88))*.88),home=155;
const body=require('./max-bloom.cjs'),{cat,events,state}=require('./max-time.cjs');
function drawCat(c,atlas,t,pose,x,h=0,face=1,theta=0){
 const p=clips[pose],s=.81*p[4],w=(p[2]-p[0]+15),hh=p[3]-p[1]+15;
 const foot=Y(x)+3,base=foot-h;
 c.save();c.fillStyle='#150e2f99';c.beginPath();c.ellipse(r(x),foot-1,77-abs(h)*.39,8,0,0,2*PI);c.fill();
 c.translate(r(x),r(base-s*hh*.5+s*7));c.scale(face,1);c.rotate(theta);
 if(pose===12){
   c.beginPath();c.moveTo(-116,-108);c.lineTo(-116,-17);c.lineTo(-63,-17);
   c.lineTo(-54,13);c.lineTo(-60,26);c.lineTo(-60,40);c.lineTo(-50,48);
   c.lineTo(-43,51);c.lineTo(-39,66);c.lineTo(-29,80);
   c.lineTo(115,100);c.lineTo(115,-108);c.closePath();c.clip();
 }
 c.imageSmoothingQuality='high';c.imageSmoothingEnabled=true;
 body(c,atlas,t,pose,s,w,hh);
 c.restore();
}
function garden(c,t,loop){
 const exit=loop?1-at(t,27.43,27.95):1;
 const k=at(t,1.38,1.85)*exit;if(k<.02)return;
 const x=373,y=Y(x);
 c.save();c.translate(x,y);c.scale(k,k);
 dot(c,-17,-3,34,5,'#151435');dot(c,-12,-22,24,21,'#421d32');dot(c,-10,-20,20,17,'#ee7441');
 dot(c,-9,-19,6,15,'#ffa864');dot(c,-15,-24,30,8,'#562336');dot(c,-13,-22,26,5,'#ffbf75');dot(c,-2,-11,4,4,'#ffee9a');
 const tall=at(t,1.65,2.34);
 if(tall>.05){
  c.save();c.translate(0,-23);c.scale(tall,tall);dot(c,-2,-17,4,18,'#255537');dot(c,-1,-16,2,15,'#92e84b');
  for(let j of [-1,1]){
   c.save();c.translate(0,-9+j*2);c.scale(j,1);
   for(let i=0;i<6;i++){
    const xx=i*2,yy=-i*2+.5*sin(t*3+i);
    dot(c,xx,yy-2,7,6,'#113835');dot(c,xx+1,yy-1,5,4,i<3?'#49c853':'#a0ee5c')
   }
   c.restore()
  }
  c.restore()
 }
 c.restore();
 burst(c,x,y-32,(t-1.63)/.8,43,'#b6fa77',12)
}
function guest(c,time){
 const t=time-5.83;
 if(t<12.14||t>22.22)return;
 const ease=at(t,12.14,13.63)*(1-at(t,15.25,16.6));
 if(ease>0){
  for(let j=5;j>=0;j--){
   const u=at(t-j*.105,12.14,13.3)*(1-at(t+j*.115,15.31,16.67)),X=364-87*u+16*j,Y=348-.13*(X-278)+7*(1-u)-15*(j===0?1:j===1?.63:.1)+sin(t*6-j)*2.4;
   const s=sm((378-X)/32)*min(1,ease*4);
   if(s<.03)continue;
   c.save();c.translate(r(X),r(Y+10*(1-s)));c.scale(s*1.23,s*1.23);
   function block(w,h,col){dot(c,-w+3,-h,w*2-6,h*2,col);dot(c,-w,-h+3,w*2,h*2-6,col)}
   if(j){let k=11-j*.5;block(k,k,'#29143c');block(k-2,k-2,'#864ddb');dot(c,2-k,2-k,2*k-4,k,'#c18aff');dot(c,4-k,3-k,6,2,'#edc4fa')}
   else{
    block(17,16,'#281337');block(15,14,'#9155df');dot(c,-12,-13,24,2,'#dabaff');dot(c,-13,6,24,7,'#ffdba1');
    for(let h of [-8,6]){
      if(t>14.62&&t<15.45){dot(c,h-3,-5,7,3,'#301345');dot(c,h-1,-7,4,3,'#301345')}
      else{dot(c,h-4,-9,9,10,'#fffde4');dot(c,h-4,-7,5,7,'#331347');dot(c,h-3,-7,2,2,'#fffde4')}
    }
    if(cos(t*13)>.1){dot(c,-24,5,10,2,'#ff5080');dot(c,-27,3,3,2,'#ff6d84');dot(c,-27,7,3,2,'#ff6d84')}
   }
   c.restore()
  }
 }
 if(time>=18.59&&time<=22.83){
  let s=at(time,18.59,19.1)*(1-at(time,22.68,22.83));
  const route=[[18.59,295,309],[19.17,276,270],[20.26,274,253],[20.94,309,162],[21.52,516,53],[21.95,649,136],[22.33,387,57],[22.74,181,119],[22.83,181,139]];
  for(let j=25;j>=0;j--){
    const [x,y]=track(time-j*.016,route);
    const a=1-j/25;
    if(j>0){
      if(time<20.14)continue;
      cross(c,x+9*sin(j*4),y+4*cos(j*5),(j%4?4:8)*s*a,time-j*.016>21.94?'#fff184':'#afff91');continue
    }
    const gold=time>=21.94;
    const col=gold?'#ffe663':'#79ff6c';
    glow(c,x,y,37,col,.87*s);c.save();c.translate(r(x),r(y));c.rotate(.08*cos(6*time)+2*PI*at(time,20.21,22.71));c.scale(s,s);
    for(let [d,tint] of [[16,gold?'#a04d20':'#073a24'],[13,gold?'#ff8c1c':'#289447'],[10,col]]){dot(c,-d,-d+3,d*2,d*2-6,tint);dot(c,-d+3,-d,d*2-6,d*2,tint)}
    dot(c,-9,-9,14,4,'#fffec4');dot(c,-9,-5,4,5,'#fffec4');c.restore()
  }
 }
 burst(c,650,136,(time-21.91)/.75,59,'#ffe38a',17);
 if(time>19.45&&time<20.6){let s=(time-19.45)/1.15;heart(c,242,245-s*82,12*sin(s*PI)**.5)}
}
const route=[[11.51,-129,100],[12.19,175,111],[12.77,374,98],[13.7,288,95],[14.08,221,91],[15.56,210,85],[16.08,224,89],[16.21,224,89],[16.49,293,63],[16.84,311,98],[17.4,378,115],[17.85,236,90],[18.65,-155,35]];
function ufo(c,t){
 if(t<11.5||t>18.72)return;
 let [x,y]=track(t,route);y+=3*sin(t*5.7);
 const p=at(t,13.59,14.14)*(1-at(t,16.14,16.33));
 if(p>.001){
  const end=lerp(y,Y(165)-4,p),bx=lerp(x,170,p),bw=124*p;
  c.save();let g=c.createLinearGradient(x,y,bx,end);
  g.addColorStop(0,'#7dfbffc8');g.addColorStop(.6,'#86fcfa5b');g.addColorStop(1,'#45e3ff31');
  path(c,[x-17,y-17,x+17,y-17,bx+bw,end,bx-bw,end]);
  c.globalAlpha=.92*p;c.fillStyle=g;c.fill();c.lineWidth=2;c.strokeStyle='#bafffaad';c.stroke();c.clip();
  for(let j=0;j<4;j++){
   const v=(j*.25+t*.74)%1;
   c.strokeStyle='#c4fcecbd';c.beginPath();c.ellipse(lerp(x,bx,v),lerp(y,end,v),lerp(14,bw,v),3+7*v,0,0,TAU);c.stroke()
  }
  for(let j=0;j<37;j++){
   const v=(rand(j+11)+t*(.5+.04*(j%7)))%1;
   const xx=lerp(x,bx,1-v)+sin(j*43)*lerp(bw*.9,11,v),yy=lerp(end,y,v);
   dot(c,xx,yy,2,j%3?3:7,'#d5ffdb')
  }
  c.restore();c.save();c.beginPath();c.ellipse(bx,end,bw,11,0,0,TAU);c.strokeStyle='#c8fff2';c.lineWidth=2;c.stroke();c.restore()
 }
 const probe=at(t,14.93,15.75)*(1-at(t,16.18,16.47)),tx=x+43,ty=y+73*probe;
 if(probe>.01){
   dot(c,tx-3,y-8,7,ty-y+8,'#311c47');dot(c,tx-1,y-5,3,ty-y+3,'#acdef6');
   for(let [s,col] of [[12,'#391a39'],[9,'#fe4144']]){
    dot(c,tx-s,ty-s+3,s*2,s*2-6,col);dot(c,tx-s+3,ty-s,s*2-6,s*2,col)
   }
   dot(c,tx-5,ty-6,6,4,'#fff4c7');glow(c,tx,ty,20,'#ff4949',.63)
 }
 c.save();c.translate(r(x),r(y));c.rotate(.09*sin(5*t)+.35*sin((t-16.19)*17)*at(t,16.16,16.39));c.scale(.89,.89);ship(c,t,at(t,16.12,16.21));c.restore();
}
function dash(c,x,y,t){
 if(t<0||t>.46)return;
 c.save();c.globalAlpha=1-t/.46;
 for(let j=0;j<4;j++)for(let side of [-1,1])dot(c,x+side*(62+j*7+t*60),y-9-11*sin(PI*t/.46)-5*cos(j*2),7,5,'#ffe5ab');c.restore()
}
function actors(c,atlas,t,loop){
 c.save();c.translate(0,414-.88*640);c.scale(.88,.88);roof(c);c.restore();
 garden(c,t,loop);

 let pose=1,x=home,h=0,face=1,angle=0;
 if(t<1.29||t>=27.86&&loop)pose=12;
 else if(t<1.6)pose=13;
 else if(t<1.93)pose=14;
 else if(t<2.27)pose=8;
 else if(t<2.63)pose=0;
 else if(t<3.36)pose=3;
 else if(t<3.73)pose=4;
 else if(t<4.51){
  const u=(t-3.73)/.78;x=home+127*u;h=4*90*u*(1-u);
  pose=u<.17?5:u<.78?6:7;angle=(u-.4)*.44
 }else if(t<5.4){x=282;pose=t<4.82?7:3}
 else if(t<5.76){x=282;face=-1;pose=4}
 else if(t<6.48){
  const u=(t-5.76)/.72;x=282-127*u;h=4*82*u*(1-u);
  pose=u<.19?5:u<.78?6:7;face=-1;angle=(u-.4)*.44
 }else if(t<6.77){face=-1;pose=7}
 else if(t<7.16)pose=3;
 else if(t<7.82)pose=2;
 else if(t<8.37)pose=3;
 else if(t<8.84)pose=15;
 else if(t<9.97)pose=t>9.48&&t<9.61?2:1;
 else if(t<10.51)pose=8;
 else if(t<11.56)pose=3;
 else if(t<12.12)pose=2;
 else if(t<12.49)pose=0;
 else if(t<13.64)pose=1;
 else if(t<14.07)pose=13;
 else if(t<15.98)pose=12;
 else if(t<16.24)pose=13;
 else if(t<16.65)pose=14;
 else if(t<17.14)pose=8;
 else if(t<17.59)pose=3;
 else if(t<18.09)pose=2;
 else if(t<18.49)pose=1;
 else if(t<18.95)pose=8;
 else if(t<19.44)pose=13;
 else if(t<19.89)pose=15;
 else if(t<20.47)pose=0;
 else if(t<20.92)pose=8;
 else if(t<22.38)pose=3;
 else if(t<22.73)pose=2;
 else if(t<22.96)pose=4;
 else if(t<23.68){
   const u=(t-22.96)/.72;h=4*65*u*(1-u);pose=u<.15?9:u<.7?10:11;angle=.11*sin(2*PI*u)
 }
 else if(t<23.93)pose=7;
 else if(t<24.5)pose=2;
 else if(t<24.98)pose=1;
 else if(t<26.62)pose=3;
 else if(t<27.01)pose=0;
 else if(t<27.37)pose=15;
 else pose=0;
 if(!state(t).b.events.length){pose=12;x=home;face=1;angle=0}
 if(pose===12)h=1.8*sin(t*TAU*15/28);
 drawCat(c,atlas,t,pose,x,h,face,angle);
 if(pose===12)for(let j=0;j<3;j++){
   const v=(t*.75+j/3)%1;
   const z=2+r(v*2);
   c.save();c.globalAlpha=sin(PI*v);c.translate(244+12*sin(v*PI),227-91*v);
   for(let [dx,dy,col] of [[2,3,'#37284e'],[0,0,'#fcffdf']]){
     dot(c,dx,dy,5*z,z,col);dot(c,dx,dy+4*z,5*z,z,col);
     for(let i=1;i<4;i++)dot(c,dx+(4-i)*z,dy+i*z,z,z,col)
   } c.restore()
 }
 dash(c,282,355,t-4.51);dash(c,155,357,t-6.48);dash(c,155,357,t-23.68);
 encounter(c,events[0],t,false);
 encounter(c,events[1],t,true);
 for(let k=1;k<6;k++){
   const dt=t-cat[k],px=181;
   if(dt<0||dt>1.41)continue;
   const py=k===5?132:k===2?123:149;
   const col=k===5?'#ffca48':k===2?'#ff83ab':'#9ffdc6';
   const sparkle=sin(PI*sat(dt/.57))**3;
   glow(c,px,py,69,col,sparkle*.75);cross(c,px,py,26*sparkle);
   burst(c,px,py,dt/1.08,k===5?113:68,col,k===5?27:14)
 }
 if(t>=26.50){let p=sat((t-26.5)/1.5);heart(c,236+15*p,202-58*p,14*sin(p*PI)**.54)}
}
function encounter(c,event,t,second){
 if(event==='snake')return guest(c,second?t:t+14);
 if(event==='ufo'){
   const start=second?17:3;
   if(t>=start && t<start+7)ufo(c,11.5+(t-start)*7.22/7);
   return;
 }
 if(second)t-=14;
 butterfly(c,t);
 if(t>7.08&&t<8.51){
   const u=(t-7.08)/1.43;heart(c,248+45*u,173-105*u,15*sin(u*PI)**.46)
 }
}
module.exports=actors;
