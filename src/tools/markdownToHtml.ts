import { marked } from 'marked';

// Turns a Markdown (.md) file into a web page.
export async function markdownToHtml(file: File): Promise<Blob> {
  const body = await marked.parse(await file.text());
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${file.name}</title></head><body>${body}</body></html>`;
  return new Blob([page], { type: 'text/html' });
}
