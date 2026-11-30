import { writeFile } from 'node:fs/promises';
import { actorTypes, actors, accessRoles, accessTools, branches, portalTabs, standingRules, workflows, recordModels } from './process-map.mjs';
import { directoryGroups, menuGroups, menuPrimary, menuActions, pageLabel, siteHeader, footerLinks, brand } from './site-navigation.mjs';
import { pageJourney, readingPreferences, strangeButTrueMarkup } from './public-page-details.mjs';

const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const link = (href, label) => '<a href="' + escape(href) + '">' + escape(label) + '</a>';
const routes = { guide: 'how-it-works.html', flow: 'workflows.html', access: 'access-map.html', records: 'work-records.html' };
const pages = Object.values(routes);
const nav = current => '<nav class="process-nav" aria-label="Process maps">' + pages.map(file =>
  '<a href="' + file + '"' + (file === current ? ' aria-current="page"' : '') + '>' + escape(pageLabel(file)) + '</a>').join('') + '</nav>';
const list = entries => '<ul>' + entries.map(entry => '<li>' + entry + '</li>').join('') + '</ul>';
const legend = '<ul class="process-legend" aria-label="Who acts">' + Object.entries(actorTypes)
  .map(([type, label]) => '<li class="process-chip actor-' + type + '">' + escape(label) + '</li>').join('') + '</ul>';
const sprite = file => '<img class="studio-thumb" src="assets/site-studio/' + file + '.webp" width="360" height="360" alt="">';
const icons = { start: 'portal-key', work: 'interest-employment', learn: 'interest-training', groups: 'portal-committee' };
const footnotes = '<section class="process-footnotes" aria-labelledby="standing-rules"><h2 id="standing-rules">How access and records are handled</h2>' +
  list(standingRules.map(rule => escape(rule).replace('Strange But True', strangeButTrueMarkup({ middle: 'But' })))) + '</section>';

function mindMap() {
  const nodes = branches.map(([id, title, description]) =>
    '<a class="map-branch" href="#branch-' + id + '">' + sprite(icons[id]) + '<span><strong>' + escape(title) + '</strong><span>' + escape(description) + '</span></span><span aria-hidden="true" class="branch-arrow">↓</span></a>').join('');
  const details = branches.map(([id, title, description]) => '<section class="process-branch" id="branch-' + id + '"><h2>' + escape(title) +
    '</h2><p>' + escape(description) + '</p>' + list(workflows.filter(item => item.branch === id).map(item =>
      link('workflows.html#' + item.id, item.title) + (item.proposed ? ' <span class="stage-proposed">Proposed</span>' : '')
    )) + '</section>').join('');
  return '<section class="mind-map" aria-label="Four ways to use Ready SET Co-op"><div class="map-root">Ready SET Co-op</div>' +
    '<div class="map-branches">' + nodes + '</div></section><div class="process-branch-grid">' + details + '</div>';
}

function searchDirectory() {
  const pageItems = directoryGroups.flatMap(group => group.pages).map(([href, label, description]) =>
    '<li data-search-entry data-keywords="' + escape(description) + '">' + link(href, label) + '<span>' + escape(description) + '</span></li>');
  const flowItems = workflows.map(item =>
    '<li data-search-entry data-keywords="' + escape(item.keywords + ' ' + item.steps.map(([step]) => step).join(' ')) + '">' +
    link('workflows.html#' + item.id, item.title) + '<span>' + (item.proposed ? 'Proposed process' : 'Process') + '</span></li>');
  return '<section class="process-search"><h2>Find a page or process</h2><div data-process-search hidden><label for="process-query">What would you like to do?</label>' +
    '<input id="process-query" type="search" placeholder="Try volunteer, evidence or accounts" autocomplete="off"><p id="process-results" role="status" aria-live="polite"></p></div>' +
    '<details id="process-search-index"><summary>Browse pages and processes</summary><ul class="process-search-list">' +
    [...flowItems, ...pageItems].join('') + '</ul></details></section>';
}

function flowRow(item) {
  const steps = item.steps.map(([action, actor]) => {
    const [name, kind] = actors[actor];
    return '<li class="process-step actor-' + kind + '" data-actor="' + actor + '"><strong>' + escape(action) +
      '</strong><span class="process-chip">' + escape(name) + '</span></li>';
  }).join('');
  return '<section class="process-row" id="' + item.id + '"><div class="process-row-heading"><h2>' + escape(item.title) + '</h2>' +
    (item.proposed ? '<span class="stage-proposed">Proposed</span>' : '') + link(item.href, 'Open related page') +
    '<span class="process-count">' + item.steps.length + ' steps · swipe across</span></div><ol class="process-track" tabindex="0" aria-label="' + escape(item.title) + ' steps" style="--step-count:' + item.steps.length + '">' + steps + '</ol></section>';
}

function accessMap() {
  const tabs = entries => list(entries.map(([id, title]) => link('portal.html#panel-' + id, title)));
  const fileLinks = files => list(files.map(file => link(file, pageLabel(file))));
  const doors = '<div class="process-doors"><section><h2>Public site</h2>' + fileLinks(menuPrimary) +
    menuGroups.map(group => '<h3>' + escape(group.label) + '</h3>' + fileLinks(group.routes)).join('') + fileLinks(menuActions) +
    '</section><section><h2>Your portal</h2>' + tabs(portalTabs.participant) +
    '<p>Named employers and volunteer hosts who are signed in can see referrals addressed to them in Learning &amp; work.</p></section>' +
    '<section><h2>Group and organiser tools</h2>' + tabs(portalTabs.officers) + '<p>' +
    link('manage.html', pageLabel('manage.html')) + ' opens for authorised organisers and committee accounts with linked governance access.</p></section></div>';
  const table = '<section class="process-access"><h2>Which tools open for each role?</h2><div class="process-table-region" tabindex="0" role="region" aria-label="Access table">' +
    '<table><caption>Some tools open with an account. Others require group access or an assigned role.</caption><thead><tr><th scope="col">Tools</th>' +
    accessRoles.map(([, label]) => '<th scope="col">' + escape(label) + '</th>').join('') +
    '</tr></thead><tbody>' + accessTools.map(([tool, roles]) => '<tr><th scope="row">' + escape(tool) + '</th>' +
      accessRoles.map(([id]) => roles.includes(id) ? '<td data-access="yes"><span aria-hidden="true">✓</span><span class="process-visually-hidden">Available</span></td>' :
        '<td data-access="no"><span aria-hidden="true">·</span><span class="process-visually-hidden">Unavailable</span></td>').join('') + '</tr>').join('') + '</tbody></table></div></section>';
  const cards = '<section><h2>People and responsibilities</h2><div class="process-role-grid">' +
    accessRoles.map(([id, label, description]) => '<article data-access-role="' + id + '"><h3>' + escape(label) + '</h3><p>' +
      escape(description) + '</p></article>').join('') + '</div></section>';
  const outside = '<section><h2>People and systems outside the site</h2>' + list(Object.values(actors)
    .filter(([, type]) => type === 'outside').map(([name]) => escape(name))) + '</section>';
  const proposed = '<section><h2>Proposed services and roles</h2>' + list(workflows.filter(item => item.proposed)
    .map(item => link('workflows.html#' + item.id, item.title))) + '</section>';
  return doors + table + cards + '<div class="process-branch-grid">' + outside + proposed + '</div>' + footnotes;
}

function recordsPage() {
  return '<section class="process-branch-grid" aria-label="Keeping work and volunteer records"><article class="process-branch"><h2>Offering paid work</h2>' +
    '<p>Have your business or organisation details, worksite, duties, pay basis, supervisor and any checks ready. Confirm the work rights for the actual role. Keep the required pay, time, leave and super records where you run payroll.</p>' +
    '</article><article class="process-branch"><h2>Hosting volunteers or learners</h2><p>Choose a person to supervise the activity. Set out the tasks, the induction and any required screening, insurance or placement arrangements. Keep the records that apply to the activity and the host.</p></article></section>' +
    '<section class="process-records" id="operating-models"><h2>Who keeps what, and for how long?</h2>' +
    '<p>Record who holds the file, which rule applies and what event starts the clock. Apply every rule that covers that record. Recheck current rules for your activity and any funding agreement.</p>' +
    recordModels.map(([title, stage, summary, source, url]) => '<article class="process-record"><h3>' + escape(title) + '</h3>' +
      (stage ? '<span class="stage-proposed">' + escape(stage) + '</span>' : '') + '<p>' + escape(summary) + '</p>' +
      link(url, source) + '</article>').join('') + '</section>' +
    '<section class="process-footnotes"><h2>Work readiness and records</h2><p>Confirm which checks a particular role calls for. An employer keeps their own statutory records and confirms the conditions before anyone starts. Ready SETCO holds the private review and referral information needed for its part of the process.</p>' +
    '<p>' + link('workflows.html#role-onboarding', 'See how a role and referral work') + '</p></section>';
}

function html(file, title, description, body) {
  const filePath = 'https://ready-setco.auraofintelligence.workers.dev/' + file;
  return '<!doctype html>\n<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<title>' + escape(title) + ' | ready SET Co-op</title><meta name="description" content="' + escape(description) + '">' +
    '<meta name="theme-color" content="#101020"><link rel="canonical" href="' + filePath + '"><link rel="icon" href="assets/ready-setco-tide.ico">' +
    '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="site-studio.css"><link rel="stylesheet" href="process-map.css">' +
    '<link rel="stylesheet" href="reading.css"><script src="script.js" defer></script><script src="reading.js" defer></script>' +
    '<script src="translation.js" defer></script>' + (file === routes.guide ? '<script src="process-search.js" defer></script>' : '') +
    '</head><body><a class="skip-link" href="#main">Skip to content</a><header class="site-header">' + siteHeader(file) + '</header>' +
    readingPreferences() + '<main id="main" class="process-main">' + nav(file) + '<header class="process-hero"><div><h1>' + escape(title) + '</h1><p>' +
    escape(description) + '</p></div>' + sprite(file === routes.records ? 'interest-employment' : 'portal-key') + '</header>' +
    body + '</main><footer class="site-footer">' + pageJourney(file) + '<div class="footer-inner"><div class="footer-brand">' + brand +
    '<p>Ready Sustainable Employment and Training Cooperative.<br>A proposed local cooperative for skills, paid work and shared resources. Help shape it from the beginning.</p></div>' +
    footerLinks(file) + '</div><div class="footer-bottom"><span>Initially operated by Luke Hayes, trading as ' +
    strangeButTrueMarkup({ middle: 'But' }) + ' · ABN 81 913 657 174.<br>Ready SETCO is still forming. Joining as a member or transferring services will require separate agreements.</span>' +
    strangeButTrueMarkup({ full: true, middle: 'But' }) + '</div></footer></body></html>\n';
}

export async function refreshProcessPages() {
  const definitions = [
    [routes.guide, 'How Ready SET Co-op works', 'Choose what you want to do. Follow who acts and where to go next, from trying a lesson to offering a role or helping run a group.', mindMap() + searchDirectory()],
    [routes.flow, 'How things get done', 'Follow each process from the first step to the handover. The colour and name in each step show who acts.', legend + workflows.map(flowRow).join('') + footnotes],
    [routes.access, 'Site map and who does what', 'See where you can go as a visitor, what opens when you sign in, and who can act for a group or organisation.', accessMap()],
    [routes.records, 'Work and volunteer records', 'See what to check before someone starts and which records to keep for paid work, volunteering or formal training in Queensland.', recordsPage()],
  ];
  await Promise.all(definitions.map(([file, ...definition]) =>
    writeFile(new URL('../' + file, import.meta.url), html(file, ...definition))));
}
