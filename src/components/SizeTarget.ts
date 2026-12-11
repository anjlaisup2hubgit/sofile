import { createField } from './Settings';

// Lets the user type how big the result should be, in MB.
export function createSizeTarget(startMb: number) {
  const number = document.createElement('input');
  number.type = 'number';
  number.min = '0.01';
  number.step = 'any';
  number.value = String(startMb);

  return {
    fields: [createField('Target size (MB)', number, help)],
    // The chosen size in bytes (1 MB = 1024 × 1024 bytes).
    targetBytes(): number {
      return Math.max(0.01, Number(number.value) || 0) * 1024 * 1024;
    },
  };
}

const help = 'The result will be about this size. Very small sizes make the picture blurrier.';
