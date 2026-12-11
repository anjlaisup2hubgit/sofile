import { convertImage } from './convertImage';
import { imagesToPdf } from './imagesToPdf';
import { mergePdfs } from './mergePdfs';
import { wordToHtml } from './wordToHtml';
import { markdownToHtml } from './markdownToHtml';
import { convertSheet } from './convertSheet';
import { renameExtension } from './renameExtension';

export type Output = { blob: Blob; name: string };
export type Conversion = { label: string; run: (files: File[]) => Promise<Output[]> };

// File types the Convert screen accepts.
export const acceptedTypes = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.pdf,.docx,.md,.xlsx,.xls,.ods,.csv,.json';

// Gives the list of "convert to" choices for the chosen files, based on the first file's type.
export function conversionsFor(files: File[]): Conversion[] {
  const ext = files[0].name.split('.').pop()!.toLowerCase();

  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'].includes(ext)) {
    return [
      eachFile('PNG', 'png', (f) => convertImage(f, 'image/png')),
      eachFile('JPG', 'jpg', (f) => convertImage(f, 'image/jpeg')),
      eachFile('WEBP', 'webp', (f) => convertImage(f, 'image/webp')),
      { label: 'PDF (all pictures in one file)', run: async (fs) => [{ blob: await imagesToPdf(fs), name: renameExtension(fs[0].name, 'pdf') }] },
    ];
  }
  if (ext === 'pdf') {
    return [{ label: 'One merged PDF (choose 2 or more PDFs)', run: async (fs) => [{ blob: await mergePdfs(fs), name: 'merged.pdf' }] }];
  }
  if (ext === 'docx') {
    return [
      eachFile('Web page (HTML)', 'html', (f) => wordToHtml(f, false)),
      eachFile('Plain text (TXT)', 'txt', (f) => wordToHtml(f, true)),
    ];
  }
  if (ext === 'md') return [eachFile('Web page (HTML)', 'html', markdownToHtml)];
  if (['xlsx', 'xls', 'ods', 'csv', 'json'].includes(ext)) {
    const targets = [
      { label: 'Excel (XLSX)', to: 'xlsx' as const },
      { label: 'CSV', to: 'csv' as const },
      { label: 'JSON', to: 'json' as const },
    ].filter((t) => t.to !== ext);
    return targets.map((t) => eachFile(t.label, t.to, (f) => convertSheet(f, t.to)));
  }
  return [];
}

// Builds a choice that converts every chosen file on its own.
function eachFile(label: string, ext: string, convert: (file: File) => Promise<Blob>): Conversion {
  return {
    label,
    run: (files) => Promise.all(files.map(async (f) => ({ blob: await convert(f), name: renameExtension(f.name, ext) }))),
  };
}
