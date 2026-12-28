'use strict';

// Local T-03 v1 canvas pipeline. The palette uses the same fixed sample
// times as the planning film, independently of the current calendar.
const {createCanvas, GlobalFonts} = require('@napi-rs/canvas');
const {W, H, T, init, paint} = require('./max-film.cjs');
const {still} = require('./max-time.cjs');
const Quant = require('./quant.cjs');
const GifEncoder = require('./encode.cjs');

async function render() {
  if (process.versions.node !== '24.22.3' ||
      require('@napi-rs/canvas/package.json').version !== '0.1.100' ||
      !GlobalFonts.has('Malgun Gothic')) {
    throw Error('Unexpected canvas runtime or font');
  }
  const art = await init();
  const page = createCanvas(W, H);
  paint(page.getContext('2d'), art, still);
  const png = page.toBuffer('image/png');
  const source = createCanvas(W, H);
  const ctx = source.getContext('2d');
  const w = 680, h = Math.round(w * H / W);
  const target = createCanvas(w, h).getContext('2d');
  target.imageSmoothingEnabled = true;
  target.imageSmoothingQuality = 'medium';
  function frame(t) {
    paint(ctx, art, t);
    target.drawImage(source, 0, 0, w, h);
    return target.getImageData(0, 0, w, h).data;
  }
  const palette = new Quant(w, h);
  for (const t of [0, 2.8, 4.4, 6.9, 8.65, 9.9, 11.87, 14.2, 16.49, 19.4,
                   20.9, 22.7, 23.4, 24.87, 25.98, 26.86, 27.13]) {
    palette.learn(frame(t));
  }
  const encoder = new GifEncoder(w, h, palette.finish());
  for (let i = 0; i < T * 12.5; i++) encoder.add(palette.map(frame(i / 12.5)), 8);
  const gif = encoder.finish();
  const length = Buffer.alloc(4);
  length.writeUInt32LE(gif.length);
  process.stdout.write(Buffer.concat([length, gif, png]));
}

render().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
