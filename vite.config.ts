import { defineConfig } from 'vite';

// The speech-to-text library ships its own worker files, so Vite should not pre-bundle it.
export default defineConfig({
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
});
