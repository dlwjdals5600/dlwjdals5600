'use strict';
const {createCanvas} = require('@napi-rs/canvas');
const {round:r,max,min,sqrt,floor,cos}=Math;
const Y0=529;
const dark='#1b162e', ink='#211a35',deep='#281e42',cool='#3a3157';
function curve(x){
  return r(580-5.4*((x-229)/168)**2-6*max(0,(64-x)/64)**2-9*max(0,(x-392)/59)**2);
}
function perch(x){
  if(!skin)skin=build();
  return ridgeY[max(0,min(475,r(x)))];
}
let skin;const ridgeY=[];
function build(){
 const s=createCanvas(508,640-Y0),c=s.getContext('2d');
 c.translate(0,-Y0);
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(r(x),r(y),r(w),r(h));};
 const disk=(x,y,w,h,k)=>{
  for(let t=-h;t<=h;t++){
    const d=r(w*sqrt(1-t*t/h/h));b(x-d,y+t,d*2+1,1,k);
  }
 };
 // Every channel in the barrel cover follows the same fan-out from the ridge.
 const lane=24;
 function dx(i){return -11+2.7*i;}
 function px(i,v){return r(1+lane*i+dx(i)*(v+.06*v*(1-v)));}
 function endy(i){return curve(1+lane*i)+45+max(0,i-15)*.8;}
 function tip(x){return endy((x+10)/26.7);}
 // Layers of timber under the tile course and warm rim light reflected from the river.
 for(let x=0;x<=491;x++){
  let y=r(tip(x));
  b(x,y-4,1,18,dark);
  b(x,y+10,1,3,'#7e4148');
  b(x,y+13,1,2,'#f29057');
  b(x,y+16,1,3,ink);
  if(x<467){
   b(x,y+19,1,6,'#6e3543');
   b(x,y+20,1,2,'#b44b39');
   b(x,y+25,1,25,dark);
   if(x<447){b(x,y+30,1,17,'#c6754e');b(x,y+33,1,17,'#ffbd68');}
  }
 }
 for(let i=0;i<20;i++){
  const x=px(i,1),y=r(endy(i));
  b(x-12,y+4,22,5,'#482339');b(x-9,y+7,16,3,'#87434a');
  b(x-6,y+5,12,7,ink);b(x-5,y+7,10,4,'#ac5b47');b(x-4,y+8,7,2,'#f6a064');
  if(x<467){b(x-5,y+16,14,12,dark);b(x-3,y+18,9,8,'#81354a');b(x-2,y+20,9,3,'#dd7142');}
 }
 // Glazed concave pan tiles, seams, and weathering.
 for(let x=0;x<490;x++){
  let y=curve(min(449,x));
  for(let j=0;j<62;j++){
   let v=j/45,i=(x-1+11*v)/(lane+2.7*v),f=i-floor(i);
   if(i>18.87||y+j>r(tip(x))+4) continue;
   let k=j<22?'#2f284c':'#403258';
   if(f>.53)k=j<22?'#433760':'#4a3e6e';
   if(f>.69)k=j<23?'#594774':'#655280';
   if(f>.8||f<.28)k=deep;
   if(j<18)k=ink;
   b(x,y+j,1,1,k);
  }
 }
 for(let i=0;i<19;i++){
  const y=curve(1+lane*i);
  for(let j of [25,36,44]){
   const v=j/45,yy=r(y+j+cos(i*3+j));
   let start=px(i,v);
   b(start+1,yy,26,2,'#261f42');
   b(start+9,yy+2,13,1,j===44?'#986076':'#695885');
  }
  const xe=px(i,1),ye=endy(i);
  b(xe+4,ye-1,20,7,dark);b(xe+7,ye,15,8,dark);b(xe+6,ye,15,3,'#473c61');
  b(xe+9,ye+2,11,3,'#73597b');b(xe+10,ye+4,8,1,'#d28a77');
 }
 // Each raised run is divided into three overlapping round caps.
 for(let i=0;i<=18;i++){
  const y0=curve(lane*i+1),h=r(endy(i)-y0);
  for(let y=11;y<=h;y++){
   let x=px(i,y/h),yy=y0+y,w=y<21?6:y<39?7:8;
   b(x-w-1,yy,w*2+4,1,dark);
   b(x-w,yy,w*2-1,1,'#3a325d');
   b(x-w+1,yy,w*1.33,1,'#524474');
   b(x-w+2,yy,w*.72,1,'#77638c');
   if(y%12>2)b(x-w+2,yy,2,1,'#9d7596');
   b(x+w-4,yy,3,1,cool);
   if((y+1)%12===0)b(x-w+1,yy,w*2-1,1,ink);
   if(y%12===0)b(x-w+1,yy,w+2,1,'#b38399');
   if(y<16)b(x-w,yy,w*2,1,deep);
  }
 }
 function roundel(x,y,w){
  y=r(y);
  disk(x,y,w+1,w+1,dark);disk(x,y-1,w-1,w-1,'#81668c');disk(x+1,y,w-2,w-2,'#372948');
  disk(x,y,w-3,w-3,'#563f64');b(x-2,y-1,5,3,'#7e5e7e');b(x-1,y-3,2,6,'#846483');
  b(x-1,y-1,2,2,'#e4a277');b(x-4,y-w+2,4,1,'#ca8a81');
 }
 for(let i=0;i<18;i++)roundel(px(i,1),endy(i),7);
 // Traditional tiled ridge. Slightly bowed, low enough for the paws to read.
 for(let x=0;x<=451;x++){
  const y=curve(x),q=(x+9)%36;
  b(x,y,1,15,dark);b(x,y+2,1,2,'#ffb478');
  b(x,y+4,1,3,'#ac7990');b(x,y+5,1,2,'#78618d');
  b(x,y+7,1,3,'#514266');b(x,y+10,1,2,'#302646');
  b(x,y+13,1,1,'#91637a');
  if(q<=2)b(x,y+2,1,10,'#211d38');
  if(q===3||q===4)b(x,y+3,1,6,'#ed9e74');
  if(q>5&&q<23)b(x,y+2,1,1,'#ffe19b');
  if(q>4&&q<10)b(x,y+5,1,1,'#e3a18b');
 }
 // Rolled eave hip with an upturned finial and orange rim.
 for(let j=0;j<54;j++){
  const v=j/53,x=r(452+41*(v**1.25)),y=553+j;
  b(x-11,y,23,1,dark);b(x-8,y,16,1,'#3c3158');b(x-6,y,9,1,'#645080');
  b(x-5,y,4,1,'#94759c');b(x+5,y,3,1,'#be7a86');b(x+8,y,1,1,'#ffb56e');
  if(j%14===1){b(x-8,y,17,1,ink);b(x-6,y+1,12,1,'#b27892');}
 }
 roundel(493,607,11);
 disk(453,554,10,11,dark);disk(452,554,7,8,'#685078');disk(453,555,5,7,'#342c4c');
 b(448,548,7,2,'#fba56f');b(446,551,3,7,'#946e8c');b(456,550,3,5,'#f4925e');
 // Resolve the precise crest from the tiled pixel silhouette and seal tiny joints.
 const dat=c.getImageData(0,0,508,640-Y0).data;
 for(let x=0; x<508;x++){
   let top=-1,end=0;
   for(let i=0;i<640-Y0;i++)if(dat[(i*508+x)*4+3]){if(top<0)top=i;end=i;}
   if(top<0)continue;
   ridgeY[x]=top+Y0;
   for(let i=top+1;i<end;i++)if(!dat[(i*508+x)*4+3])b(x,Y0+i,1,1,dark);
 }
 return s;
}
function roof(c){
 if(!skin)skin=build();
 c.save();c.imageSmoothingEnabled=true;c.drawImage(skin,0,Y0);c.restore();
}
roof.y=perch;module.exports=roof;
