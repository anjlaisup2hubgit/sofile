// The bar at the top of every screen.
const links = [
  { hash: 'convert', label: 'Convert' },
  { hash: 'compress', label: 'Compress' },
  { hash: 'video', label: 'Video' },
];

export function renderHeader(active: string): HTMLElement {
  const header = document.createElement('header');
  header.className = 'header';
  header.innerHTML = `
    <a class="logo" href="#"><span class="logo-mark">⇄</span><span>50<span class="light">files</span></span></a>
    <nav class="nav">
      ${links.map((l) => `<a href="#${l.hash}" class="${l.hash === active ? 'active' : ''}">${l.label}</a>`).join('')}
    </nav>`;
  return header;
}
