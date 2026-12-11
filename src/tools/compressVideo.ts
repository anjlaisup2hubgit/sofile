import {
  Input, Output, Conversion, BlobSource, BufferTarget, StreamTarget, Mp4OutputFormat, ALL_FORMATS,
  Quality, TextSubtitleSource, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec,
} from 'mediabunny';

type Options = {
  targetBytes: number;
  subtitles: string | null; // WebVTT text, or null for none
  saveTo: FileSystemWritableFileStream | null; // write straight to disk, or null to keep in memory
  onProgress: (fraction: number) => void;
};

// Re-encodes a video so the result is about targetBytes, and can add a subtitle track
// that viewers can switch on or off. Returns the file, or null if it was saved straight to disk.
export async function compressVideo(file: File, { targetBytes, subtitles, saveTo, onProgress }: Options): Promise<Blob | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const duration = await input.computeDuration();
  const video = await input.getPrimaryVideoTrack();
  if (!video || duration <= 0) throw new Error('No video found in this file.');

  // Share the size budget: sound gets a small part, the picture gets the rest.
  const bitsPerSecond = (targetBytes * 8) / duration;
  const audioBitrate = Math.round(Math.min(128_000, Math.max(32_000, bitsPerSecond * 0.1)));
  const videoBitrate = Math.round(Math.max(50_000, bitsPerSecond * 0.96 - audioBitrate)); // ~4% kept for file overhead

  // A tiny budget spread over a big picture looks blocky and overshoots the size,
  // so the picture is made smaller until each pixel gets enough data.
  const pixelsPerSecond = video.displayWidth * video.displayHeight * 30;
  const scale = Math.min(1, Math.sqrt(videoBitrate / (0.04 * pixelsPerSecond)));
  const height = Math.max(240, Math.round((video.displayHeight * scale) / 2) * 2);
  const resize = height < video.displayHeight ? { height } : {};

  const format = new Mp4OutputFormat();
  const videoCodec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], {
    width: Math.round((video.displayWidth * Math.min(1, height / video.displayHeight)) / 2) * 2,
    height: Math.min(height, video.displayHeight),
    quality: new Quality({ bitrate: videoBitrate }),
  });
  if (!videoCodec) throw new Error('This browser cannot make videos. Try Chrome or Edge.');
  const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus']);

  const target = saveTo ? new StreamTarget(saveTo, { chunked: true }) : new BufferTarget();
  const output = new Output({ format, target });

  let subtitleSource: TextSubtitleSource | null = null;
  if (subtitles) {
    subtitleSource = new TextSubtitleSource('webvtt');
    output.addSubtitleTrack(subtitleSource, { name: 'Subtitles' });
  }

  const conversion = await Conversion.init({
    input, output, tracks: 'primary', composable: true, copy: false, showWarnings: false,
    video: { ...resize, codec: videoCodec, quality: new Quality({ bitrate: videoBitrate }) },
    audio: audioCodec ? { codec: audioCodec, quality: new Quality({ bitrate: audioBitrate }) } : { discard: true },
  });
  if (!conversion.isValid) throw new Error('This video type cannot be compressed in the browser.');
  conversion.onProgress = onProgress;

  await output.start();
  const addSubtitles = async () => {
    if (!subtitleSource || !subtitles) return;
    await subtitleSource.add(subtitles);
    subtitleSource.close();
  };
  await Promise.all([conversion.execute(), addSubtitles()]);
  await output.finalize();

  if (target instanceof BufferTarget) return new Blob([target.buffer!], { type: 'video/mp4' });
  return null;
}
