// A white card with a gray title bar, holding form fields.
export function createSettings(title: string, fields: HTMLElement[]): HTMLElement {
  const card = document.createElement('section');
  card.className = 'settings';
  card.innerHTML = `<div class="settings-head">⚙ ${title}</div><div class="settings-body"></div>`;
  card.querySelector('.settings-body')!.append(...fields);
  return card;
}

// One labeled setting with gray help text under it.
export function createField(label: string, control: HTMLElement, help = ''): HTMLElement {
  const field = document.createElement('div');
  field.className = 'field';
  const title = document.createElement('label');
  title.textContent = label;
  field.append(title, control);
  if (help) {
    const note = document.createElement('div');
    note.className = 'help';
    note.textContent = help;
    field.append(note);
  }
  return field;
}

// A dropdown list built from value/label pairs.
export function createSelect(options: { value: string; label: string }[]): HTMLSelectElement {
  const select = document.createElement('select');
  for (const o of options) select.add(new Option(o.label, o.value));
  return select;
}
