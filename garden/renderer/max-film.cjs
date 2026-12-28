'use strict';
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {bothMax}=require('./max-time.cjs');
const drake=require('./max-dragon.cjs'),traffic=require('./max-traffic.cjs');
const world=require('./max-world.cjs'),actors=require('./max-hero.cjs'),{board}=require('./max-board.cjs');
const {sat,sm,at,rand,dot,cross,glow,burst,path,track}=require('./gal-util.cjs');
const W=1254,H=744,T=28;
async function init(){
 const [art,mascot,sky]=await Promise.all(['art','mascot','sky'].map(name =>
   loadImage(require('node:path').join(__dirname,'assets',name+'.png'))));
 for(const img of [art,mascot,sky])if(img.width!==1254||img.height!==1254)throw Error('Incorrect dimensions');
 return {art,mascot,sky};
}
function paint(c,{art,mascot,sky},t,loop=true){
 c.save();c.beginPath();c.rect(0,0,W,414);c.clip();
 world(c,art,sky,t);traffic(c,t);
 if(bothMax)drake(c,t);
 actors(c,mascot,t,false);
 if(t>26.64){
  const q=(t-26.64)/1.27;
  if(q<1)for(let j=0;j<43;j++){
   const v=q-j*.0034,xx=1350-1509*v,yy=31+194*v*v;
   const f=(1-j/43)*Math.sin(Math.PI*q)**.31;
   dot(c,xx,yy,Math.max(1,5*f),Math.max(1,3*f),j<17?'#fffbd0':j<32?'#a6ebf8':'#b4b0dc');
   if(!j)cross(c,xx,yy,11*f,'#fff9b4');
  }
 }
 c.restore();board(c,t);
 if(loop&&t>=27.47){
    const a=at(t,27.47,27.987);
    if(!art.first){art.first=createCanvas(W,H);paint(art.first.getContext('2d'),{art,mascot,sky},0,false)}
    c.save();c.beginPath();
    for(let row=0;row<47;row++){
      const tx=Math.round((a*(W+220)-202+rand(row*47)*58+row*2)/8)*8;
      if(tx>=W)continue;
      c.rect(Math.max(0,W-tx),16*row,Math.max(0,tx),16)
    }
    for(let row=0;row<47;row++){
      const tx=Math.round((a*(W+220)-202+rand(row*47)*58+row*2)/8)*8;
      if(tx>=W)c.rect(0,16*row,W,16)
    }
    c.clip();c.drawImage(art.first,0,0);c.restore();
    for(let row=0;row<47;row++){
        const tx=W-Math.round((a*(W+220)-202+rand(row*47)*58+row*2)/8)*8;
        if(tx>W||tx<0)continue;
        dot(c,tx,16*row,3,16,row%2?'#ffee99':'#fffadd');if(row%3===0)cross(c,tx-11,16*row+7,6);
    }
 }
}
module.exports={paint,init,W,H,T};
