import { createFileDrop } from '../components/FileDrop';
import { createSettings, createField, createSelect } from '../components/Settings';
import { createStatusBox } from '../components/StatusBox';
import { acceptedTypes, conversionsFor, type Conversion } from '../tools/conversionList';

// Screen for changing a file from one type to another.
export function renderConvertPage(): HTMLElement {
  const page = document.createElement('main');
  page.className = 'page';
  page.innerHTML = `<h1>File Converter</h1><p class="lead">Change images, documents and spreadsheets to another type.</p>`;

  let files: File[] = [];
  let choices: Conversion[] = [];
  const status = createStatusBox();
  const settingsSlot = document.createElement('div');
  const button = document.createElement('button');
  button.className = 'btn';
  button.textContent = 'Convert Now!';
  button.disabled = true;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button);

  const select = createSelect([]);
  const settings = createSettings('Output', [createField('Convert to', select)]);

  const drop = createFileDrop({
    accept: acceptedTypes,
    multiple: true,
    hint: 'images, PDF, DOCX, XLSX, CSV, JSON, MD',
    onFiles(picked) {
      files = picked;
      choices = conversionsFor(files);
      status.clear();
      select.replaceChildren(...choices.map((c, i) => new Option(c.label, String(i))));
      settingsSlot.replaceChildren(choices.length ? settings : '');
      button.disabled = choices.length === 0;
      if (!choices.length) status.error(new Error('This file type cannot be converted yet.'));
    },
  });

  button.onclick = async () => {
    button.disabled = true;
    status.progress('Converting…');
    try {
      const outputs = await choices[Number(select.value)].run(files);
      status.clear();
      outputs.forEach((o) => status.result(o.blob, o.name));
    } catch (err) {
      status.error(err);
    }
    button.disabled = false;
  };

  page.append(drop, settingsSlot, actions, status.element);
  return page;
}
