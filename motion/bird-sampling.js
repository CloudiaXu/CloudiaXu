// The reference has deliberately disconnected feather stars. Connectivity is
// not an anatomy mask: keeping only its largest component amputates the wings.
const outline = [
  [405, 174], [488, 169], [552, 178], [585, 209], [628, 150],
  [715, 65], [773, 57], [774, 143], [740, 193], [886, 137],
  [886, 303], [816, 354], [752, 368], [824, 456], [739, 440],
  [660, 404], [560, 387], [524, 350], [508, 280], [495, 225],
  [471, 197], [405, 186],
];

export function insideBird(x, y) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export async function sampleBird(options) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  const loaded = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error(`Unable to load bird: ${options.imagePath}`));
  });
  image.src = options.imagePath;
  await loaded;
  const { crop, count, worldWidth, centerX, centerY } = options;
  const canvas = document.createElement('canvas');
  canvas.width = crop.w; canvas.height = crop.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
  const { data } = ctx.getImageData(0, 0, crop.w, crop.h);
  const pixels = [];
  for (let y = 0; y < crop.h; y += 2) {
    for (let x = 0; x < crop.w; x += 2) {
      const k = (y * crop.w + x) * 4;
      const brightness = (data[k] + data[k + 1] + data[k + 2]) / 765;
      if (brightness > .16 && insideBird(x + crop.x, y + crop.y)) pixels.push({ x, y, brightness });
    }
  }
  if (!pixels.length) throw new Error('Bird outline contained no visible pixels');
  // Stable, evenly distributed selection keeps wing coverage on small screens.
  let seed = 7481;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  for (let j = pixels.length - 1; j > 0; j--) {
    const k = Math.floor(random() * (j + 1));
    [pixels[j], pixels[k]] = [pixels[k], pixels[j]];
  }
  const positions = new Float32Array(count * 3), brightness = new Float32Array(count);
  for (let j = 0; j < count; j++) {
    const p = pixels[j % pixels.length];
    positions[j * 3] = (p.x / crop.w - .5) * worldWidth + centerX;
    positions[j * 3 + 1] = (.5 - p.y / crop.h) * worldWidth * crop.h / crop.w + centerY;
    positions[j * 3 + 2] = (random() - .5) * options.zJitter;
    brightness[j] = p.brightness;
  }
  return { positions, brightness };
}
