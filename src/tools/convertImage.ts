// Redraws a picture and saves it in another image format (PNG, JPG or WEBP).
// quality goes from 0 (smallest file) to 1 (best picture); PNG ignores it.
export async function convertImage(file: Blob, type: string, quality = 0.92): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = picture.width;
  canvas.height = picture.height;
  const ctx = canvas.getContext('2d')!;
  // JPG has no see-through areas, so paint a white background first.
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(picture, 0, 0);
  picture.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This browser cannot make that image type.'))), type, quality),
  );
}
