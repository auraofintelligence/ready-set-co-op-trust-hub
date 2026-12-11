import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { publicPageFiles, publicPageSequence } from './public-page-details.mjs';
import { directoryGroups, mainMenuRoutes, menuGroups } from './site-navigation.mjs';
import { pathwayFile, pathwayParent, pathways } from './pathways.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = (await readdir(root)).filter(name => name.endsWith('.html'));
const pages = new Map();
const errors = [];
let links = 0;
for (const file of files) {
  const dom = new JSDOM(await readFile(path.join(root, file), 'utf8'), { url: `https://ready-setco.example/${file}` });
  pages.set(file, dom);
  const doc = dom.window.document;
  if (doc.querySelectorAll('h1').length !== 1) errors.push(`${file}: needs one main heading`);
  if (!doc.querySelector('main#main') || !doc.querySelector('a.skip-link[href="#main"]')) errors.push(`${file}: missing skip-link destination`);
  if (!doc.querySelector('meta[name="viewport"]')) errors.push(`${file}: missing responsive viewport`);
  const ids = [...doc.querySelectorAll('[id]')].map(element => element.id);
  if (new Set(ids).size !== ids.length) errors.push(`${file}: duplicate IDs`);
  for (const image of doc.querySelectorAll('img')) if (!image.hasAttribute('alt')) errors.push(`${file}: image missing alt`);
  const header = doc.querySelector('.site-header > nav[aria-label="Main navigation"]');
  const routes = [...(header?.querySelectorAll('a:not(.brand-mark)') ?? [])].map(link => link.getAttribute('href'));
  if (JSON.stringify(routes) !== JSON.stringify(mainMenuRoutes) || !header.querySelector(':scope > a.nav-map[href="map.html"]')) {
    errors.push(`${file}: shared menu destinations or direct Map link differ`);
  }
  const summaries = [...(header?.querySelectorAll('.nav-group > summary') ?? [])];
  if (JSON.stringify(summaries.map(summary => summary.textContent)) !== JSON.stringify(menuGroups.map(group => group.label))) {
    errors.push(`${file}: shared menu groups differ`);
  }
  if (doc.querySelector('.mobile-dock,.hub-nav,.portal-public-links')) errors.push(`${file}: duplicated site navigation`);
  if (!doc.querySelector('footer nav.footer-links a[href="site-map.html"]')) errors.push(`${file}: footer needs a site directory link`);
  if (mainMenuRoutes.includes(file) && header?.querySelector('a[aria-current="page"]')?.getAttribute('href') !== file) {
    errors.push(`${file}: missing current page marker in main navigation`);
  }
  if (file === 'site-map.html') {
    const directoryRoutes = [...doc.querySelectorAll('[data-site-directory] .directory-page-list a')].map(link => link.getAttribute('href'));
    const expected = directoryGroups.flatMap(group => group.pages.map(([target]) => target));
    if (JSON.stringify(directoryRoutes) !== JSON.stringify(expected) ||
        new Set(directoryRoutes).size !== files.length || files.some(target => !directoryRoutes.includes(target))) {
      errors.push(`${file}: the directory must list every page once`);
    }
  }
  if (publicPageFiles.has(file)) {
    if (!doc.querySelector('.site-header + .reading-panel') ||
        !doc.querySelector('button#reading-easy-toggle[aria-pressed]') ||
        !doc.querySelector('button#reading-language-toggle[aria-controls="translation-options"]') ||
        !['reading.css', 'reading.js', 'translation.js'].every(asset => doc.querySelector(`[href="${asset}"],[src="${asset}"]`))) {
      errors.push(`${file}: needs shared reading and language controls before the main content`);
    }
    const position = publicPageSequence.findIndex(([target]) => target === file);
    const journey = doc.querySelector('.site-footer .page-journey');
    if (position < 0) {
      const pathway = pathways.find(candidate => pathwayFile(candidate.id) === file);
      const back = doc.querySelector('.pathway-back');
      if (!back || back.getAttribute('href').split('#')[0] !== pathwayParent(pathway) || journey) {
        errors.push(`${file}: topic page needs a link back to its overview`);
      }
    } else if (!journey || doc.querySelectorAll('.page-journey').length !== 1) {
      errors.push(`${file}: needs one footer browse navigation`);
    } else if (position >= 0) {
      const previous = publicPageSequence[position - 1];
      const next = publicPageSequence[position + 1] || publicPageSequence[0];
      if (journey.querySelector('a[rel="prev"]')?.getAttribute('href') !== previous?.[0]) errors.push(`${file}: incorrect previous page`);
      if (journey.querySelector('a[rel="next"]')?.getAttribute('href') !== next[0]) errors.push(`${file}: incorrect next page`);
      if (!journey.textContent.includes(`Page ${position + 1} of ${publicPageSequence.length}`)) errors.push(`${file}: incorrect browse position`);
    }
    const walker = doc.createTreeWalker(doc.body, dom.window.NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (/Strange But True/i.test(node.textContent) && !node.parentElement.closest('script,style,.sbt-brand-link,.sbt-brand-wordmark')) {
        errors.push(`${file}: visible Strange but True name needs its colour branding`);
      }
    }
  }
}
const sitemap = await readFile(path.join(root,'sitemap.xml'),'utf8');
for (const pathway of pathways) {
  const file = pathwayFile(pathway.id);
  const overview = pages.get(pathwayParent(pathway))?.window.document;
  const detail = pages.get(file)?.window.document;
  const card = overview?.querySelector(`[data-pathway-index] .pathway-card[href="${file}"]`);
  const enquiry = detail?.querySelector('.pathway-enquiry a.button.primary');
  const profileLink = detail?.querySelector('.pathway-evidence a');
  const hostLink = detail?.querySelector('.pathway-host a[href^="join.html?"]');
  const profileOption = pages.get('portal.html')?.window.document.querySelector(`#portal-experience-pathway option[value="${pathway.id}"]`);
  const target = enquiry && new URL(enquiry.getAttribute('href'),'https://ready-setco.example/');
  if (!card?.querySelector('.pathway-icon') || !detail?.querySelector('.pathway-intro .pathway-icon') ||
      target?.pathname !== '/join.html' || target.searchParams.get('interest') !== pathway.interest ||
      target.searchParams.get('topic') !== pathway.title || target.hash !== '#interest-title' ||
      profileLink?.getAttribute('href') !== `portal.html?pathway=${pathway.id}` ||
      !profileLink.closest('.pathway-steps') || profileOption?.textContent !== pathway.title ||
      !hostLink || new URL(hostLink.getAttribute('href'),'https://ready-setco.example/').searchParams.get('topic') !== pathway.title ||
      !sitemap.includes('/' + file + '</loc>')) {
    errors.push(`${file}: pathway card, sprite, enquiry or sitemap entry is missing or mismatched`);
  }
}
for (const [file, dom] of pages) {
  for (const element of dom.window.document.querySelectorAll('a[href],link[href],script[src],img[src]')) {
    const value = element.getAttribute(element.hasAttribute('src') ? 'src' : 'href');
    if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) continue;
    if (value.startsWith('/cdn-cgi/')) continue;
    links++;
    const url = new URL(value, `https://ready-setco.example/${file}`);
    const filename = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
    const target = path.resolve(root, filename === 'vendor/simplewebauthn-browser.js' ? 'node_modules/@simplewebauthn/browser/esm/index.js' : filename);
    if (!target.startsWith(root) || !(await stat(target).catch(() => null))?.isFile()) {
      errors.push(`${file}: missing local destination ${value}`); continue;
    }
    if (url.hash && filename.endsWith('.html')) {
      const destination = pages.get(filename)?.window.document;
      if (destination && !destination.getElementById(decodeURIComponent(url.hash.slice(1)))) errors.push(`${file}: missing anchor ${value}`);
    }
  }
}
// Name spelling: pages say "Ready SET Co-op". Flag lowercase "ready SET" and the short form "SETCO"
// in titles, metadata, labels and visible text. Web addresses, domains, file names and code-like
// tokens (ready-setco, readysetco-op.com, READY_SETCO) are left alone.
for (const [file, dom] of pages) {
  const doc = dom.window.document;
  const parts = [doc.title];
  for (const meta of doc.querySelectorAll('meta[content]')) parts.push(meta.getAttribute('content'));
  for (const el of doc.querySelectorAll('[aria-label],[alt],[title],[placeholder]')) {
    for (const attr of ['aria-label', 'alt', 'title', 'placeholder']) if (el.hasAttribute(attr)) parts.push(el.getAttribute(attr));
  }
  const walker = doc.createTreeWalker(doc.body ?? doc.documentElement, dom.window.NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement?.closest('script,style')) parts.push(walker.currentNode.textContent);
  }
  const text = parts.join('\n').replace(/https?:\/\/\S+|\b[\w.-]*(?:ready-setco|readysetco)[\w./-]*/gi, ' ');
  if (/\bready\s+SET\b/.test(text) || /\bready\s+sustainable\b/.test(text)) errors.push(`${file}: name must start with a capital R: "Ready SET Co-op"`);
  if (/\bSETCO\b/.test(text)) errors.push(`${file}: use "Ready SET Co-op", not the short form "SETCO"`);
}
for (const dom of pages.values()) dom.window.close();
if (errors.length) throw new Error(errors.join('\n'));
console.log(`Verified ${files.length} pages and ${links} local links/assets, including the shared menu, complete site directory and public reading sequence.`);

