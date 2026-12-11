// Shrinks a picture until it is about the target size.
// It first lowers the quality; if that is not enough, it also makes the picture smaller.
export async function compressImage(file: File, targetBytes: number): Promise<Blob> {
  // WEBP stays WEBP; everything else becomes JPG, which compresses photos well.
  const type = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const picture = await createImageBitmap(file);
  let scale = 1;
  let best: Blob | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const canvas = draw(picture, scale, type);
    best = await bestQualityUnder(canvas, type, targetBytes);
    if (best.size <= targetBytes) break;
    // Still too big at the lowest quality: make the picture smaller and try again.
    scale *= Math.max(0.3, Math.sqrt(targetBytes / best.size) * 0.95);
  }
  picture.close();
  // Never hand back something bigger than what the user started with.
  return best!.size < file.size ? best! : file;
}

function draw(picture: ImageBitmap, scale: number, type: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const ctx = canvas.getContext('2d')!;
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Tries qualities between low and high and keeps the best one that fits.
async function bestQualityUnder(canvas: HTMLCanvasElement, type: string, targetBytes: number): Promise<Blob> {
  let low = 0.05;
  let high = 0.95;
  let fitting: Blob | null = null;
  let smallest = await toBlob(canvas, type, low);
  if (smallest.size > targetBytes) return smallest;

  for (let step = 0; step < 7; step++) {
    const middle = (low + high) / 2;
    const blob = await toBlob(canvas, type, middle);
    if (blob.size <= targetBytes) {
      fitting = blob;
      low = middle;
    } else {
      high = middle;
    }
  }
  return fitting ?? smallest;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not compress this image.'))), type, quality),
  );
}
