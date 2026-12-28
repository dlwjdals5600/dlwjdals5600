'use strict';

// Hand-keyed expression cels in the coordinates of the 1254 x 418 panorama.
// The left cheek and the more distant right cheek have different contours.
const lids = [
  {x:166, y:221, edges:[
    [8,17],[6,19],[5,21],[4,21],[3,22],[2,23],[1,23],[1,24],[1,24],
    [0,24],[0,25],[0,25],[0,25],[0,25],[0,25],[0,25],[0,25],[0,25],
    [0,25],[1,24],[1,24],[3,23],[5,22],[8,21],[11,19]
  ], fur:['#fda24d','#fca04a','#fda554','#feb06e','#fdac8a','#f8a08a'],
  cream:[24,23,21,20,18,17,15,13,12,11], upper:236,
  arc:[7,5,4,3,2,1,1,0,0,0,0,0,0,1,1,2,3,4,5],
  shut:[0,1,2,3,3,4,4,4,4,4,4,4,3,3,2,2,1,0,-1]},
  {x:217, y:212, edges:[
    [7,12],[5,14],[4,15],[3,17],[2,18],[1,19],[1,19],[1,20],[0,20],
    [0,21],[0,21],[0,21],[0,22],[0,22],[0,22],[0,22],[0,21],[0,21],
    [0,20],[1,20],[1,20],[2,19],[4,18],[5,16],[7,14]
  ], fur:['#fda354','#fca151','#fda457','#fdb175','#fca789','#fd9785'],
  cream:[3,5,7,8,10,11,12,14], upper:229,
  arc:[6,4,3,2,1,1,0,0,0,0,0,1,1,2,3,4,5],
  shut:[1,2,3,3,4,4,4,4,4,4,3,3,2,2,1,0,-1]}
];

function undercoat(c, side) {
  const L = lids[side], gradient = c.createLinearGradient(L.x+4,L.y,L.x+8,L.y+25);
  [0,.37,.58,.78,.92,1].forEach((n,i)=>gradient.addColorStop(n,L.fur[i]));
  c.fillStyle = gradient;
  c.beginPath();
  const rects = L.edges;
  for (let i=0;i<rects.length;++i) {
    const [a,b]=rects[i];
    c.rect(L.x+a, L.y+i, b-a+1, 1);
  }
  c.fill();
  for (let j=0;j<L.cream.length;++j) {
    const py = L.upper+j;
    const [a,b]=L.edges[py-L.y], boundary=L.cream[j];
    const x0 = L.x+(side?a:boundary), x1=L.x+(side?boundary:b);
    c.fillStyle = j ? '#fdece2' : '#fde4cd';
    if(x1>=x0) c.fillRect(x0,py,x1-x0+1,1);
    c.fillStyle = j ? '#fed4b9' : '#ffcd9d';
    c.fillRect(side?x1+1:x0-1,py,1,1);
  }
}

const half = [
  '        ssssssssss    ',
  '     sss##########ss  ',
  '   ss##############ss ',
  '  s##################s',
  ' s###ww###wwww######s ',
  ' s##ww####www#####r#s ',
  's##ww###########rrr#s ',
  's##ww#rrrrrrrrrrrrr#s ',
  ' s#ww#rrrrrrrrrrra#s  ',
  '  sww##raaaaaaaa##s   ',
  '   sww###########s    ',
  '    ssss#######ss     '
];
const halfR = [
  '      sssssss     ',
  '   sss#######sss  ',
  '  s#############s ',
  ' s###############s',
  ' s####www#####ww##',
  's#####ww######ww##',
  's##########rrr#wws',
  's#rrrrrrrrrrrr#wws',
  ' s#raaaaaaarr#wws ',
  '  s###########ws  ',
  '   ss#######sss   '
];
const ink = {'#':'#200909',s:'#7b3420',w:'#fff6ef',r:'#6e2216',a:'#973f25',
  p:'#f66472',h:'#ff9796',o:'#c63540',k:'#470e15',b:'#ffe0cd',g:'#ffbe2c',f:'#fff084'};
function cel(c,x,y,frame, colors=ink) {
  for (let i=0;i<frame.length;i++) {
    const row=frame[i];
    for(let a=0,b;a<row.length;a=b){
      b=a+1;
      while(row[b]===row[a]) b++;
      if(row[a]!==' ') {
        c.fillStyle=colors[row[a]];
        c.fillRect(x+a,y+i,b-a,1);
      }
    }
  }
}

function eyes(c,expression) {
  for(let side=0;side<=1;side++) {
    undercoat(c,side);
    if(expression==='half') {
      if(!side) cel(c,168,229,half);
      else cel(c,218,220,halfR);
      continue;
    }
    const smile = expression==='smile';
    const L=lids[side], profile=smile?L.arc:L.shut, x0=side?219:169;
    const y0=(side?221:230)+(smile?0:3);
    for(let i=0;i<profile.length;i++){
      const x=x0+i, y=y0+profile[i], tip=Math.min(i,profile.length-1-i);
      const w=tip===0?2:tip===1?3:4;
      c.fillStyle='#af5126';
      c.fillRect(x,y-1,1,w+1);
      c.fillStyle=tip<1?'#4d1c10':'#220b09';
      c.fillRect(x,y,1,w);
      c.fillStyle='#a848214d';
      c.fillRect(x,y+w,1,1);
    }
  }
}

function blush(c,strong) {
  c.save();
  c.globalAlpha*=strong ? .86 : .48;
  for(const [x,y] of [[168,247],[233,237]]) {
    c.fillStyle='#fb605c';
    for(let i=0;i<3;i++) {
      const dx=x+i*4,dy=y-i;
      c.fillRect(dx+1,dy,2,2);
      c.fillRect(dx,dy+2,2,2);
    }
  }
  c.restore();
}

const lip=[
  '                      ## ',
  '             ##      ### ',
  '            ####   ####  ',
  ' ##        ###########   ',
  ' ###      ###s######     ',
  '  ##########             ',
  '   #######               '
];
const tongue = [
  '    kkkk   ',
  '  kkppppkk ',
  ' kphhhppppk',
  ' kphhpppppk',
  ' kpppppppok',
  '  kpppppoo#',
  '  koppppoo#',
  '   koooook ',
  '    kkkkk  '
];
function groom(c,t) {
  const fur=c.createLinearGradient(205,239,208,256);
  fur.addColorStop(0,'#fff6ef');
  fur.addColorStop(1,'#fee8df');
  c.fillStyle=fur;
  c.fillRect(195,241,25,8);
  c.fillRect(211,238,10,4);
  c.fillRect(200,248,17,5);
  c.fillRect(202,253,13,3);
  c.fillRect(205,256,8,1);
  cel(c,195,238,lip);
  const key=Math.floor((t-15.14)*12);
  const positions=[[198,240],[197,237],[196,234],[196,232],[199,231],
    [201,232],[202,235],[201,238],[200,240]];
  if(positions[key]) {
    const [x,y]=positions[key];
    if(y<237) {
      // Keep its lower edge planted on the lip as the tip curls to the nose.
      for(let yy=y+4;yy<245;yy++) {
        const u=(yy-y-4)/(245-y-4);
        const xx=Math.round(x+2+(199-x)*u), w=yy<243?8:6;
        c.fillStyle=ink.k;
        c.fillRect(xx,yy,w,1);
        c.fillStyle=yy<242?ink.p:ink.o;
        c.fillRect(xx+1,yy,w-2,1);
      }
      cel(c,x,y,tongue.slice(0,5));
    } else cel(c,x,y,tongue);
  }
}

const glint = [
  '    f    ',
  '   gfg   ',
  '   fwf   ',
  '  fwwwf  ',
  'ffwwwwwff',
  '  fwwwf  ',
  '   fwf   ',
  '   gfg   ',
  '    f    '
];
const gleam=['  f  ',' fff ','ffwff',' fff ','  f  '];
function shimmer(c,time) {
  const mid=time>.09 && time<.62;
  const spark=mid?glint:gleam, rad=mid?4:2;
  for(const [x,y,d] of [[182,229,-1],[224,220,1]]) {
    cel(c,x-rad,y-rad,spark);
    if(time>.22 && time<.48) cel(c,x+d*4-2,y+5,gleam);
  }
}

module.exports=function(c,t) {
  let expression,lick=t>=14.94&&t<16.04,star=t-23.14;
  for(const at of [1.62,4.30,4.78,7.83,13.04,17.75,20.20,25.0,27.1]) {
    const dt=t-at;
    if(dt>=0 && dt<.265) expression=dt<.065||dt>.20?'half':'shut';
  }
  for(const at of [10.12,22.07]) {
    const dt=t-at;
    if(dt>=0&&dt<1.02) expression=dt<.075||dt>.94?'half':'smile';
  }
  if(lick && t>15.0&&t<15.94) expression=t<15.09||t>15.84?'half':'smile';
  if(!expression && !lick && !(star>=0 && star<.72)) return;
  c.save();
  if(expression) eyes(c,expression);
  if(expression==='smile') blush(c,!lick);
  if(lick) groom(c,t);
  if(star>=0 && star<.72) shimmer(c,star);
  c.restore();
};

