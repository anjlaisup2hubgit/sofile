import { createFileDrop } from '../components/FileDrop';
import { createSettings, createField, createSelect } from '../components/Settings';
import { createSizeTarget } from '../components/SizeTarget';
import { createStatusBox } from '../components/StatusBox';
import { compressImage } from '../tools/compressImage';
import { compressPdf } from '../tools/compressPdf';
import { zipFiles } from '../tools/zipFiles';
import { renameExtension } from '../tools/renameExtension';

// Screen for making images and PDFs smaller, or zipping files together.
export function renderCompressPage(): HTMLElement {
  const page = document.createElement('main');
  page.className = 'page';
  page.innerHTML = `<h1>File Compressor</h1><p class="lead">Make files smaller. For videos, use the <a href="#video">Video</a> tool.</p>`;

  const kind = createSelect([
    { value: 'image', label: 'Images (JPG, PNG, WEBP)' },
    { value: 'pdf', label: 'PDF' },
    { value: 'zip', label: 'Any files → one ZIP' },
  ]);
  const size = createSizeTarget(60);
  const sizeFields = document.createElement('div');
  sizeFields.append(...size.fields);
  const settings = createSettings('Compression settings', [
    createField('What are you compressing?', kind, 'Pick ZIP to pack any kind of file into one smaller file.'),
    sizeFields,
  ]);

  let files: File[] = [];
  const status = createStatusBox();
  const button = document.createElement('button');
  button.className = 'btn';
  button.textContent = 'Compress Now!';
  button.disabled = true;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button);

  const drop = createFileDrop({
    multiple: true,
    hint: 'images, PDFs or any files to zip',
    onFiles(picked) {
      files = picked;
      status.clear();
      button.disabled = false;
      // Guess the right choice from the first file.
      const first = picked[0];
      kind.value = first.type.startsWith('image/') ? 'image' : first.type === 'application/pdf' ? 'pdf' : 'zip';
      kind.dispatchEvent(new Event('change'));
    },
  });

  // Only images use the target size; PDF and ZIP shrink as much as they can.
  kind.onchange = () => sizeFields.classList.toggle('hidden', kind.value !== 'image');

  button.onclick = async () => {
    button.disabled = true;
    status.progress('Compressing…', 0);
    try {
      if (kind.value === 'zip') {
        const total = files.reduce((sum, f) => sum + f.size, 0);
        const blob = await zipFiles(files);
        status.clear();
        status.result(blob, files.length === 1 ? renameExtension(files[0].name, 'zip') : 'files.zip', total);
      } else {
        const results = [];
        for (const [i, file] of files.entries()) {
          status.progress(`Compressing ${i + 1} of ${files.length}…`, i / files.length);
          const blob = kind.value === 'pdf' ? await compressPdf(file) : await compressImage(file, size.targetBytes(file.size));
          const ext = blob.type.split('/')[1].replace('jpeg', 'jpg');
          results.push({ blob, name: renameExtension(file.name, ext), was: file.size });
        }
        status.clear();
        results.forEach((r) => status.result(r.blob, r.name, r.was));
      }
    } catch (err) {
      status.error(err);
    }
    button.disabled = false;
  };

  page.append(drop, settings, actions, status.element);
  return page;
}
