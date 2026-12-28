'use strict';

// Keep the color transform time-invariant. A frame is never allowed to feed
// back into the palette or affect quantization of its neighbors.
const N = 255, BINS = 64 ** 3;
const wr = 0.98, wg = 1.32, wb = 0.86;
const ramp = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const limit = v => Math.max(0,Math.min(255,v));
const bin = (r,g,b) => ((r>>2)<<12) | ((g>>2)<<6) | (b>>2);

// Weighted RGB variance split with the threshold and channel chosen jointly.
function splitBox(ids,channels,weights) {
  let sw=0,sr=0,sg=0,sb=0;
  const [r,g,b]=channels;
  for (const i of ids) {
    const w=weights[i]; sw+=w; sr+=w*r[i]; sg+=w*g[i]; sb+=w*b[i];
  }
  const box={ids,mean:[sr/sw,sg/sw,sb/sw],gain:0};
  if (ids.length===1) return box;
  for (let k=0;k<3;k++) {
    const h=new Float64Array(256);
    const hr=new Float64Array(256),hg=new Float64Array(256),hb=new Float64Array(256);
    for(const i of ids){
      const p=Math.round(channels[k][i]),w=weights[i];
      h[p]+=w;hr[p]+=r[i]*w;hg[p]+=g[i]*w;hb[p]+=b[i]*w;
    }
    let u=0,ur=0,ug=0,ub=0;
    for(let p=0;p<255;p++){
      if(!h[p]) continue;
      u+=h[p]; ur+=hr[p]; ug+=hg[p]; ub+=hb[p];
      if(sw-u<1e-7) break;
      const dr=ur-sr*u/sw,dg=ug-sg*u/sw,db=ub-sb*u/sw;
      const gain=(wr*dr*dr+wg*dg*dg+wb*db*db)*sw/(u*(sw-u));
      if(gain>box.gain) { box.gain=gain;box.k=k;box.cut=p; }
    }
  }
  return box;
}

function nearest(r,g,b,centers,count) {
  let dmin=Infinity,best=0;
  for(let p=0;p<count*3;p+=3){
    const dr=r-centers[p],dg=g-centers[p+1],db=b-centers[p+2];
    const d=wr*dr*dr+wg*dg*dg+wb*db*db;
    if(d<dmin) {dmin=d;best=p;}
  }
  return best;
}

module.exports = class Quant {
  constructor(width,height) {
    this.width=width; this.height=height;
    this.hist=new Uint32Array(BINS);
    this.rgb=Array.from({length:3},()=>new Float64Array(BINS));
  }

  learn(rgba) {
    if(rgba.length!==this.width*this.height*4) throw Error('RGBA size mismatch');
    const h=this.hist,[R,G,B]=this.rgb;
    for(let i=0;i<rgba.length;i+=4) {
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2],q=bin(r,g,b);
      h[q]++; R[q]+=r; G[q]+=g; B[q]+=b;
    }
    return this;
  }

  finish() {
    if(this.palette) return this.palette;
    const hist=this.hist,[r,g,b]=this.rgb,weights=new Float64Array(BINS),ids=[];
    // Small priors preserve moving highlight and shadow detail, even if the
    // train is outside the visible area in the reference frame.
    const prior=Math.max(1, Math.round(this.width*this.height/4000));
    for (const [R,G,B] of [[255,251,226],[255,221,157],[220,49,53],[249,83,47],
      [29,27,48],[43,46,80],[250,253,255],[255,167,194],[105,216,78],[24,107,61],[81,194,211]]) {
      const q=bin(R,G,B);hist[q]+=prior;r[q]+=R*prior;g[q]+=G*prior;b[q]+=B*prior;
    }
    for(let i=0;i<BINS;i++) {
      const n=hist[i]; if(!n) continue;
      r[i]/=n;g[i]/=n;b[i]/=n;
      const sat=(Math.max(r[i],g[i],b[i])-Math.min(r[i],g[i],b[i]))/255;
      const v=(r[i]*0.3+g[i]*0.58+b[i]*0.12)/255;
      weights[i]=Math.pow(n,0.9)*(1+0.95*sat*sat+0.75*(1-v)**3);
      ids.push(i);
    }
    const boxes=[splitBox(ids,this.rgb,weights)];
    while(boxes.length<N){
      let index=0;
      for(let i=1;i<boxes.length;i++) if(boxes[i].gain>boxes[index].gain) index=i;
      const box=boxes[index];
      if(!box.gain) break;
      const a=[],c=[],channel=this.rgb[box.k];
      for(const i of box.ids) (Math.round(channel[i])<=box.cut?a:c).push(i);
      boxes[index]=splitBox(a,this.rgb,weights);
      boxes.push(splitBox(c,this.rgb,weights));
    }
    const count=this.count=boxes.length, centers=new Float64Array(count*3);
    for(let i=0;i<count;i++) centers.set(boxes[i].mean,i*3);
    for(let iteration=0;iteration<10;iteration++) {
      const mass=new Float64Array(centers.length), sums=new Float64Array(centers.length);
      for(const i of ids){
        const j=nearest(r[i],g[i],b[i],centers,count),w=weights[i];
        mass[j]+=w;sums[j]+=w*r[i];sums[j+1]+=w*g[i];sums[j+2]+=w*b[i];
      }
      let movement=0;
      for(let j=0;j<centers.length;j++){
        const m=mass[j-j%3]; if(!m) continue;
        const v=sums[j]/m;
        movement+=(v-centers[j])**2;
        centers[j]=v;
      }
      if(movement<0.04) break;
    }
    const p=this.palette=new Uint8Array(768);
    for(let j=0;j<centers.length;j++) p[j]=Math.round(centers[j]);
    this.hist=this.rgb=null;
    // Exact 24-bit RGB cache. Zero is unassigned; valid codes are 1..255.
    this.cache=new Uint8Array(1<<24);
    this.dither=Int8Array.from(ramp,x=>Math.round((x-7.5)*0.55));
    return p;
  }

  map(rgba) {
    const {width,height,cache,palette,count,dither}=this;
    if(!palette || rgba.length!==width*height*4) throw Error('Call finish first and provide full RGBA');
    const idx=new Uint8Array(width*height), sky=Math.floor(height*0.184);
    for(let y=0,k=0;y<height;y++) {
      const row=(y&3)<<2;
      for(let x=0;x<width;x++,k++){
        const off=k<<2;
        let r=rgba[off],g=rgba[off+1],b=rgba[off+2];
        // Low amplitude ordered dither only above the horizon. No temporal
        // randomness or error diffusion into adjacent parts of the scene.
        if(y<sky && r+g+b>315){
          const t=dither[row+(x&3)];
          r=limit(r+t);g=limit(g+t);b=limit(b+t);
        }
        const key=(r<<16)|(g<<8)|b;
        let value=cache[key];
        if(value===0) value=cache[key]=1+nearest(r,g,b,palette,count)/3;
        idx[k]=value-1;
      }
    }
    return idx;
  }
};
