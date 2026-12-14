import { PDFDocument } from 'pdf-lib';

// Re-saves a PDF in a tighter layout. This removes waste but does not change pictures inside,
// so PDFs that are mostly photos shrink only a little.
export async function compressPdf(file: File): Promise<Blob> {
  const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  pdf.setProducer('50files');
  pdf.setCreator('50files');
  const bytes = await pdf.save({ useObjectStreams: true });
  // If re-saving did not help, hand back the original.
  return bytes.length < file.size ? new Blob([bytes as BlobPart], { type: 'application/pdf' }) : file;
}
