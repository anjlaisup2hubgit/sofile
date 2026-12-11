export type Cue = { start: number; end: number; text: string };

// Video files store subtitles as WebVTT, which is almost the same as the common .srt format.
export function srtToVtt(srt: string): string {
  if (srt.trimStart().startsWith('WEBVTT')) return srt;
  // SRT writes times as 00:01:02,500 — WebVTT uses a dot: 00:01:02.500
  const body = srt.replace(/\r/g, '').replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2');
  return `WEBVTT\n\n${body.trim()}\n`;
}

// Turns a list of timed lines into WebVTT text.
export function cuesToVtt(cues: Cue[]): string {
  const blocks = cues.map((c) => `${clock(c.start)} --> ${clock(c.end)}\n${c.text.trim()}`);
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
}

// 3725.5 seconds -> "01:02:05.500"
function clock(seconds: number): string {
  const ms = Math.round(seconds * 1000);
  const pad = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
}
