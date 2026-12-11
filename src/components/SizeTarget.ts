import { createField, createSelect } from './Settings';

// Lets the user pick how small the result should be: a % of the original or an exact size in MB.
export function createSizeTarget(startPercent = 60) {
  const mode = createSelect([
    { value: 'percent', label: 'Target a file size (Percentage)' },
    { value: 'mb', label: 'Target a file size (MB)' },
  ]);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '5';
  slider.max = '95';
  slider.value = String(startPercent);
  const number = document.createElement('input');
  number.type = 'number';
  number.min = '1';
  number.value = String(startPercent);
  const row = document.createElement('div');
  row.className = 'row';
  row.append(slider, number);

  const sizeField = createField('Target size (%)', row, percentHelp);
  const label = sizeField.querySelector('label')!;
  const help = sizeField.querySelector('.help')!;

  slider.oninput = () => (number.value = slider.value);
  number.oninput = () => (slider.value = number.value);
  mode.onchange = () => {
    const isMb = mode.value === 'mb';
    slider.classList.toggle('hidden', isMb);
    label.textContent = isMb ? 'Target size (MB)' : 'Target size (%)';
    help.textContent = isMb ? mbHelp : percentHelp;
    number.value = isMb ? '25' : slider.value;
  };

  return {
    fields: [createField('Compression method', mode), sizeField],
    // Turns the choice into a number of bytes for a given original file.
    targetBytes(originalBytes: number): number {
      const value = Math.max(0.01, Number(number.value) || 0);
      return mode.value === 'mb' ? value * 1024 * 1024 : (originalBytes * value) / 100;
    },
  };
}

const percentHelp = 'Smaller values shrink the file more. For example, a 100 MB file becomes about 25 MB at 25%.';
const mbHelp = 'The result will be about this size. Very small sizes make the picture blurrier.';
