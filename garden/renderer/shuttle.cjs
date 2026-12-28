// The wheel datum is the upper rail, in the 1983 x 793 coordinate system.
const {createCanvas} = require('@napi-rs/canvas');
const rail=[[568,297],[636,275],[695,263],[760,253],[818,247],[875,243],[939,240],[988,240],[1048,241],[1118,246],[1174,255],[1215,263],[1262,277],[1320,296],[1430,322]];
function track(x){
  let k = 0;
  while(k<rail.length-2 && rail[k+1][0]<x) k++;
  const [a,ya]=rail[k], [b,yb]=rail[k+1], [p,yp]=rail[Math.max(0,k-1)], [n,yn]=rail[Math.min(rail.length-1,k+2)];
  const v=(x-a)/(b-a),v2=v*v,v3=v*v2;
  return (2*v3-3*v2+1)*ya+(-2*v3+3*v2)*yb+(v3-2*v2+v)*(b-a)*(yb-yp)/(b-p)+(v3-v2)*(b-a)*(yn-ya)/(n-a);
}
function halo(c,x,y,r,hot,level){
 c.save(); c.globalAlpha=level;
 const f=c.createRadialGradient(x,y,0,x,y,r); f.addColorStop(0,hot);f.addColorStop(.25,hot+'88'); f.addColorStop(1,hot+'00');
 c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function carriage(j) {
 const sprite=createCanvas(151,92),c=sprite.getContext('2d');
 c.translate(12,83);
 const rim='#231b37',ink='#15182c',slate='#514561',hot='#fff6c3';
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
 function path(pts,col,outline,width=1.6,open=false){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(!open)c.closePath();if(col){c.fillStyle=col;c.fill();}
  if(outline){c.lineJoin='round';c.strokeStyle=outline;c.lineWidth=width;c.stroke();}
 }
 // Running gear, inter-car bellows, lit body, and roof equipment
 if(j<3){rect(-5,-38,8,27,rim);rect(-3,-36,1.6,23,slate);}rect(0,-38,116,27,rim);rect(3,-11,105,8,ink);
 for (let i=0;i<4;i++){rect(23+i*17,-6,13,3,i%2?slate:'#81738a');}
 for(const x of [10,82]){
   rect(x-2,-8,21,7,ink); rect(x,-7,16,2,'#524658');
   for(let k=0;k<2;k++){rect(x+10*k,-5,6,5,ink);rect(x+1+10*k,-3,3,2,'#847581');}
 }
 let end=j===0?91:112;
 if(j===1||j===3){
  path([[45,-47],[61,-58],[52,-66],[31,-66],[26,-61]],null,rim,2,true);
  path([[49,-47],[32,-59],[39,-65],[57,-65],[63,-60]],null,rim,1.6,true);
  rect(31,-67,25,1.5,'#fff0bc');rect(33,-48,26,4,rim);
 }
 rect(12,-49,19,4,rim);rect(14,-48,15,1.5,'#e6bfa9');
 rect(68,-49,22,5,rim);rect(71,-48,17,1.5,'#d9b49b');
 path([[1,-8],[1,-41],[5,-45],[end-3,-45],[end,-41],[end,-8]],'#ffe0ac',rim,2);
 rect(3,-43,end-5,4,'#bc8174');rect(5,-44,end-8,2,'#fee2b1');
 rect(2,-39,end-2,2,'#ffffda');rect(2,-17,end-2,6,'#da3343');rect(2,-18,end-2,2,'#ff7553');
 rect(2,-11,end-2,2,'#96607a');
 let win=0;
 for(let x=5;x<end-7;x+=14) {
   if((win===1||win===5&&j>0)){
    rect(x-1,-38,14,29,rim);rect(x,-37,12,27,'#f7c08f');rect(x,-18,12,6,'#dc3941');
    rect(x+5,-37,1,27,'#7b4a53');rect(x,-35,11,14,rim);
    rect(x+1,-34,4,11,'#ffb637');rect(x+7,-34,3,11,'#fff09e');
    rect(x+2,-33,2,7,hot);
   }else{
     rect(x,-36,12,16,rim);rect(x+1,-34,10,12,'#b85d34');rect(x+2,-34,9,11,(j+win)%6?'#ffb533':'#6b6780');
     rect(x+3,-33,6,6,(j+win)%6?'#ffe993':'#9299ae');
     rect(x+2,-34,8,2,(j+win)%6?hot:'#d2c0c5');
     if((win+j)%3===0){rect(x+6,-29,3,3,'#9a4a28');rect(x+5,-26,6,4,'#753845');}
   }
   win++;
 }
 if(j===0){
   path([[84,-9],[84,-41],[89,-45],[111,-45],[117,-40],[117,-13],[113,-8]],'#ffd58f',rim,2);
   rect(86,-41,27,1,'#fff9c2');rect(86,-17,30,6,'#e34a3d');
   path([[87,-21],[87,-37],[90,-39],[111,-39],[115,-36],[115,-21]],'#303353',rim,1.5);
   rect(89,-36,23,2,'#555876');rect(101,-35,2,13,ink);rect(94,-43,12,3,ink);rect(96,-42,8,1,'#ffe37f');
   rect(89,-26,23,3,'#494360');rect(95,-30,4,4,'#1f273f');
   for (const x of [91,111]){rect(x-3,-17,7,5,'#ff9c22');rect(x-2,-17,5,4,'#fffbd9');halo(c,x,-15,15,'#ffd766',.75);rect(x-1,-16,3,2,'#ffffff');}
   rect(91,-7,19,3,'#6e657a');rect(97,-7,7,5,rim);
 } else {
   rect(108,-40,3,30,'#c38e80');rect(112,-38,2,27,'#342943');
   if(j===3){rect(2,-16,5,4,'#fd403d');rect(1,-15,4,2,'#fff0a9');}
 }
 return sprite;
}
const sprites=[0,1,2,3].map(carriage);
module.exports={sprites,halo};
