'use strict';

// GIF89a writer for full, opaque index buffers with a common 255-color palette.
const TRANSPARENT = 255, CLEAR = 256, END = 257, FIRST = 258;
const LE = value => [value & 255, (value >>> 8) & 255];

class Lzw {
  constructor() {
    // (prefix, suffix) is a 20-bit key. Only clear keys that were written.
    this.dict = new Uint16Array(1 << 20);
    this.written = new Uint32Array(4096);
  }

  pack(src) {
    const dict = this.dict, written = this.written;
    const raw = Buffer.allocUnsafe(2 * src.length + 16);
    let bits = 9, next = FIRST, pos = 0, bucket = 0, fill = 0;
    function emit(code) {
      bucket |= code << fill;
      fill += bits;
      while (fill >= 8) {
        raw[pos++] = bucket & 255;
        bucket >>>= 8;
        fill -= 8;
      }
    }
    function reset() {
      for (let i = FIRST; i < next; i++) dict[written[i]] = 0;
      next = FIRST;
      bits = 9;
    }
    emit(CLEAR);
    let prefix = src[0];
    for (let i = 1; i < src.length; i++) {
      const suffix = src[i], key = (prefix << 8) | suffix;
      const found = dict[key];
      if (found) {
        prefix = found;
        continue;
      }
      emit(prefix);
      // The decoder builds one entry later. Widen after sending this code.
      if (next === (1 << bits) && bits < 12) bits++;
      if (next < 4096) {
        written[next] = key;
        dict[key] = next++;
      } else {
        emit(CLEAR);
        reset();
      }
      prefix = suffix;
    }
    emit(prefix);
    if (next === (1 << bits) && bits < 12) bits++;
    emit(END);
    if (fill) raw[pos++] = bucket & 255;
    reset();
    const data = Buffer.allocUnsafe(pos + Math.ceil(pos / 255) + 2);
    let out = 0;
    data[out++] = 8;
    for (let start = 0; start < pos; start += 255) {
      const n = Math.min(255, pos - start);
      data[out++] = n;
      raw.copy(data, out, start, start + n);
      out += n;
    }
    data[out++] = 0;
    return data;
  }
}

module.exports = class GifEncoder {
  constructor(width, height, palette) {
    if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 65535))
      throw new RangeError('Invalid GIF dimensions');
    if (!(palette instanceof Uint8Array) || palette.length !== 768)
      throw new TypeError('Global palette must contain 768 RGB bytes');
    this.w = width;
    this.h = height;
    this.lzw = new Lzw();
    this.prev = null;
    this.parts = [
      Buffer.from('GIF89a', 'ascii'),
      Buffer.from([...LE(width), ...LE(height), 0xf7, 0, 0]),
      Buffer.from(palette),
      Buffer.from([0x21, 0xff, 0x0b]),
      Buffer.from('NETSCAPE2.0', 'ascii'),
      Buffer.from([3, 1, 0, 0, 0])
    ];
  }

  add(frame, delay) {
    const { w, h, prev } = this;
    if (!(frame instanceof Uint8Array) || frame.length !== w * h || frame.includes(TRANSPARENT))
      throw new TypeError('Provide a full Uint8Array of indices 0..254');
    if (!Number.isInteger(delay) || delay < 0 || delay > 65535)
      throw new RangeError('GIF delay must be an integer in centiseconds (0..65535)');
    let x = 0, y = 0, width = w, height = h, data, transparent = false;
    if (!prev) {
      data = this.lzw.pack(frame);
      this.prev = new Uint8Array(frame);
    } else {
      x = w; y = h;
      let right = -1, bottom = -1, count = 0;
      for (let j = 0, i = 0; j < h; j++) {
        for (let k = 0; k < w; k++, i++) {
          if (frame[i] === prev[i]) continue;
          if (k < x) x = k;
          if (k > right) right = k;
          if (j < y) y = j;
          bottom = j;
          count++;
        }
      }
      transparent = true;
      if (count === 0) {
        x = y = 0;
        width = height = 1;
        data = this.lzw.pack(Uint8Array.of(TRANSPARENT));
      } else {
        width = right - x + 1;
        height = bottom - y + 1;
        const area = width * height, delta = new Uint8Array(area);
        for (let j = y, k = 0; j <= bottom; j++) {
          const end = j * w + right;
          for (let i = j * w + x; i <= end; i++)
            delta[k++] = frame[i] === prev[i] ? TRANSPARENT : frame[i];
        }
        data = this.lzw.pack(delta);
        if (count === area) transparent = false;
        else if (count > area / 4) {
          // On dense changes the original runs sometimes compress better.
          for (let j = y; j <= bottom; j++)
            delta.set(frame.subarray(j * w + x, j * w + right + 1), (j - y) * width);
          const opaque = this.lzw.pack(delta);
          if (opaque.length < data.length) {
            data = opaque;
            transparent = false;
          }
        }
      }
      prev.set(frame);
    }
    this.parts.push(Buffer.from([
      0x21, 0xf9, 4, 4 | Number(transparent), ...LE(delay), TRANSPARENT, 0,
      0x2c, ...LE(x), ...LE(y), ...LE(width), ...LE(height), 0
    ]), data);
    return this;
  }

  finish() {
    if (!this.prev) throw new Error('GIF requires at least one frame');
    return Buffer.concat([...this.parts, Buffer.from([0x3b])]);
  }
};
