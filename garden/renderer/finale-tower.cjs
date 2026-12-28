'use strict';

const {createCanvas} = require('@napi-rs/canvas');
const tile = createCanvas(196, 220);
const g = tile.getContext('2d');
const ice = '#cafffa', aqua = '#55fff5', teal = '#27cfe9';
const light = '#fffac4', gold = '#ffda6c';
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const sides = [-1, 1];

// A two-pixel stair-step contour, traced simultaneously up both sides.
function pixels(points) {
  const result = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x,y] = points[i-1], [u,v] = points[i];
    const n = Math.max(Math.abs(x-u), Math.abs(y-v)) / 2;
    for (let k = 1; k <= n; k++) {
      result.push([x + 2*Math.round((u-x)*k/n/2), y + 2*Math.round((v-y)*k/n/2)]);
    }
  }
  return result;
}
const edge = pixels([
  [0,240],[68,240],[68,236],[64,236],[64,186],
  [72,186],[78,182],[82,178],[82,174],[76,176],[66,176],[52,172],
  [52,134],[56,134],[62,130],[66,126],[66,122],[60,124],[48,124],[38,120],
  [38,102],[42,102],[48,98],[52,94],[52,90],[46,92],[38,92],[30,88],
  [22,82],[14,72],[14,68],[10,70],[0,70]
]);
// Keep the glass rising even where the curved eaves turn downward.
const reveal = [];
for (const [, y] of edge) reveal.push(Math.min(y, reveal.at(-1) ?? y));

function box(x,y,w,h,color,alpha=1) {
  if (alpha <= 0) return;
  g.fillStyle = color;
  g.globalAlpha = clamp(alpha);
  g.fillRect(x,y,w,h);
}
function bloom(x,y,r,color,alpha) {
  const ramp = g.createRadialGradient(x,y,0,x,y,r);
  ramp.addColorStop(0,color);
  ramp.addColorStop(1,color+'00');
  box(x-r,y-r,2*r,2*r,ramp,alpha);
}
function stroke(points,color,alpha=1) {
  for (const [x,y] of pixels(points)) box(x-1,y-1,2,2,color,alpha);
}
function star(x,y,s,a,warm=false) {
  if (a <= .03) return;
  const c = warm ? gold : aqua;
  const radius = Math.round(Math.max(1,a*s));
  bloom(x,y,2*s,c,.56*a);
  box(x-1,y-radius,2,2*radius,c,a);
  box(x-radius+1,y-1,2*radius-2,2,c,a);
  if (radius>4) box(x-2,y-2,4,4,c,.9*a);
  box(x-1,y-1,2,2,'#fffdeb',a);
}

function roof() {
  const stops = [[70,14],[74,16],[78,20],[82,24],[86,28],[88,32],[90,36],[92,52],[94,50],[96,48],[98,46],[100,42]];
  for(let i=0;i<stops.length;i++) {
    const [y,w] = stops[i];
    box(-w,y,w*2,(stops[i+1]?.[0]??102)-y,'#0f4ea6',.56);
  }
  box(-42,96,84,4,'#2eeef5',.35);
  box(-42,100,84,3,'#15367a',.6);
  for(const side of sides) {
    g.save();
    g.scale(side,1);
    stroke([[0,74],[12,74],[20,84],[28,90],[38,94],[48,94]],teal,.95);
    stroke([[10,76],[18,88],[28,96]],aqua,.72);
    stroke([[6,78],[12,90],[16,96]],aqua,.52);
    stroke([[0,98],[38,98],[50,94]],ice,.91);
    box(38,98,4,4,teal,.87);
    box(4,100,32,1,gold,.85);
    for(let x=6;x<=36;x+=6) box(x,101,2,2,ice,.92);
    g.restore();
  }
  box(-1,74,2,23,aqua,.72);
  box(-12,69,24,2,light,.98);
}

function eave(y,inner,outer) {
  box(-inner,y-12,inner*2,12,'#073989',.65);
  box(-inner,y-10,inner*2,3,'#3ee9ff',.40);
  box(-inner,y-4,inner*2,3,'#1ab0da',.70);
  for (const side of sides) {
    g.save();
    g.scale(side,1);
    const w = outer - 10;
    for(let j=0;j<6;j++) {
      const x = inner+2*j;
      box(x,y-12+Math.floor(j/2)*2,2,12-Math.floor(j/2)*2,'#125ba6',.72);
    }
    box(w,y-10,4,7,'#125ba6',.7);
    box(w+4,y-10,4,4,'#125ba6',.66);
    stroke([[0,y-12],[inner,y-12],[w-8,y-10],[w+6,y-10]],aqua,.85);
    stroke([[0,y-4],[w-4,y-4],[w+8,y-10]],ice,.91);
    box(0,y-1,w,2,'#4be9fe',.95);
    for (let x=2;x<w-2;x+=6) box(x,y-3,2,2,ice,.82);
    box(w-3,y+1,2,4,teal,.95);
    box(w-4,y+5,4,4,gold,.95);
    box(w-3,y+5,2,3,light,.97);
    bloom(w-2,y+7,8,gold,.5);
    g.restore();
  }
}

// Translucent curtain wall. The long mullions span two floors.
function glass(t,y,w,h,floors) {
  const gradient = g.createLinearGradient(0,y,0,y+h);
  gradient.addColorStop(0,'#0b397d');
  gradient.addColorStop(.66,'#104da6');
  gradient.addColorStop(1,'#1188c6');
  box(-w,y,2*w,h,gradient,.53);
  const pitch = h/floors;
  for(const side of sides) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<floors;i++) {
      const fy = y+i*pitch;
      box(0,fy,w,3,'#103c80',.54);
      box(0,fy+pitch-3,w,2,aqua,.65);
      box(0,fy+pitch-5,w,1,teal,.76);
      for(let x=4;x<w-4;x+=12) {
        const seed = (x*7 + fy*3+side*4)%11;
        const lit = seed===2 || seed===5 || seed===8;
        const a = .67+.15*Math.sin(t*3+seed*6);
        box(x,fy+4,8,pitch-11,lit?gold:'#77fbff',lit?a:.28);
        box(x,fy+4,8,2,lit?light:ice,lit?.9:.48);
        box(x+3,fy+4,1,pitch-11,'#14679a',.64);
        box(x,fy+7,8,1,'#17528f',.45);
        if (lit) bloom(x+4,fy+7,10,gold,.30);
      }
    }
    for(let x=1;x<w;x+=12) box(x,y,2,h,aqua,.75);
    box(w-5,y,2,h,ice,.86);
    g.restore();
  }
}

function arch() {
  for(const side of sides) {
    g.save();
    g.scale(side,1);
    box(0,190,10,46,'#123d87',.81);
    box(10,194,6,42,'#123d87',.81);
    box(16,200,4,36,'#123d87',.81);
    stroke([[0,190],[6,190],[12,192],[18,198],[20,204],[20,236]],ice,.99);
    stroke([[0,194],[6,194],[12,198],[16,204],[16,236]],aqua,.88);
    box(0,210,16,2,ice,.8);
    box(2,214,12,20,'#53edfa',.36);
    box(7,196,2,38,aqua,.84);
    box(1,214,2,20,light,.85);
    box(0,236,66,2,ice,.78);
    box(26,234,34,2,aqua,.68);
    g.restore();
  }
  bloom(0,222,25,aqua,.32);
  box(-1,194,2,42,ice,.85);
}

function sprout() {
  bloom(0,55,23,aqua,.4);
  stroke([[0,68],[0,58],[10,48]],light);
  stroke([[0,62],[-6,56],[-12,54]],light);
  for (const side of sides) {
    g.save();
    g.scale(side,1);
    if (side<0) g.translate(-1,5);
    for(const [x,y,w] of [[12,44,7],[8,46,10],[6,48,10],[4,50,10],[3,52,9],[2,54,6]]) {
      box(x,y,w,2,'#3ef8bf',.78);
    }
    stroke([[2,54],[6,48],[12,44],[18,44],[14,52],[10,54],[2,56]],ice);
    stroke([[4,54],[10,50],[14,48]],'#e2ffa6');
    g.restore();
  }
  box(-3,65,6,4,gold);
  box(-2,64,4,3,light);
}

function lock(t) {
  bloom(0,152,34,'#073585',.95);
  bloom(0,151,26,gold,.48);
  const rim='#563262';
  for(const side of sides){
    g.save();
    g.scale(side,1);
    for(const [x,y,w,h] of [[0,132,6,10],[4,134,5,10],[7,137,5,12],[4,139,7,10]]) box(x,y,w,h,rim);
    box(0,134,5,5,'#fff2a3');
    box(4,136,4,5,'#ffcf5f');
    box(6,138,4,11,gold);
    box(0,134,5,2,'#ffffdf');
    box(6,140,2,7,'#fffac9');
    g.restore();
  }
  box(-13,145,26,24,rim);
  box(-16,148,32,18,rim);
  box(-12,147,24,20,'#ee882a');
  box(-14,149,28,15,'#ffae31');
  box(-12,148,24,15,'#ffcf3f');
  box(-12,147,24,3,light);
  box(-14,150,3,12,'#ffe684');
  box(-11,150,6,3,'#ffe684');
  box(-10,164,20,2,'#f69b2e');
  box(-4,154,8,4,rim);
  box(-2,152,4,10,rim);
  box(-2,162,4,1,light);
  star(12,148,7,Math.pow(Math.max(0,Math.sin(t*6)),4),true);
}

module.exports = function drawFinaleTower(c,t) {
  if (t < 24.9) return;
  const elapsed = t-24.9;
  const n = Math.min(edge.length-1, Math.floor((edge.length-1)*elapsed/1.08));
  const cut = edge[n][1];
  g.clearRect(0,0,196,220);
  g.save();
  g.translate(98,-25);
  g.save();
  g.beginPath();
  g.rect(-98,reveal[n]+Math.ceil(8*(1-clamp((elapsed-1.04)/.16))),196,221);
  g.clip();
  bloom(0,156,105,teal,.21);
  glass(t,102,38,20,1);
  glass(t,134,52,40,2);
  glass(t,186,64,50,2);
  arch();
  eave(134,38,66);
  eave(186,52,82);
  roof();
  box(-68,238,136,2,teal,.88);
  for (let y=74;y<239;y+=4) {
    const w = y<102 ? 0 : y<134 ? 36 : y<186 ? 50 : 62;
    box(-w,y,2*w,1,ice,.11);
    const sweep = 242-(elapsed*95)%198;
    box(-w,y,2*w,2,ice,.26*(1-Math.abs(sweep-y)/13));
  }
  g.restore();
  for (const side of sides) {
    for(let i=0;i<=n;i++) {
      const [d,y] = edge[i];
      const x=d*side;
      box(x-5,y-5,10,10,teal,.05);
      box(x-3,y-3,6,6,aqua,.18);
      box(x-1,y-1,2,2,ice,.96);
    }
    const p = Math.floor((elapsed*73+(side===1?68:0))%edge.length);
    for(const k of [p,(p+Math.floor(edge.length/2))%edge.length]){
      if(k>n) continue;
      const [x,y] = edge[k];
      star(x*side,y,5,.97,true);
    }
    if (elapsed<1.2) star(side*edge[n][0],cut,9,clamp((1.2-elapsed)*9),true);
  }
  if (elapsed>1.05) {
    g.save();
    g.beginPath();
    g.rect(-24,70-32*smooth((elapsed-1.05)/.20),48,32);
    g.clip();
    sprout();
    g.restore();
  }
  if (elapsed>.93) {
    g.save();
    const k = smooth((elapsed-.93)/.23);
    g.translate(0,151);
    g.scale(k,k);
    g.translate(0,-151);
    lock(t);
    g.restore();
  }
  for(const [x,y,s,phase] of [[-76,156,7,0],[70,104,6,1],[46,62,8,2.5],[-35,69,6,4],
      [-88,207,5,2],[84,156,7,3],[-60,118,5,5],[16,38,6,1.7],[82,221,6,4.2]]) {
    const a = smooth((elapsed-.18-(242-y)/218)/.34) * (.5+.5*Math.sin(t*5+phase));
    star(x,y,s,a,phase%2<1);
  }
  g.restore();
  c.drawImage(tile,710,25);
};
