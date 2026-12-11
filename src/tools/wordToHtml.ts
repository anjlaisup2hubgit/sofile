// @ts-expect-error the browser build of mammoth has no type file
import mammoth from 'mammoth/mammoth.browser.js';

// Reads a Word (.docx) file and returns it as a web page, or as plain text.
export async function wordToHtml(file: File, asText: boolean): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  if (asText) {
    const { value } = await mammoth.extractRawText({ arrayBuffer });
    return new Blob([value], { type: 'text/plain' });
  }
  const { value } = await mammoth.convertToHtml({ arrayBuffer });
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${file.name}</title></head><body>${value}</body></html>`;
  return new Blob([page], { type: 'text/html' });
}
