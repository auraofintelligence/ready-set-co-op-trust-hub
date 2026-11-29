import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { refreshProcessPages } from './refresh-process-pages.mjs';
import { applyPublicDetails, publicPageFiles } from './public-page-details.mjs';
import { brand, directorySection, footerLinks, siteHeader } from './site-navigation.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const origin = 'https://ready-setco.auraofintelligence.workers.dev';
function seedPublicShell(doc, file) {
  if (!doc.querySelector('link[rel="canonical"]')) {
    const url = origin + '/' + (file === 'index.html' ? '' : file);
    const meta = (name, content) => {
      const element = doc.createElement('meta');
      element.setAttribute('property', 'og:' + name);
      element.content = content;
      doc.head.append(element);
    };
    doc.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#101020"><link rel="icon" href="assets/ready-setco-tide.ico?v=20261119" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="32x32" href="assets/ready-setco-tide-32.png?v=20261119"><link rel="icon" type="image/png" sizes="192x192" href="assets/ready-setco-tide-192.png?v=20261119"><link rel="apple-touch-icon" sizes="180x180" href="assets/ready-setco-tide-apple-180.png?v=20261119">');
    const canonical = doc.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = url;
    doc.head.append(canonical);
    meta('title', doc.title);
    meta('description', doc.querySelector('meta[name="description"]').content);
    meta('type', 'website');
    meta('url', url);
    meta('image', origin + '/assets/heroes/home-hero.webp');
  }

  const footer = doc.querySelector('.site-footer');
  if (!footer.querySelector('.footer-inner')) {
    footer.innerHTML = `<div class="footer-inner"><div class="footer-brand">${brand}<p></p></div>${footerLinks(file)}</div><div class="footer-bottom"><span></span><a href="https://auraofintelligence.github.io/strange-but-true/">Strange But True</a></div>`;
  } else {
    footer.querySelector('.footer-links').outerHTML = footerLinks(file);
  }
  applyPublicDetails(doc, file);
}

function updateDirectory(doc) {
  const directory = doc.querySelector('[data-site-directory]');
  directory.innerHTML = '\n' + directorySection() + '\n';
  const summary = doc.querySelector('meta[property="og:description"]');
  if (summary) summary.content = doc.querySelector('meta[name="description"]').content;
}

function privateShell(original, doc) {
  let html = original
    .replace(/<header class="site-header">[\s\S]*?<\/header>/, doc.querySelector('.site-header').outerHTML)
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/, doc.querySelector('footer').outerHTML);
  if (!html.includes('src="script.js"')) html = html.replace('</head>', '<script src="script.js" defer></script></head>');
  return html;
}

await refreshProcessPages();
let changed = 0;
for (const name of (await readdir(root)).filter(name => name.endsWith('.html'))) {
  const filename = path.join(root, name);
  const original = await readFile(filename, 'utf8');
  const dom = new JSDOM(original.trimEnd());
  const doc = dom.window.document;
  doc.querySelector('.site-header').innerHTML = siteHeader(name);
  doc.querySelectorAll('.mobile-dock, .hub-nav').forEach(item => item.remove());
  if (!doc.querySelector('script[src="script.js"]')) {
    doc.head.insertAdjacentHTML('beforeend', '<script src="script.js" defer></script>');
  }
  if (name === 'site-map.html') updateDirectory(doc);
  if (publicPageFiles.has(name)) seedPublicShell(doc, name);
  else {
    const footer = doc.querySelector('footer');
    const links = footer.querySelector('nav.footer-links, div');
    links.outerHTML = footerLinks(name);
  }
  const result = publicPageFiles.has(name) ? dom.serialize() + '\n' : privateShell(original, doc);
  dom.window.close();
  if (result !== original) {
    await writeFile(filename, result);
    changed++;
  }
}
console.log(`Refreshed the shared header, footer navigation and site directory on ${changed} pages.`);
