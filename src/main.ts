import './style.css';
import { renderHeader } from './components/Header';
import { renderHomePage } from './pages/HomePage';
import { renderConvertPage } from './pages/ConvertPage';
import { renderCompressPage } from './pages/CompressPage';
import { renderVideoPage } from './pages/VideoPage';

// Each address after the # shows a different screen.
const pages: Record<string, () => HTMLElement> = {
  '': renderHomePage,
  convert: renderConvertPage,
  compress: renderCompressPage,
  video: renderVideoPage,
};

function show() {
  const name = location.hash.replace('#', '');
  const page = pages[name] ?? renderHomePage;
  const app = document.getElementById('app')!;
  // The front page has no header: its cards already link to every tool.
  if (page === renderHomePage) app.replaceChildren(page());
  else app.replaceChildren(renderHeader(name), page());
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', show);
show();
