import { Input, BlobSource, ALL_FORMATS, AudioSampleSink } from 'mediabunny';

const SPEECH_RATE = 16000; // the speech model listens at 16,000 samples per second
const WINDOW_SECONDS = 30; // the model handles 30 seconds at a time

export type SpeechWindow = { start: number; audio: Float32Array; duration: number };

// Reads a video's sound in 30-second pieces, mixed to one channel at 16 kHz.
// Pieces are handed out one by one, so even a 3-hour video never sits in memory all at once.
export async function* readSpeechAudio(file: File): AsyncGenerator<SpeechWindow> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error('This video has no sound to make subtitles from.');
  const duration = await input.computeDuration();

  let pending: Float32Array[] = [];
  let pendingFrames = 0;
  let windowStart = 0;
  let rate = track.sampleRate;

  for await (const sample of new AudioSampleSink(track).samples()) {
    rate = sample.sampleRate;
    if (pendingFrames === 0) windowStart = sample.timestamp;
    pending.push(toMono(sample));
    pendingFrames += sample.numberOfFrames;
    sample.close();

    if (pendingFrames >= rate * WINDOW_SECONDS) {
      yield { start: windowStart, audio: downsample(join(pending, pendingFrames), rate), duration };
      pending = [];
      pendingFrames = 0;
    }
  }
  if (pendingFrames > 0) yield { start: windowStart, audio: downsample(join(pending, pendingFrames), rate), duration };
}

function toMono(sample: { numberOfFrames: number; numberOfChannels: number; copyTo: Function }): Float32Array {
  const mono = new Float32Array(sample.numberOfFrames);
  const channel = new Float32Array(sample.numberOfFrames);
  for (let c = 0; c < sample.numberOfChannels; c++) {
    sample.copyTo(channel, { planeIndex: c, format: 'f32-planar' });
    for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / sample.numberOfChannels;
  }
  return mono;
}

function join(parts: Float32Array[], length: number): Float32Array {
  const all = new Float32Array(length);
  let offset = 0;
  for (const part of parts) {
    all.set(part, offset);
    offset += part.length;
  }
  return all;
}

// Lowers the sample rate by averaging neighboring values.
function downsample(audio: Float32Array, rate: number): Float32Array {
  if (rate === SPEECH_RATE) return audio;
  const ratio = rate / SPEECH_RATE;
  const out = new Float32Array(Math.floor(audio.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * ratio);
    const to = Math.max(from + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = from; j < to; j++) sum += audio[j];
    out[i] = sum / (to - from);
  }
  return out;
}
