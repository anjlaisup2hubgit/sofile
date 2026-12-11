// The first screen: big buttons leading to each tool.
const tools = [
  { hash: 'convert', icon: '📄', title: 'Convert files', text: 'Images, PDFs, Word, Excel, CSV, JSON and Markdown.' },
  { hash: 'compress', icon: '🗜️', title: 'Compress files', text: 'Shrink images and PDFs, or zip files together.' },
  { hash: 'video', icon: '🎬', title: 'Compress videos', text: 'Pick a target size and add subtitles.' },
];

export function renderHomePage(): HTMLElement {
  const page = document.createElement('main');
  page.className = 'page';
  page.innerHTML = `
    <h1>Convert and compress files</h1>
    <p class="lead">Everything runs in your browser — your files never leave your computer.</p>
    <div class="tiles">
      ${tools.map((t) => `<a class="tile" href="#${t.hash}"><div class="icon">${t.icon}</div><h3>${t.title}</h3><p>${t.text}</p></a>`).join('')}
    </div>`;
  return page;
}
