import { readFile, writeFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { eventPathways, evidenceIdeas, hostBriefs, pathwayFile, pathwayGroups, pathwayParent, pathways, workPathways } from './pathways.mjs';

const root = new URL('../', import.meta.url);
const byId = new Map(pathways.map(pathway => [pathway.id, pathway]));
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const url = file => new URL(file, root);

function sprite([sheet, column, row]) {
  return `<span class="pathway-icon pathway-sheet-${sheet}" data-x="${column}" data-y="${row}" aria-hidden="true"></span>`;
}

function detailLink(id) {
  return `<a href="${pathwayFile(id)}">${esc(byId.get(id).title)}</a>`;
}

function detailPage(pathway) {
  const parent = pathwayParent(pathway);
  const event = parent === 'events.html';
  const parentLabel = event ? 'Events & experiences' : 'Training & work';
  const parentAnchor = event ? 'event-ideas' : pathway.group;
  const enquiry = `join.html?interest=${pathway.interest}&topic=${encodeURIComponent(pathway.title)}#interest-title`;
  const list = items => items.map(item => `<li>${esc(item)}</li>`).join('');
  const references = pathway.sources?.map(([label, source]) => `<li><a href="${esc(source)}">${esc(label)}</a></li>`).join('') || '';
  const hiring = `join.html?interest=${event ? 'events' : 'employment'}&party=business&topic=${encodeURIComponent(pathway.title)}#interest-title`;
  const extra = pathway.id === 'hospitality' || pathway.id === 'guest-services'
    ? '<a href="jobs.html#backpacker-work">Working holiday work</a>' : '';
  return `<!doctype html>
<html lang="en-AU">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(pathway.title)} | ready SET Co-op</title>
  <meta name="description" content="${esc(pathway.summary)}">
  <link rel="stylesheet" href="styles.css">
  <link rel="stylesheet" href="site-studio.css">
  <link rel="stylesheet" href="pathways.css">
</head>
<body class="service-page pathway-page">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header"></header>
  <main id="main">
    <section class="page-intro pathway-intro" aria-labelledby="page-title">
      <div>
        <a class="pathway-back" href="${parent}#${parentAnchor}">Back to ${esc(parentLabel)}</a>
        <h1 id="page-title">${esc(pathway.title)}</h1>
        <p class="page-lede">${esc(pathway.summary)}</p>
        <p class="pathway-status">${event
          ? 'We’re developing this idea with local hosts on Straddie. Ask about taking part, learning on the crew or offering a role.'
          : 'We’re developing short courses and local work opportunities on Straddie. You can ask about work or learning and save the topic in your profile now.'}</p>
      </div>
      ${sprite(pathway.icon)}
    </section>
    <section class="section pathway-content" aria-labelledby="start-title">
      <div class="pathway-main">
        <h2 id="start-title">${event ? 'Ways to take part' : 'What you can learn or do'}</h2>
        <ul class="checklist">${list(pathway.experience)}</ul>
        <aside class="feature-panel pathway-checks" aria-labelledby="checks-title">
          <h3 id="checks-title">Before you start</h3>
          <p>${esc(pathway.note)}</p>${references ? `\n          <ul class="pathway-source-links">${references}</ul>` : ''}
        </aside>
        <h2>${event ? 'From an idea to an event' : 'How to get started'}</h2>
        <ol class="pathway-steps">
          ${list(pathway.process)}
          <li class="pathway-evidence"><strong>Keep a useful example from practice, work or a short course.</strong> ${esc(evidenceIdeas[pathway.id])}
            <a class="reading-link" href="portal.html?pathway=${pathway.id}">Save this topic or add experience to my profile</a>
          </li>
        </ol>
        <p class="pathway-enquiry"><a class="button primary" href="${esc(enquiry)}">${esc(pathway.ask)}</a></p>
      </div>
      <aside class="service-card pathway-host" aria-labelledby="host-title">
        <h2 id="host-title">${event ? 'For organisers and suppliers' : 'For employers and hosts'}</h2>
        <p>${esc(hostBriefs[pathway.id])}</p>
        <div class="source-links">
          <a href="${esc(hiring)}">${event ? 'Discuss hosting or staffing' : 'Discuss a role or training need'}</a>
          <a href="${event ? 'events.html#organise' : 'jobs.html#employers'}">${event ? 'Plan the event and its costs' : 'How the roster would help you find people'}</a>
        </div>
      </aside>
    </section>
    <section class="section pathway-related" aria-labelledby="related-title">
      <h2 id="related-title">Related topics</h2>
      <div class="source-links">${pathway.related.map(detailLink).join('')}${extra}</div>
    </section>
  </main>
  <footer class="site-footer"></footer>
</body>
</html>\n`;
}

function groupIndex(entries, file) {
  const groups = pathwayGroups.filter(([, , parent]) => parent === file);
  const index = groups.length === 1 ? '' :
    `<ul class="pathway-jumps" aria-label="Training and work areas">${groups.map(([id, title]) => `<li><a href="#${id}">${esc(title)}</a></li>`).join('')}</ul>`;
  const cards = (items, heading) => `<div class="pathway-cards">${items.map(pathway =>
    `<a class="service-card pathway-card" href="${pathwayFile(pathway.id)}">${sprite(pathway.icon)}<div><${heading}>${esc(pathway.title)}</${heading}><p>${esc(pathway.summary)}</p></div><span class="pathway-card-arrow" aria-hidden="true">→</span></a>`).join('\n')}</div>`;
  return index + groups.map(([id, title]) => {
    const items = entries.filter(pathway => pathway.group === id);
    return groups.length === 1 ? cards(items,'h3') :
      `<section class="pathway-index-group" id="${id}" aria-labelledby="${id}-title"><h3 id="${id}-title">${esc(title)}</h3>${cards(items,'h4')}</section>`;
  }).join('\n');
}

async function updateIndex(file, entries, heading, introduction) {
  const dom = new JSDOM((await readFile(url(file),'utf8')).trimEnd());
  const doc = dom.window.document;
  const section = doc.querySelector(file === 'jobs.html' ? '[aria-labelledby="learning-title"]' : '#event-ideas');
  const existing = section.querySelector('[data-pathway-index], .content-grid');
  if (!existing) throw Error(file + ' is missing its pathway index');
  existing.outerHTML = `<div data-pathway-index>\n${groupIndex(entries,file)}\n</div>`;
  section.querySelector('h2').textContent = heading;
  section.querySelector('.section-heading > p:last-child').textContent = introduction;
  if (!doc.querySelector('link[href="pathways.css"]')) {
    doc.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="pathways.css">');
  }
  await writeFile(url(file),dom.serialize()+'\n');
  dom.window.close();
}

if (byId.size !== pathways.length) throw Error('Duplicate pathway ID');
for (const pathway of pathways) {
  if (!/^[a-z0-9-]+$/.test(pathway.id) || !pathwayParent(pathway) ||
      !hostBriefs[pathway.id] || !evidenceIdeas[pathway.id] || !pathway.related.every(id => id !== pathway.id && byId.has(id))) throw Error('Invalid pathway ' + pathway.id);
  await writeFile(url(pathwayFile(pathway.id)), detailPage(pathway));
}
await updateIndex('jobs.html',workPathways,'Explore work and training by field',
  'Choose something you’d like to learn for yourself, try at work or teach to your team. Each topic shows what you can practise and where the skill can take you.');
await updateIndex('events.html',eventPathways,'Choose an event to help shape',
  'Each idea shows what you could attend, teach, supply or help run, what needs to be arranged and what experience you could take away.');

const portal = await readFile(url('portal.html'), 'utf8');
const selector = /(<select id="portal-experience-pathway"[^>]*>)[\s\S]*?(<\/select>)/;
if (!selector.test(portal)) throw Error('The portal is missing its pathway selector');
const choices = pathwayGroups.map(([id, title]) => `<optgroup label="${esc(title)}">${pathways.filter(item => item.group === id)
  .map(item => `<option value="${item.id}">${esc(item.title)}</option>`).join('')}</optgroup>`).join('');
await writeFile(url('portal.html'), portal.replace(selector, (_match, start, end) =>
  `${start}<option value="">Choose a pathway</option>${choices}${end}`));

const sitemap = await readFile(url('sitemap.xml'),'utf8');
const current = sitemap.replace(/^ *<url><loc>[^\n]*\/pathway-[a-z0-9-]+\.html<\/loc><\/url>\r?\n/gm,'');
const added = pathways.map(({id}) =>
  `  <url><loc>https://ready-setco.auraofintelligence.workers.dev/${pathwayFile(id)}</loc></url>`).join('\n');
await writeFile(url('sitemap.xml'),current.replace('</urlset>', added+'\n</urlset>'));
await import('./refresh-shell.mjs');
