'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const plan=require('./finale-tower.cjs')
const tile=createCanvas(196,220), g=tile.getContext('2d')
const {sin,cos,PI,round:r,min,max,floor}=Math
const clamp=n=>min(1,max(0,n))
const smooth=v=>clamp(v)**2*(3-2*clamp(v))
const ink='#1e1538', plum='#512844', red='#ba4334', amb='#ff9f35', cream='#fff7ac', gold='#ffce55', teal='#29cbbb', aqua='#99ffef'
function p(x,y,w,h,col,a=1){
 if(w<=0||h<=0||a<=0)return
 g.fillStyle=col;g.globalAlpha=clamp(a);g.fillRect(r(x),r(y),r(w),r(h))
}
function halo(x,y,w,col,a){
 if(a<=0)return
 const h=g.createRadialGradient(x,y,0,x,y,w)
 h.addColorStop(0,col);h.addColorStop(1,col+'00');p(x-w,y-w,2*w,2*w,h,a)
}
function star(x,y,w,col){
 if(w<1)return
 x=r(x);y=r(y);w=r(w)
 halo(x,y,w*2,col,.7);p(x-1,y-w,2,2*w,col);p(x-w,y-1,2*w,2,col)
 p(x-2,y-2,4,4,'#ffffd8')
}
function lamp(x,y,t,f){
 p(x-1,y,2,10,ink);p(x-6,y+5,12,12,ink);p(x-4,y+3,8,16,ink)
 p(x-1,y+16,2,6,red);p(x-4,y+6,8,10,'#ff6530');p(x-2,y+6,4,9,cream)
 p(x-3,y+4,6,2,gold);p(x-3,y+15,6,2,gold)
 halo(x,y+10,14,amb,.56+.13*sin(x+t*3)+.09*f)
}
function hall(y,w,h,t,f){
 p(-w-2,y,2*w+4,h,ink)
 p(-w+1,y+3,2*w-2,h-6,plum)
 const n=w<45?2:w<60?3:4
 for(let j=0;j<n;j++){
  const x=r(w*(j+.5)/n)
  for(const i of [-1,1]){
   const xx=i*x
   const hot=(j===0||j===2)
   p(xx-6,y+4,12,h-10,hot?'#ff8522':'#e56229')
   p(xx-5,y+6,10,h-13,hot?cream:gold)
   p(xx-1,y+4,2,h-10,hot?'#b24a29':'#912e2b')
   p(xx-6,y+9,12,2,'#b64a2b')
   halo(xx,y+h*.55,15,'#ffcb53',.29+.07*sin(t*3+xx))
  }
 }
 for(let j=-n;j<=n;j++){
  const x=r(j*w/n)
  p(x-3,y,6,h,ink);p(x-2,y+2,4,h-3,red);p(x-1,y+3,2,h-5,'#f06634')
  p(x-3,y+1,6,3,gold);p(x-3,y+h-5,6,3,'#ffae47')
 }
 p(-w-2,y+h-3,2*w+4,3,ink);p(-w,y+h-4,2*w,2,amb)
 p(-w+1,y+h-4,2*w-2,2,aqua,.81*f)
}
function eave(y,outer,top,t,f){
 const h=top?32:15,w=outer-12
 p(-w,y-8,2*w,10,ink);p(-w+1,y-4,2*w-2,3,'#177765')
 for(let i=-w+3;i<w-2;i+=7)p(i,y-3,3,3,cream)
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  for(let d=0;d<outer;d+=2){
   const x=d/outer,up=2*r(5*(max(0,(x-.69)/.31)**1.9))
   const roof=top?min(22,2*r((max(0,(x-.22)/.63)**.7)*11)):2*r(2*max(0,(x-.61)/.22))
   const a=y-h+roof-(x>.85?4:0),b=y-6-up
   const start=min(a,b-6)
   p(d,start-2,2,b+6-start,ink)
   p(d,start,2,b-start,'#2f3764')
   if(d%6===0)p(d,start,2,b-start,'#536fa5')
   p(d,start,2,2,'#678ed0')
   p(d,b-3,2,3,'#162842');p(d,b-1,2,2,'#72d8d4');p(d,b-1,2,2,aqua,f)
   p(d,b+1,2,2,'#be7531');p(d,b+2,2,2,cream)
  }
  p(outer-3,y-24,4,12,ink);p(outer-2,y-21,3,8,gold);p(outer-3,y-23,5,4,cream)
  if(top){
   for(let i=0;i<11;i++)p(10+i*2,y-32+2*i,5,3,gold)
   p(0,y-34,15,4,ink);p(0,y-34,15,2,cream)
  }
  g.restore()
  lamp(side*(outer-8),y-1,t,f)
 }
}
function gate(t,f){
 p(-21,201,42,36,ink);p(-17,197,34,42,ink);p(-12,194,24,46,ink)
 p(-18,203,36,32,gold);p(-14,200,28,34,gold);p(-10,197,20,37,gold)
 p(-15,205,30,33,plum);p(-12,203,24,35,plum);p(-8,200,16,38,plum)
 for(let i of [-1,1]){
  p(i*7-6,208,12,26,'#a73b26');p(i*7-5,209,10,15,amb)
  p(i*7-4,210,8,12,cream);p(i*7-1,209,2,15,'#a23c25');p(i*7-5,214,10,2,'#a23c25')
  p(i*4-1,226,3,3,gold)
 }
 p(-68,234,136,6,ink);p(-66,235,132,2,gold);p(-63,235,126,2,aqua,f)
 p(-18,234,36,2,'#ffe69c');p(-22,238,44,2,'#c1b1bf')
 halo(0,213,30,'#ffa12c',.22+.05*sin(t*4))
}
function sprout(t,f){
 halo(0,52,33,gold,.43+.15*f+.09*sin(t*5))
 p(-3,53,6,16,ink);p(-2,54,4,14,gold);p(-1,54,2,13,cream)
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  if(side===-1)g.translate(-1,4)
  const rows=[[0,54,7],[2,51,9],[4,48,11],[7,45,11],[11,42,10],[15,39,8],[19,37,5]]
  for(const [x,y,h] of rows)p(x-2,y-2,7,h+1,ink)
  for(const [x,y,h] of rows){p(x,y,4,h-2,'#ec762a');p(x,y,4,h-5,gold);p(x,y,4,2,cream)}
  for(let i=0;i<7;i++)p(2+i*3,54-i*2,4,2,cream)
  g.restore()
 }
 p(-6,64,12,4,'#e9802d');p(-4,62,8,4,gold)
 star(21,38,3+4*max(0,sin(4*t))**5,cream)
}
function pavilion(t,f){
 hall(181,63,55,t,f);gate(t,f)
 hall(130,50,42,t,f);hall(98,37,28,t,f)
 eave(186,82,false,t,f);eave(134,66,false,t,f);eave(102,52,true,t,f)
 sprout(t,f)
 for(const side of [-1,1]){
  const v=(sin(t*2.2+side*2)+1)/2
  star(side*80,164,v*(4+3*f),f>.45?aqua:cream)
  star(side*50,81,(1-v)*(4+3*f),cream)
 }
}
module.exports=function(c,elapsed,finalPower=0){
 if(elapsed< -2.1)return
 const t=elapsed,f=clamp(finalPower)
 g.save();g.clearRect(0,0,196,220);g.translate(98,-25)
 const cut=r(245-222*smooth((t-.12)/1.07))
 if(t<1.2){
  g.save();g.beginPath();g.rect(-98,25,196,max(0,cut-25));g.clip()
  g.translate(-808,0);plan(g,27+t);g.restore()
  if(t>=0&&t<.6){
   const v=clamp(t/.56)
   const b=sin(PI*v)**1.5
   halo(0,151,75,'#ffd53f',b*.98);halo(0,151,37,'#fffcd1',b)
   star(0,151,b*36,cream)
   for(let j=0;j<14;j++){
    const a=2*PI*j/14,d=(1-(1-v)**2)*(55+(j%3)*14)
    star(d*cos(a),151+d*sin(a),b*(j%2?7:4),gold)
   }
  }
 }
 if(t>.12){
   g.save();g.beginPath();g.rect(-98,cut,196,245-cut);g.clip()
   pavilion(t,f);g.restore()
   if(t<1.19){
    const w=cut>173?69:cut>119?55:cut>78?39:22
    const a=min(1,(t-.12)*7,(1.19-t)*6)
    p(-w,cut-1,2*w,3,cream,a);p(-w,cut+2,2*w,5,gold,a*.4)
    for(let j=-1;j<=1;j++)star(j*w,cut,10*a,cream)
    halo(0,cut,53,gold,a*.56)
   }
 }
 if(t>.85&&t<1.84){
   const v=(t-.85)/.99,b=sin(v*PI)
   halo(0,57,39,gold,b*.65)
   for(let j=0;j<11;j++){
    const a=j*PI*2/11,dx=sin(a)*v*82,dy=cos(a)*v*47
    if(52+dy<32)continue
    star(dx,52+dy,j%2?b*5:b*8,j%2?cream:aqua)
   }
 }
 g.restore()
 c.drawImage(tile,710,25)
}
