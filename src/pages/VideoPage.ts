import { createFileDrop } from '../components/FileDrop';
import { createSettings, createField, createSelect } from '../components/Settings';
import { createSizeTarget } from '../components/SizeTarget';
import { createStatusBox } from '../components/StatusBox';
import { askSaveLocation } from '../data/askSaveLocation';
import { compressVideo } from '../tools/compressVideo';
import { autoSubtitles } from '../tools/autoSubtitles';
import { srtToVtt } from '../tools/subtitleText';
import { renameExtension } from '../tools/renameExtension';

// Screen for making a video smaller and adding subtitles.
export function renderVideoPage(): HTMLElement {
  const page = document.createElement('main');
  page.className = 'page';
  page.innerHTML = `<h1>Video Compressor</h1><p class="lead">Keep this tab open while it runs.</p>`;

  const size = createSizeTarget(100);
  const sizeSettings = createSettings('Size', size.fields);

  const subtitleMode = createSelect([
    { value: 'none', label: 'No subtitles' },
    { value: 'upload', label: 'Upload file' },
    { value: 'auto', label: 'Auto from speech' },
  ]);
  const subtitleFile = document.createElement('input');
  subtitleFile.type = 'file';
  subtitleFile.accept = '.srt,.vtt';
  const uploadField = createField('File (.srt, .vtt)', subtitleFile);
  const subtitleSettings = createSettings('Subtitles', [
    createField('Source', subtitleMode, 'Viewers can turn them on or off. Auto adds 5–30 min per hour of video.'),
    uploadField,
  ]);
  subtitleMode.onchange = () => uploadField.classList.toggle('hidden', subtitleMode.value !== 'upload');
  subtitleMode.dispatchEvent(new Event('change'));

  let videos: File[] = [];
  const statusList = document.createElement('div');
  const button = document.createElement('button');
  button.className = 'btn';
  button.textContent = 'Compress Now!';
  button.disabled = true;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button);

  const drop = createFileDrop({
    // Listing exact types (not "video/*") may stop iPhones from converting the video first.
    accept: 'video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.mkv,.webm',
    multiple: true,
    hint: 'MP4, MOV, MKV, WEBM',
    onFiles(picked) {
      videos = picked;
      statusList.replaceChildren();
      button.disabled = false;
    },
  });

  button.onclick = async () => {
    if (subtitleMode.value === 'upload' && !subtitleFile.files?.[0]) {
      const status = createStatusBox();
      statusList.replaceChildren(status.element);
      status.error(new Error('Choose a subtitle file first.'));
      return;
    }
    button.disabled = true;
    statusList.replaceChildren();
    // Videos are done one at a time, each with its own progress box.
    for (const video of videos) {
      const status = createStatusBox();
      statusList.append(status.element);
      await compressOne(video, status, videos.length === 1);
    }
    button.disabled = false;
  };

  async function compressOne(video: File, status: ReturnType<typeof createStatusBox>, askWhereToSave: boolean) {
    const outName = renameExtension(video.name, 'mp4').replace(/\.mp4$/, '-compressed.mp4');
    try {
      // Ask where to save first (Chrome/Edge), so big videos go straight to disk.
      // The browser only allows this once per click, so several videos stay in memory instead.
      const saveTo = askWhereToSave ? await askSaveLocation(outName) : null;
      let subtitles: string | null = null;
      if (subtitleMode.value === 'upload') subtitles = srtToVtt(await subtitleFile.files![0].text());
      if (subtitleMode.value === 'auto') {
        subtitles = await autoSubtitles(video, (text, fraction) => status.progress(`Step 1 of 2: ${text}`, fraction));
      }

      const step = subtitleMode.value === 'auto' ? 'Step 2 of 2: ' : '';
      status.progress(`${step}Compressing video…`, 0);
      const targetBytes = size.targetBytes();
      const blob = await compressVideo(video, {
        targetBytes,
        subtitles,
        saveTo: saveTo?.stream ?? null,
        onProgress: (fraction) => status.progress(`${step}Compressing video…`, fraction),
      });

      status.clear();
      const finalSize = blob ? blob.size : await saveTo!.savedSize();
      if (blob) status.result(blob, outName, video.size);
      else status.saved(outName, finalSize, video.size);
      if (finalSize >= video.size) {
        status.note('Already as small as it gets. Keep your original.');
      } else if (finalSize > targetBytes * 1.15) {
        status.note('Bigger than the target due to detail or motion. Try a smaller target.');
      }
      if (subtitleMode.value === 'auto' && subtitles) {
        status.result(new Blob([subtitles], { type: 'text/vtt' }), renameExtension(video.name, 'vtt'));
      }
    } catch (err) {
      // Closing the "save as" window is not an error worth showing.
      if (err instanceof DOMException && err.name === 'AbortError') status.clear();
      else status.error(err);
    }
  }

  page.append(drop, sizeSettings, subtitleSettings, actions, statusList);
  return page;
}

