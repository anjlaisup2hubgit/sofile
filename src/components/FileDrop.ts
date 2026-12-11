import { formatSize } from '../tools/formatSize';

type Options = {
  accept?: string;
  multiple?: boolean;
  hint: string;
  onFiles: (files: File[]) => void;
};

// A box you can click or drop files onto. It lists the chosen files under it.
export function createFileDrop({ accept = '', multiple = false, hint, onFiles }: Options): HTMLElement {
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <label class="drop">
      <span class="btn">Choose ${multiple ? 'Files' : 'File'}</span>
      <small>or drop ${multiple ? 'them' : 'it'} here · ${hint}</small>
      <input type="file" hidden ${multiple ? 'multiple' : ''} accept="${accept}" />
    </label>
    <ul class="file-list"></ul>`;

  const box = wrap.querySelector<HTMLLabelElement>('.drop')!;
  const input = wrap.querySelector<HTMLInputElement>('input')!;
  const list = wrap.querySelector<HTMLUListElement>('.file-list')!;

  function choose(files: File[]) {
    if (files.length === 0) return;
    const picked = multiple ? files : files.slice(0, 1);
    list.innerHTML = picked
      .map((f) => `<li><span>${escapeText(f.name)}</span><span>${formatSize(f.size)}</span></li>`)
      .join('');
    onFiles(picked);
  }

  input.addEventListener('change', () => choose([...(input.files ?? [])]));
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', (e) => {
    e.preventDefault();
    box.classList.remove('over');
    choose([...(e.dataTransfer?.files ?? [])]);
  });
  return wrap;
}

function escapeText(text: string): string {
  const span = document.createElement('span');
  span.textContent = text;
  return span.innerHTML;
}
