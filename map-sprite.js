// Convert a local picture to a fixed-size pixel grid. The original file stays on the device.
(() => {
  const size = 32;
  function canvas() {
    const el = document.createElement('canvas');
    el.width = el.height = size;
    return el;
  }
  async function read(file) {
    if (!file || !['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) {
      throw new Error('Choose a PNG, JPG or WebP image up to 4 MB.');
    }
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) throw new Error('Could not open that picture. Try a different one.');
    try {
      const ctx = canvas().getContext('2d');
      const scale = size / Math.max(bitmap.width, bitmap.height);
      const w = bitmap.width * scale, h = bitmap.height * scale;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, (size-w)/2, (size-h)/2, w, h);
      const pixels = ctx.getImageData(0,0,size,size).data;
      if (!pixels.some((v,i) => i%4 === 3 && v)) throw new Error('The picture is blank. Choose a visible icon.');
      return btoa(String.fromCharCode(...pixels));
    } finally { bitmap.close(); }
  }
  function image(encoded) {
    const el = canvas(), ctx = el.getContext('2d');
    const bytes = Uint8ClampedArray.from(atob(encoded), ch => ch.charCodeAt(0));
    ctx.putImageData(new ImageData(bytes,size,size),0,0);
    const img = document.createElement('img');
    img.src = el.toDataURL('image/png');
    img.width = img.height = 48;
    img.alt = '';
    img.className = 'map-art-icon';
    return img;
  }
  window.ReadyMapSprite = Object.freeze({read,image});
})();
