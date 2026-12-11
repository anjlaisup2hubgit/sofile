import { pipeline } from '@huggingface/transformers';
import { readSpeechAudio } from './readSpeechAudio';
import type { Cue } from './subtitleText';

// Runs in the background (a "worker") so the page stays responsive while listening to the video.
// It receives a video file and sends back progress messages, then the finished subtitle lines.
self.onmessage = async (event: MessageEvent<File>) => {
  try {
    const hasGpu = 'gpu' in navigator && (await (navigator as any).gpu.requestAdapter()) !== null;
    self.postMessage({ type: 'status', text: 'Downloading the speech model (first time only)…' });
    const listen: any = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {
      device: hasGpu ? 'webgpu' : 'wasm',
      dtype: hasGpu ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
    });

    const cues: Cue[] = [];
    for await (const piece of readSpeechAudio(event.data)) {
      self.postMessage({ type: 'progress', fraction: piece.start / piece.duration });
      const pieceEnd = piece.start + piece.audio.length / 16000;
      const result = await listen(piece.audio, { return_timestamps: true });
      for (const chunk of result.chunks ?? []) {
        const [from, to] = chunk.timestamp;
        const text = chunk.text.trim();
        if (!text) continue;
        cues.push({ start: piece.start + from, end: to === null ? pieceEnd : Math.min(piece.start + to, pieceEnd), text });
      }
    }
    self.postMessage({ type: 'done', cues });
  } catch (err) {
    self.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
