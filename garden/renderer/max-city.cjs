'use strict';
const {sin,cos,PI,round:r,min,max,floor,abs}=Math,TAU=2*PI;
const {sat,sm,at,rand,dot,cross,glow,burst,path}=require('./gal-util.cjs');
const {sprites}=require('./shuttle.cjs');
const edges=require('./gal-horizon.cjs');
const skyrail=require('./gal-skyrail.cjs');
const {city}=require('./max-time.cjs');
// x, highest cornice, boundary near roof, ground-breaking, erection interval.
const old=[
 [246,184,235,3.25,.84],[289,160,231,3.54,1.22],[328,113,231,3.94,1.32],
 [366,145,225,3.84,1.29],[405,145,237,4.36,1.23],[458,56,225,4.51,2.12],
 [481,139,226,4.79,1.19],[548,155,233,4.95,1.29],[595,165,239,5.11,1.05],
 [634,135,226,5.42,1.38],[674,144,220,5.29,1.35],[699,172,242,5.6,1.14],
 [731,168,230,5.65,1.5],[787,180,230,5.93,1.15],[826,128,225,6.13,1.4],
 [869,144,220,6.24,1.32],[911,162,222,6.30,1.44],[927,31,224,6.41,2.29],
 [972,144,233,6.66,1.57],[1017,130,231,6.87,1.55],[1066,171,235,6.99,1.07],
 [1093,170,232,7.24,1.19],[1150,164,237,7.4,1],[1191,164,238,7.57,1.34],[1217,173,239,7.64,1.22],[1254]
];
const far=[
 [246,184,236,17.41,1.23],[288,155,231,17.5,1.1],[326,119,226,17.27,1.42],
 [367,68,229,17.26,1.56],[404,138,229,17.02,1.1],[455,56,224,16.54,1.46],
 [484,133,225,16.37,1.33],[515,88,228,16.27,1.59],[559,81,222,16.03,1.83],
 [583,42,221,15.96,1.99],[615,45,221,15.89,1.95],[651,0,222,15.47,2.22],
 [690,0,224,15.67,2.49],[734,42,232,15.86,2.21],[765,79,224,16.34,1.85],
 [815,85,230,16.62,1.62],[845,68,229,16.91,1.96],[871,84,224,17.12,1.99],
 [915,15,220,17.39,2.07],[974,69,234,17.64,2.04],[1025,48,236,17.83,2.15],
 [1065,94,231,17.98,2.01],[1096,113,235,18.28,1.66],[1147,111,232,18.61,1.5],
 [1184,103,232,18.54,1.73],[1226,108,233,18.72,1.59],[1254]
];
const painter=(c,img,t,plots,level,loop)=>{
 const count=plots.length-1;
 c.save();c.beginPath();
 const work=[],edge=edges[level];
 c.moveTo(246,239);c.lineTo(246,edge[246]);
 for(let x=247;x<1254;x++)if(edge[x]!==edge[x-1]){
   c.lineTo(x,edge[x-1]);c.lineTo(x,edge[x])
 }
 c.lineTo(1254,edge[1253]);c.lineTo(1254,239);c.closePath();c.clip();c.beginPath();
 for(let i=0;i<count;i++){
  const [x,roof,base,t0,dt]=plots[i],w=plots[i+1][0]-x;
  const vv=sat((t-t0)/dt);
  if(vv<=0)continue;
  let u=.54*vv+.46*sm(vv);
  const closing=loop&&t>26.67;
  if(closing)u*=1-at(t,26.69+(1254-x)/1170*.87,27.14+(1254-x)/1170*.87);
  if(u<=0)continue;
  const y=r(base-(base-max(0,roof-17))*u),h=265-y;
  if(x===246){c.rect(262,y,w-16,h)}
  else c.rect(x,y,w,h);
  if(u<1){
    let start=-1;
    for(let col=max(x,262);col<=x+w;col++){
      if(col<x+w&&edge[col]<=y){
        if(start<0)start=col;
      }else if(start>=0){
        if(col-start>=2)work.push({x:start,w:col-start,y,u,vv,i,roof,base,closing});
        start=-1
      }
    }
  }
 }
 c.clip();c.imageSmoothingEnabled=false;
 const sY=level*418;
 c.drawImage(img,246,sY,1008,265,246,0,1008,265);
 if(level===2&&skyrail)skyrail(c,t>=20.73?19.7+(t-20.73)*1.26:10);
 c.restore();
 for(let {x,w,y,u,vv,i,roof,base,closing} of work){
   const f=min(1,u*7,(1-u)*9);
   c.save();c.globalAlpha=f;
   const k=level===1?'#ffdb85':'#90fff2';
   const thin=closing||u>.85;
   if(!thin&&w>=5){dot(c,x+1,y+1,w-2,3,'#504473');dot(c,x+2,y+2,w-4,1,'#fff8cb')}
   dot(c,x+1,y,w-2,1,k);
   for(let n=0;n<min(10,w/4);n++){
     const p=rand(i*19+n*217),v2=(t*(1.83+rand(n*21))+p*9)%1;
     const xx=x+2+floor((w-4)*p),yy=y-r(4+v2*(7+n%4*6));
     const m=sin(PI*v2);
     if(n%4===0)cross(c,xx,yy,6*m,n%3===0?k:'#fff9da');
     else dot(c,xx,yy,2+r(m),2+r(m),n%2?k:'#fffad7');
   }
   c.restore()
 }
};
function skyline(c,img,t,loop){
 if(t>3.22)painter(c,img,t,old,1,loop);
 if(t>15.4)painter(c,img,t,far,2,loop);
 const post=loop?1-at(t,26.64,27.06):1;
 c.save();c.globalAlpha=post;
 for(let [x,y,a] of [[347,124,5.17],[469,65,6.47],[947,37,8.62],[1038,146,8.51],[655,146,6.79],[844,138,7.49],[1178,175,8.87],[382,84,18.76],[601,55,17.90],[725,23,17.95],[855,73,18.81],[1031,53,19.93]]){
  if(t<a)continue;
  const pulse=.5+.5*cos(TAU*((t-a)*.69));
  const f=at(t,a,a+.2)*max(0,(1-at(t,a+.16,a+.74)),pulse**6*.59);
  if(levelGone(t,x,a))continue;
  const co=a>15?'#bafbf4':'#fffaba';
  cross(c,x,y,f*10,co);if(f>.32)glow(c,x,y,16,co,f*.65)
 }
 // Tiny window rhythms and a beacon on the observation tower.
 if(t>6.6){
   const p=.5+.5*sin(t*5.9);glow(c,469,64,6,'#ff6b61',p*.83);
   dot(c,468,63,2,2,p>.5?'#ffedc8':'#e4737b')
 }
 if(t>18){
   // Staggered streams over the suspended gardens.
   for(const [x,y,w,d] of [[626,134,17,68],[701,167,19,54],[757,132,7,37]]){
    for(let j=0;j<22;j++){
     const u=(rand(j*13+x)+t*(.82+rand(353*j)*.99))%1;
     c.globalAlpha=post*at(t,18,18.54)*.79*sin(PI*u);
     dot(c,x+rand(1+j)*w,y+u*d,1+j%2,3+j%10,j%2===0?'#defdff':'#7fd5ff');
    }
   }
   for(let [x,y,w] of [[602,63,31],[820,102,47],[1116,130,36],[1004,90,14]]){
    if(x>980&&t<20.07)continue;
    let theta=t*2.75+x;
    let X=x+cos(theta)*w,Y=y+sin(theta)*w*.166;
    c.globalAlpha=post;cross(c,X,Y,4+2*sin(theta*3));glow(c,X,Y,7,'#ffd06e',.62)
   }
 }
 c.restore()
}
function levelGone(t,x,a){return a<15&&t>17.4&&[347,1038,655,1178,844].includes(x)}
function island(c,im,t,loop){
 const amount=at(t,city[5],city[5]+1.24)*(loop?1-at(t,26.54,26.94):1);
 if(amount<.001)return;
 const dy=r(45*(1-amount)+4*sin((t-19.9)*2.11));
 c.save();c.globalAlpha=amount;c.translate(0,dy);
 const p=[1090,66,1090,59,1107,54,1107,51,1124,48,1105,45,1103,37,1116,25,1130,23,1137,17,1159,14,1172,24,1182,25,1186,31,1185,45,1175,49,1196,53,1205,57,1204,65,1188,68,1182,84,1171,94,1167,108,1150,110,1143,90,1131,91,1116,82,1112,71];
 c.save();path(c,p);c.clip();
 c.drawImage(im,1088,836+10,123,105,1088,10,123,105);c.restore();
 for(let i=0;i<15;i++){
  const u=(rand(i*17)+t*1.52)%1;
  c.globalAlpha=amount*sin(PI*u)*.79;
  dot(c,1157+9*cos(i*4.7),77+u*32,1,2+i%6,i%2?'#8eeaff':'#d2faff')
 }
 c.globalAlpha=amount;cross(c,1148+52*cos(t*2.4),60+7*sin(t*2.4),5);
 c.restore()
}
function localTrain(c,t){
 if(t<7.42||t>13.08)return;
 const front=1270-(t-7.42)*231;
 c.save();c.beginPath();c.rect(230,256,1024,77);c.clip();
 c.translate(r(front),320);c.scale(-.52,.52);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(let j=3;j>=0;j--)c.drawImage(sprites[j],-129-j*115,-83);
 c.restore();
}
module.exports={skyline,island,localTrain};
