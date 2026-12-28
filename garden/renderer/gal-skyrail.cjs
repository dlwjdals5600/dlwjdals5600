// A two-way, elevated local line. Coordinates are native panorama pixels.
'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const grade=0.102
const track=x=>191.0-(x-990)*grade
const left=898, right=1254, length=210

function brushes(c) {
  function box(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h) }
  function poly(color,...p) {
    c.beginPath(); c.moveTo(p[0],p[1])
    for(let j=2;j<p.length;j+=2) c.lineTo(p[j],p[j+1])
    c.closePath(); c.fillStyle=color; c.fill()
  }
  function glow(x,y,r,color,alpha) {
    c.save(); c.globalAlpha*=alpha; c.globalCompositeOperation='lighter'
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color); g.addColorStop(1,color+'00')
    box(x-r,y-r,2*r,2*r,g); c.restore()
  }
  function shade(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g
  }
  return {box,poly,glow,shade}
}

// Draw in half-pixel increments to match the small lit apertures of the skyline.
function streets(c) {
  const {box,poly,glow,shade}=brushes(c)
  let seed=5172
  function rnd() { seed=(seed*48271)%2147483647; return seed/2147483647 }
  const pick=a=>a[Math.floor(rnd()*a.length)]
  const foliage=[
    ['#17375a','#195368','#247564','#5b903c','#99b423','#ebd929','#fff793'],
    ['#172f57','#204e67','#21655c','#478b51','#82b337','#cad83a','#f8e955'],
    ['#1e4069','#215473','#306c6e','#488350','#81a231','#b2bb28','#f5db38']
  ]
  function bush(x,y,r,p=0) {
    const colors=foliage[p]
    function blob(dx,dy,a,b,col) {
      const u=x+dx, v=y+dy
      box(u-a,v-b*.5,2*a,b,col)
      box(u-a*.72,v-b*.85,1.44*a,1.7*b,col)
      box(u-a*.4,v-b,.8*a,2*b,col)
    }
    blob(0,0,r,.79*r,colors[0])
    blob(0,0,r-.7,.79*r-.9,colors[1])
    blob(-.12*r,-.23*r,.74*r,.52*r,colors[2])
    blob(-.18*r,-.38*r,.58*r,.38*r,colors[3])
    blob(-.24*r,-.49*r,.43*r,.24*r,colors[4])
    blob(-.24*r,-.56*r,.26*r,.15*r,colors[5])
    for(let n=0;n<Math.floor(2.2*r);n++) {
      const v=rnd(),u=rnd()-.5
      const color=colors[Math.max(0,Math.round(4.6-3.7*v-1.6*u+rnd()*1.9-.7))]
      box(Math.round(x+u*r*1.7),Math.round(y+(v-.65+.2*Math.abs(u))*r),1+Math.floor(rnd()*2.1),1+Math.floor(rnd()*1.6),color)
    }
  }
  function canopy(x,y,w,p) {
    for(let u=0;u<=w;) {
      const r=4+Math.floor(rnd()*4)
      bush(x+u,y+Math.floor(rnd()*3),r,p); u+=r+Math.floor(rnd()*1.7)
    }
  }
  const glass=['#183771','#28528f','#28578f','#3f6498','#275488','#27557f']
  function tower(x,y,w,p=0) {
    const base=track(x)+5
    const face=Math.round(w*.72)
    box(x,y,w,base-y,'#1d305d')
    box(x+1,y+1,w-2,base-y-1,shade(y,base-y,glass[p],glass[(p+1)%glass.length],'#5776a9'))
    box(x+face,y+1,w-face-1,base-y-1,'#203665')
    box(x+face+1,y+1,w-face-2,base-y-2,'#34497e')
    box(x+1,y+1,1,base-y-2,p%2?'#86bada':'#edb88e')
    box(x+1,y+1,w-2,1,'#9987a1')
    box(x+2,y+1,face-1,1,'#ffda9e')
    for(let u=3;u<face-2;u+=4){
      for(let v=4;v<base-y-2;v+=5) {
        const warm=rnd()<.43
        const color=warm?pick(['#ffcd74','#ffdb9e','#ffc5a2','#fee9b1']):pick(['#4782ab','#569ec8','#9edcf2','#2b4a83','#62a4cb'])
        box(x+u-.5,y+v-.5,3.5,4,'#23386c')
        box(x+u,y+v,2.5,3,color)
        box(x+u,y+v,1,2,warm?'#fff1bd':'#b5f2fb7a')
        if(warm)glow(x+u+1,y+v+1.5,3,'#ffad59',.18)
      }
    }
    for(let v=4;v<base-y-2;v+=5) box(x+face+2,y+v,1.5,2.5,pick(['#749cbd','#4d74a4','#ffbe7a']))
  }
  c.save()
  // Maintain the warm existing bridge soffit. The new skyline stops at the parapet.
  c.beginPath(); c.moveTo(978,141); c.lineTo(1212,141)
  c.lineTo(1212,track(1212)+1); c.lineTo(978,track(978)+1); c.closePath(); c.clip()
  poly('#236074',986,185,997,175,1007,173,1027,170,1074,164,1103,161,1126,158,1180,154,1202,165,1202,187,986,198)
  // Sunset-lit façades, rooftop tanks and a small vertical water garden.
  tower(1007,168,24,2)
  tower(1024,164,23,0)
  tower(1044,164,19,5)
  box(1052,161,7,27,'#20517c')
  box(1053,161,4.5,27,shade(161,24,'#49b9d1','#60ebfd','#4395bf'))
  box(1054,162,1,18,'#b2ffff')
  box(1057,167,1,15,'#83eafd')
  tower(1059,160,24,1)
  tower(1078,155,21,3)
  box(1083,153,5,2,'#273871')
  box(1084,153,1,2,'#fed598')
  tower(1096,159,14,4)
  tower(1103,157,23,1)
  box(1109,155,9,4,'#213e71')
  box(1110,155,2,4,'#ffde96')
  box(1113,155,3,4,'#476cab')
  box(1103,157,18,1,'#ffdab1')
  tower(1120,155,21,2)
  tower(1132,155,19,3)
  tower(1148,155,16,4)
  tower(1160,153,26,2)
  tower(1184,157,15,1)
  canopy(991,181,17,2)
  canopy(986,187,24,1)
  bush(1013,178,8,0); bush(1019,182,7,2)
  bush(1026,186,6,1)
  bush(1044,183,5,1)
  bush(1066,181,4,1); bush(1072,178,7,2)
  canopy(1080,178,19,1)
  canopy(1129,167,11,2)
  canopy(1138,160,20,2)
  canopy(1156,157,29,1)
  bush(1188,158,9); bush(1197,160,7,1)
  canopy(1176,165,23,2)
  bush(1001,176,7,1); bush(1007,175,6,2)
  bush(996,177,5,2)
  glow(1014,171,8,'#ffb869',.27)
  glow(1031,170,8,'#ffa566',.26)
  glow(1054,169,11,'#5eeafa',.28)
  glow(1088,160,8,'#ffa055',.28)
  glow(1110,160,9,'#ffbd70',.23)
  glow(1141,168,7,'#72d9ee',.24)
  c.restore()
  // A narrow, continuous edge rail, with little sapphire markers on the piers.
  c.save()
  c.translate(left,track(left)); c.transform(1,-grade,0,1,0,0)
  box(0,-1.1,right-left,1.75,'#243567')
  box(0,.6,right-left,.65,'#ffbf7d')
  box(0,1.25,right-left,.45,'#ffedb4')
  for(let x=7;x<right-left;x+=8){
    box(x,-1.5,1,1.75,'#486999')
    box(x,-1.5,1,.7,'#a5daf1')
  }
  c.restore()

  // A foreground station nestled against the viaduct, concealing its west end.
  box(875,176,24,37,'#17285a')
  box(876,177,16,32,shade(177,30,'#1f487c','#4362a0','#725e90'))
  box(892,177,6,34,'#2c3d76')
  box(893,178,1,31,'#5372a3')
  box(896,178,1,30,'#d4a68d')
  box(877,180,1,24,'#f2ae78')
  box(879,180,12,21,'#1a2f5a')
  for(let i=0;i<3;i++)for(let j=0;j<3;j++) {
    const x=880+i*4,y=181+j*6
    box(x,y,3,4,pick(['#ffdaa0','#97c1dd','#fcbe72','#4c7198','#d39572']))
    box(x,y,1,3,'#ffedb4')
  }
  box(873,175,28,4,'#1b2856')
  box(874,176,25,2,'#ce906e')
  box(874,176,20,1,'#fff3bb')
  box(875,177,17,1,'#ffc87b')
  box(895,176,5,1,'#98bedf')
  bush(879,173,5,1); bush(885,171,6); bush(891,172,5,1); bush(895,173,4,1)
  box(874,198,25,3,'#242452')
  box(875,199,17,1,'#ffc07d')
  box(893,199,5,1,'#68c8e6')
  // Low evergreen foliage at the station foot.
  bush(875,198,7,1); bush(881,202,7); bush(887,204,6,1)
  bush(893,207,5,2); bush(898,208,4,1)
  box(897,202,2,8,'#233660')
  // A tiny terrace on the near side of the station.
  box(872,206,16,6,'#192853')
  box(873,207,14,4,'#586092')
  box(873,207,14,1,'#f8cfaa')
  box(886,204,15,8,'#1a2956')
  box(887,205,13,6,'#4a5486')
  box(887,205,13,1,'#b3abc8')
  for(let i=0;i<3;i++) box(888+i*4,207,3,3,i===1?'#93aecc':'#ffd58c')
  glow(884,185,7,'#ff9e5b',.37)
  glow(882,194,5,'#ffb45e',.31)
  glow(890,209,6,'#ffb47b',.3)
  glow(889,176,6,'#fdbd56',.28)
}

// Asymmetrical cockpit, tapering nose and articulated connection collars.
function carriage(c,evening){
  const {box,poly,glow,shade}=brushes(c)
  const accent=evening?'#7273ea':'#167ecd'
  const glass=shade(-13,8,'#0c295e','#004c8b','#022663')
  poly('#142967',0,-3,1,-6,5,-10,13,-16,18,-18,24,-19,187,-19,195,-18,202,-15,208,-10,210,-6,210,-2,207,0,4,0)
  poly(shade(-17,16,'#f4f6ff','#fcfdff','#eff7ff','#b2bfe1','#7873ac'),
    1,-3,2,-6,7,-10,14,-15,19,-17,24,-17.6,187,-17.6,194,-16.7,201,-14,207,-9,209,-6,209,-3,205,-2,4,-2)
  box(21,-17,169,1,'#ffffff')
  box(14,-4.5,191,1,'#fff6ef')
  box(7,-3.5,202,1,accent)
  box(13,-1.5,183,.75,'#1268ad')
  poly(glass,14,-6,21,-12,25,-13,184,-13,192,-6)
  poly('#3787be',14,-6,18,-10,23,-13,27,-13,21,-11)
  poly(glass,5,-8,14,-14,19,-14,18,-12,12,-8)
  poly('#3bbde6',6,-8.5,14,-13,17,-13,12,-9)
  poly('#cbffff',7,-9,14,-13,15,-13,11,-10)
  poly(glass,189,-14,194,-14,200,-12,206,-8,196,-8)
  poly('#3aa5e2',191,-13,195,-13,202,-9,196,-9)
  poly('#b3f2ff',192,-13,195,-13,198,-11,195,-11)
  box(17,-5.7,175,.7,accent)
  for(let i=0;i<3;i++){
    const start=[24,78,137][i],end=[70,129,185][i]
    for(let x=start,n=0;x<end-4;x+=7,n++){
      const w=n===0?3.6:5.2
      const color=evening&&((i+n)%4===0)?'#ffe29d':(n+i)%3===1?'#9eecff':'#40d2ff'
      box(x,-12,w,4.5,'#176aac')
      box(x+.4,-11.4,w-.8,3.3,color)
      box(x+1,-11,w-2,1.7,'#e3ffff')
      if((n+i)%2===0) box(x+w-1.4,-10.5,1,2.5,'#2999d2')
      glow(x+w/2,-10,3.6,'#19cfff',.19)
    }
  }
  for(const x of [73,132]) {
    box(x-1.7,-17.8,4.5,16,'#264480')
    box(x-1.2,-17,1,12,'#97b4e9')
    box(x,-17,1.6,16,'#0c1e59')
    box(x+1.7,-16,1.3,11,'#d5fbff')
    box(x+1.7,-13,1.3,7,'#2164ac')
    box(x-3,-2.7,7,1.6,'#131e55')
  }
  for(const x of [31,59,93,117,150,179]){
    box(x,-2.2,5.5,1.5,'#102154')
    box(x,-2.2,3,.5,'#b1e5ff')
  }
  // Small, high-contrast lamp strips are visible even when played at half size.
  box(2,-6,6,1.5,'#f4ffff'); box(4,-6,4,.5,'#fff1b6')
  box(205,-6,4,1.5,'#ff6b71'); box(206,-6,2,.75,'#ffefcf')
  glow(5,-5,10,'#57eaff',.55); glow(5,-5,5,'#ffffeb',.5)
  glow(207,-5,5,'#ff5976',.33)
}

function layer(x,y,w,h,draw,soft=false) {
  let cv=createCanvas(w*2,h*2)
  const c=cv.getContext('2d')
  c.scale(2,2); c.translate(-x,-y); draw(c)
  if(soft) {
    const baked=createCanvas(w*2,h*2), b=baked.getContext('2d')
    b.filter='blur(0.84px)'
    b.drawImage(cv,0,0); cv=baked
  }
  return ctx=>ctx.drawImage(cv,x,y,w,h)
}
let station, incoming, outgoing
module.exports=function skyrail(c,t) {
  if(!station){
    station=layer(867,130,387,86,streets,true)
    incoming=layer(-10,-23,230,30,c=>carriage(c,false))
    outgoing=layer(-10,-23,230,30,c=>carriage(c,true))
  }
  c.save()
  c.imageSmoothingEnabled=true
  station(c)
  const {box,glow}=brushes(c)
  const east=t>=23.6
  const u=east?(t-23.60)/3.28:(t-19.70)/3.64
  const active=(t>=19.38&&t<23.42)||(t>=23.53&&t<=26.94)
  box(897,182,3,5,'#102552')
  const signal=active?'#7cffee':'#ff986a'
  box(898,183,1,2,signal)
  glow(898.5,184,4,signal,.42)
  if(u>=0&&u<=1) {
    c.beginPath(); c.rect(left+1,130,right-left-1,79); c.clip()
    const nose=east?left+(right-left+length)*u:right-(right-left+length)*u
    c.translate(nose,track(nose))
    c.transform(1,-grade,0,1,0,0)
    if(east) c.scale(-1,1)
    c.save()
    c.globalCompositeOperation='lighter'
    const beam=c.createLinearGradient(-28,0,2,0)
    beam.addColorStop(0,'#4dcaff00'); beam.addColorStop(1,'#cbfaff92')
    const p=brushes(c)
    p.poly(beam,-28,-6,4,-6,4,-4,-28,0)
    c.restore()
    ;(east?outgoing:incoming)(c)
    const sparkle=(t*86)%256-20
    if(sparkle>15&&sparkle<193)glow(sparkle,-16,5,'#cbffff',.43)
    glow(2,-2,7,'#75deff',.31)
    c.restore()
    return
  }
  c.restore()
}
