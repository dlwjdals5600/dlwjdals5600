'use strict';
const {createCanvas}=require('@napi-rs/canvas');
const {city}=require('./max-time.cjs');
const {round:r,hypot,sin,cos,PI,atan2,acos}=Math;
const ink='#171638',navy='#233154',cream='#fff4ad',white='#fffde6',blue='#5870a3';
function kit(c){
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(r(x),r(y),w,h)};
 const line=(x,y,a,d,k,size=1)=>{
   let n=Math.max(1,r(Math.max(Math.abs(x-a),Math.abs(y-d))));
   for(let i=0;i<=n;i++)b(x+(a-x)*i/n,y+(d-y)*i/n,size,size,k)
 };
 const pill=(x,y,w,h,k)=>{b(x+2,y,w-4,h,k);b(x,y+2,w,h-4,k);b(x+1,y+1,w-2,h-2,k)};
 const light=(x,y,r,k)=>{const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,k+'e7');gr.addColorStop(.28,k+'6c');gr.addColorStop(1,k+'00');b(x-r,y-r,2*r,2*r,gr)};
 const circle=(x,y,R,k)=>{for(let j=-R;j<=R;j++){const a=r(Math.sqrt(R*R-j*j));b(x-a,y+j,2*a+1,1,k)}};
 return {b,line,pill,light,circle};
}
function bike(c,t){
 const {b,line,pill,light,circle}=kit(c),phase=t*815/3.9/10, pedal=phase/3.14;
 b(-27,0,55,2,'#20112a95');
 for(const x of [-16,16]){
   for(let j=-10;j<=10;j++){
     const a=r(Math.sqrt(100-j*j)),p=Math.abs(j)>=8?0:r(Math.sqrt(64-j*j));
     b(x-a,-10+j,a-p+1,1,ink);b(x+p,-10+j,a-p+1,1,ink);
     if(j<=-4){b(x-a,-11+j,2,1,'#d7c1af');b(x+a-1,-11+j,2,1,'#d7c1af')}
   }
   for(let i=0;i<4;i++){
     let q=phase+PI*i/2;
     line(x,-10,x+7*cos(q),-10+7*sin(q),'#cbc3d3b2');
     if(i===0)b(x+8*cos(q),-10+8*sin(q),2,2,cream)
   }b(x-1,-11,3,3,ink)
 }
 const hip=[-4,-26+r(sin(pedal*2)*.7)],face=[6,hip[1]-15];
 function leg(a,front){
   const x=5*cos(a),y=-11+5*sin(a),dist=hypot(x-hip[0],y-hip[1]);
   const phi=atan2(y-hip[1],x-hip[0])-acos(Math.min(1,dist/21));
   const kx=hip[0]+10.5*cos(phi),ky=hip[1]+10.5*sin(phi);
   line(0,-11,x,y,ink,2);
   line(hip[0]-2,hip[1]-2,kx-2,ky-2,ink,5);line(kx-2,ky-2,x-1,y-3,ink,4);
   line(hip[0]-1,hip[1]-1,kx-1,ky-1,front?blue:'#46436d',3);
   line(kx-1,ky-1,x,y-3,front?'#998995':'#585978',2);
   b(x-1,y-2,6,3,ink);b(x,y-2,4,2,front?white:'#9f8f87')
 }
 leg(pedal+PI,false);
 for(const [x,y,X,Y] of [[-16,-10,0,-11],[0,-11,-5,-24],[-16,-10,-5,-24],[-4,-21,11,-22],[0,-11,12,-20],[11,-25,16,-10],[11,-25,15,-26]]){
  line(x-1,y-1,X-1,Y-1,ink,3);line(x,y,X,Y,'#ffac27');
 }
 pill(-9,-26,10,4,ink);
 b(-23,-22,14,2,ink);b(-22,-24,10,3,'#8e5332');b(-23,-23,11,1,'#faa84f');
 b(-24,-21,3,2,'#ff513a');
 light(18,-21,7,'#ffda6c');b(17,-22,3,2,white);
 leg(pedal,true);
 let q=face[1];
 line(-5,hip[1]-4,1,q+4,ink,9);line(-4,hip[1]-4,2,q+5,'#f98027',7);
 pill(-10,q+4,9,10,ink);pill(-9,q+5,7,8,'#219594');b(-7,q+5,5,2,'#99f9c7');
 line(4,q+6,9,q+11,ink,4);line(9,q+11,14,-27,ink,3);
 line(5,q+7,10,q+12,'#ffdb60',2);line(10,q+12,15,-27,'#ffca91');
 pill(0,q-6,12,12,ink);pill(3,q-3,8,8,'#ffc293');b(9,q,1,2,ink);
 b(1,q-1,3,4,'#713448');b(10,q+2,2,1,'#ffcc98');pill(0,q-8,12,7,ink);
 pill(1,q-7,10,5,'#ff622e');b(3,q-7,5,1,cream);b(5,q-4,10,2,ink);b(7,q-4,7,1,'#ff7029');
 for(let i=0;i<17;i++){const y=q+4+i*.13+1.9*sin(i*.4+t*14);b(4-i,y,1,4,ink);b(4-i,y+1,1,2,'#ff385e')}
}
function passenger(c,x,y,i,w,h,icy){
 const {b}=kit(c);
 b(x,y,w,h,'#0e2142');b(x+1,y+1,w-2,h-2,icy?'#3394a1':'#f89825');
 b(x+1,y+1,w-2,h-4,icy?'#5cfcd9':'#ffdc69');
 b(x+1,y+1,w-2,2,icy?'#d0ffff':white);
 if(i%5!==2){
  const cx=x+2+((i*7)%Math.max(1,w-6));
  b(cx,y+h-6,3,3,icy?'#144d70':'#69303c');b(cx-1,y+h-3,5,2,icy?'#11314a':'#643650')
 }
 b(x+1,y+2,1,h-4,'#ffffff74')
}
function bus(c){
 const {b,line,pill,light,circle}=kit(c);
 b(-116,0,115,2,'#130d2caa');pill(-84,-46,49,8,ink);b(-82,-45,45,2,white);
 for(let i=0;i<12;i++)b(-79+i*3,-43,2,2,blue);
 pill(-119,-42,115,38,ink);pill(-117,-40,111,34,'#74d234');
 b(-113,-40,103,2,'#e5f89b');pill(-115,-35,109,17,ink);
 for(let x=-113,i=0;x<=-30;x+=12,i++)passenger(c,x,-34,i,12,15,false);
 b(-117,-17,111,8,'#82da27');b(-117,-15,111,1,'#e3ff95');b(-117,-10,112,4,'#1b8770');
 b(-117,-7,113,1,'#0a646a');b(-117,-12,5,4,'#de3046');b(-117,-11,3,2,'#ff925b');
 for(let x of [-68,-36]){
  b(x,-36,14,31,ink);b(x+1,-34,12,26,'#487177');b(x+2,-32,10,14,'#eeaf45');
  b(x+2,-32,10,2,white);b(x+6,-35,2,28,ink);b(x+1,-8,12,1,'#e6dfad');
  b(x+1,-17,12,2,ink);
 }
 b(-21,-36,13,19,navy);for(let i=0;i<4;i++)line(-16+i,-34,-20+i,-25,blue);
 b(-19,-39,10,2,'#fe9c1d');b(-17,-39,6,1,cream);b(-8,-37,7,2,ink);b(-2,-35,3,6,ink);
 b(-20,-23,3,4,ink);b(-21,-19,6,3,ink);
 b(-13,-13,10,5,ink);b(-10,-13,5,4,'#ff9f20');light(-6,-12,10,'#ffb734');b(-9,-13,5,3,white);
 for(let x of [-96,-18]){
  circle(x,-6,7,ink);circle(x,-6,4,blue);circle(x,-6,2,'#d6ceab');b(x-2,-9,4,1,white)
 }
 b(-84,-16,10,6,'#fff8c1');b(-81,-15,4,5,'#278b55');b(-83,-14,8,2,'#278b55');b(-54,-15,9,2,white);b(-53,-12,6,1,'#395a40');
}
function train(c,mag){
 const {b,line,pill,light,circle}=kit(c);
 const hi=mag?'#82ffdc':white,base=mag?'#25c2a3':'#e4e5ff',shade=mag?'#256e82':'#7d91c5',stripe=mag?'#302857':'#225fd3';
 b(-566,0,566,2,'#1315339a');
 const coach=(front,last,idx)=>{
   if(!front){
     b(-145,-27,6,20,ink);b(-143,-26,1,16,blue)
   }
   if(!mag){
     for(let x of [-122,-54]){
       b(x,-6,20,4,ink);b(x+4,-5,13,1,'#9099a8');
       for(let v of [x+3,x+15]){circle(v,-3,3,ink);b(v-1,-4,3,2,'#797987')}
     }
   }else{
     b(-134,-7,103,3,navy);b(-133,-5,101,1,'#65faf5');
     b(-132,-3,100,1,'#c4fffb66');
     for(let v=0;v<6;v++)b(-129+17*v,-6,12,2,'#a5fff0');
   }
   if(!front){
     pill(-112,-37,36,6,ink);b(-109,-36,30,2,base);b(-106,-34,24,1,blue);
     if(!mag){
       line(-104,-37,-92,-44,ink,2);line(-92,-44,-103,-48,ink,2);b(-110,-49,18,2,ink);b(-108,-49,14,1,cream)
     }
   }
   const end=front?-58:-2;
   pill(-142,-34,142+end,30,ink);pill(-140,-32,138+end,26,base);
   b(-138,-32,end+134,2,hi);b(-140,-25,138+end,12,ink);
   b(-140,-12,138+end,4,stripe);b(-140,-8,138+end,2,shade);
   b(-138,-27,134+end,1,mag?'#ffff8b':'#76c6f4');
   for(let x=-136,i=0;x<end-12;x+=12,i++){
     if(i===1||(i===9&&!front)){
       b(x,-29,11,23,navy);b(x+1,-28,9,21,shade);b(x+2,-27,7,20,base);
       b(x+1,-11,9,2,stripe);passenger(c,x+2,-25,2,7,10,mag);
       b(x+4,-28,3,1,'#ff8241')
     }else passenger(c,x,-25,i+idx*3,10,11,mag)
   }
   if(!front)return;
   for(let y=-34;y<=-5;y++){
     const f=(y+34)/29;
     const x=r(y<=-11?(-62+57*Math.pow((f/.80),.84)+3*Math.cos((y+34)*.37)+5*Math.pow(f,4)):-8*(y+11)/6);
     b(-64,y,x+64,1,ink)
     if(y>-33&&y< -6)b(-64,y,x+62,1,y< -15?base:y< -12?hi:y< -8?stripe:shade)
     if(y>=-32&&y< -24)b(-64,y,x+62,1,hi)
     if(y>=-30&&y<=-20){
       const s=-61+(y+30)*.88;
       b(s,y,r(x-s-5),1,navy);b(x-9,y,4,1,blue)
     }
     if(y>=-23&&y< -13)b(-64,y,8+2*(y+23),1,stripe);
   }
   line(-45,-28,-32,-22,mag?'#aaffff':'#78cef5',2);
   line(-55,-22,-46,-22,shade);line(-60,-14,-42,-17,mag?'#65ffdb':'#678dfd',2);b(-52,-11,12,1,hi);
   b(-19,-16,11,4,ink);b(-18,-15,9,2,last?'#ff7056':white);
   light(-12,-15,8,last?'#ff3d25':mag?'#71ffdc':'#ffde66');
   if(!last){b(-16,-15,8,2,white);line(-10,-14,5,-13,'#ffe9a87d')}
 };
 for(let j=0;j<4;j++){
   c.save();c.translate(-142*j,0);if(j===3){c.translate(-142,0);c.scale(-1,1)}
   coach(!j||j===3,j===3,j);c.restore()
 }
 b(-429,-28,6,21,ink);b(-426,-27,1,16,blue);
}
function sprite(width,draw){
 const im=createCanvas(width+48,64),c=im.getContext('2d');
 c.translate(width+24,60);draw(c);return im
}
const local=sprite(120,bus),rapid=sprite(568,c=>train(c,false)),magnet=sprite(568,c=>train(c,true));
module.exports=function traffic(c,t){
 if(t<0||t>21.52)return;
 c.save();c.beginPath();c.rect(387,267,867,83);c.clip();c.imageSmoothingEnabled=false;
 const slide=(im,start,end,dir,y)=>{
   const w=im.width-48;
   let u=(t-start)/(end-start);
   if(u<0||u>1)return;
   const x=dir>0?359+(925+w)*u:1280-(925+w)*u;
   c.save();c.translate(r(x),346+y);c.scale(dir,1);c.drawImage(im,-w-24,-60);c.restore();
 };
 if(t<=3.9){c.translate(r(475+815*t/3.9),346);bike(c,t)}
 else if(t<7.6 && t>=city[1])slide(local,4.2,7.55,-1,0);
 else if(t<16 && t>=city[3])slide(rapid,12.5,15.8,1,0);
 else if(t>=city[4])slide(magnet,18.85,21.52,-1,Math.round(.69*Math.cos(t*6)));
 c.restore()
};

