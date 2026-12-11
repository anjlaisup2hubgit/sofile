import { PDFDocument } from 'pdf-lib';
import { convertImage } from './convertImage';

// Puts each picture on its own PDF page, sized to fit the picture.
export async function imagesToPdf(files: File[]): Promise<Blob> {
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const isJpg = file.type === 'image/jpeg';
    // The PDF library only reads JPG and PNG, so other formats are turned into PNG first.
    const data = isJpg || file.type === 'image/png' ? file : await convertImage(file, 'image/png');
    const bytes = await data.arrayBuffer();
    const image = isJpg ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
    const page = pdf.addPage([image.width, image.height]);
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  return new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' });
}
