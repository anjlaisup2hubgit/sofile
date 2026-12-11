import { cuesToVtt } from './subtitleText';

// Listens to a video's speech and writes subtitles for it (as WebVTT text).
// The model (about 80–200 MB) downloads once, then the browser keeps it.
export function autoSubtitles(file: File, onProgress: (text: string, fraction?: number) => void): Promise<string> {
  const worker = new Worker(new URL('./speechWorker.ts', import.meta.url), { type: 'module' });
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === 'status') onProgress(data.text);
      if (data.type === 'progress') onProgress('Making subtitles from speech…', data.fraction);
      if (data.type === 'done') {
        worker.terminate();
        resolve(cuesToVtt(data.cues));
      }
      if (data.type === 'error') {
        worker.terminate();
        reject(new Error(data.message));
      }
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(new Error(e.message || 'The speech worker stopped.'));
    };
    worker.postMessage(file);
  });
}
