import { PDFDocument } from 'pdf-lib';

// Joins several PDFs into one, in the order they were chosen.
export async function mergePdfs(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  return new Blob([(await merged.save()) as BlobPart], { type: 'application/pdf' });
}
