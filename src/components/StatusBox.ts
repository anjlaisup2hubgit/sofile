import { downloadBlob } from '../data/downloadBlob';
import { formatSize } from '../tools/formatSize';

// Shows progress, errors and download buttons below a tool.
export function createStatusBox() {
  const box = document.createElement('div');
  box.className = 'status';

  return {
    element: box,

    clear() {
      box.innerHTML = '';
    },

    progress(text: string, fraction?: number) {
      const percent = fraction === undefined ? '' : ` ${Math.round(fraction * 100)}%`;
      box.innerHTML = `<div>${text}${percent}</div>` +
        (fraction === undefined ? '' : `<div class="bar"><div style="width:${fraction * 100}%"></div></div>`);
    },

    error(err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      box.innerHTML = `<div class="error">Something went wrong: ${message}</div>`;
    },

    // Adds one "Download" row. Call it once per output file.
    result(blob: Blob, name: string, originalSize?: number) {
      if (box.querySelector('.bar')) box.innerHTML = '<div>Done!</div>';
      const row = document.createElement('div');
      row.className = 'result';
      const change = originalSize ? ` (was ${formatSize(originalSize)})` : '';
      row.innerHTML = `<div><b></b><br><span>${formatSize(blob.size)}${change}</span></div>`;
      row.querySelector('b')!.textContent = name;
      const button = document.createElement('button');
      button.className = 'btn';
      button.textContent = 'Download';
      button.onclick = () => downloadBlob(blob, name);
      row.append(button);
      box.append(row);
    },

    // Adds a gray line of extra information.
    note(text: string) {
      const line = document.createElement('div');
      line.className = 'help';
      line.style.marginTop = '10px';
      line.textContent = text;
      box.append(line);
    },

    // For files that were already saved straight to disk.
    saved(name: string, size: number, originalSize: number) {
      box.innerHTML = `<div>Done! Saved <b></b> — ${formatSize(size)} (was ${formatSize(originalSize)})</div>`;
      box.querySelector('b')!.textContent = name;
    },
  };
}
