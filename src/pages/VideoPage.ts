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
  page.innerHTML = `<h1>Video Compressor</h1><p class="lead">Shrink a video to the size you want. Long videos work too — keep this tab open while it runs.</p>`;

  const size = createSizeTarget(60);
  const sizeSettings = createSettings('Video size', size.fields);

  const subtitleMode = createSelect([
    { value: 'none', label: 'No subtitles' },
    { value: 'upload', label: 'Upload my own' },
    { value: 'auto', label: 'Make them automatically from speech' },
  ]);
  const subtitleFile = document.createElement('input');
  subtitleFile.type = 'file';
  subtitleFile.accept = '.srt,.vtt';
  const uploadField = createField('Subtitle file', subtitleFile, 'Choose a .srt or .vtt file.');
  const subtitleSettings = createSettings('Subtitle settings', [
    createField('Add subtitles', subtitleMode,
      'Subtitles are added as a track viewers can turn on or off. Automatic subtitles take extra time: about 5–30 minutes per hour of video, depending on your computer.'),
    uploadField,
  ]);
  subtitleMode.onchange = () => uploadField.classList.toggle('hidden', subtitleMode.value !== 'upload');
  subtitleMode.dispatchEvent(new Event('change'));

  let video: File | null = null;
  const status = createStatusBox();
  const button = document.createElement('button');
  button.className = 'btn';
  button.textContent = 'Compress Now!';
  button.disabled = true;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button);

  const drop = createFileDrop({
    accept: 'video/*,.mkv,.mov',
    hint: 'MP4, MOV, MKV, WEBM',
    onFiles(picked) {
      video = picked[0];
      status.clear();
      button.disabled = false;
    },
  });

  button.onclick = async () => {
    if (!video) return;
    if (subtitleMode.value === 'upload' && !subtitleFile.files?.[0]) {
      status.error(new Error('Choose a subtitle file first, or pick "No subtitles".'));
      return;
    }
    const outName = renameExtension(video.name, 'mp4').replace(/\.mp4$/, '-compressed.mp4');
    button.disabled = true;
    try {
      // Ask where to save first (Chrome/Edge), so big videos go straight to disk.
      const saveTo = await askSaveLocation(outName);
      let subtitles: string | null = null;
      if (subtitleMode.value === 'upload') subtitles = srtToVtt(await subtitleFile.files![0].text());
      if (subtitleMode.value === 'auto') {
        subtitles = await autoSubtitles(video, (text, fraction) => status.progress(`Step 1 of 2: ${text}`, fraction));
      }

      const step = subtitleMode.value === 'auto' ? 'Step 2 of 2: ' : '';
      status.progress(`${step}Compressing video…`, 0);
      const targetBytes = size.targetBytes(video.size);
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
        status.note('This video was already well compressed, so it could not be made smaller. Keep your original.');
      } else if (finalSize > targetBytes * 1.15) {
        status.note('This video has lots of detail or motion, so it came out bigger than the target. Try a smaller target to shrink it more.');
      }
      if (subtitleMode.value === 'auto' && subtitles) {
        status.result(new Blob([subtitles], { type: 'text/vtt' }), renameExtension(video.name, 'vtt'));
      }
    } catch (err) {
      // Closing the "save as" window is not an error worth showing.
      if (err instanceof DOMException && err.name === 'AbortError') status.clear();
      else status.error(err);
    }
    button.disabled = false;
  };

  page.append(drop, sizeSettings, subtitleSettings, actions, status.element);
  return page;
}

