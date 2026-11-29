import { pathwayFile, pathwayGroups, pathways } from './pathways.mjs';

export const directoryGroups = [
  { id: 'participate', title: 'Work, learn and take part', pages: [
    ['jobs.html', 'Training & work', 'Find paid work, working holiday support, training and community volunteering.'],
    ['events.html', 'Events & experiences', 'Explore local events, screenings, workshops and ways to help deliver them.'],
    ['join.html', 'Take part', 'Try a sample lesson or send an enquiry about work, training or community participation.'],
  ] },
  { id: 'local-information', title: 'Local information and project support', pages: [
    ['map.html', 'Map', 'Find public places and facilities on Minjerribah, or suggest a correction.'],
    ['media-assets.html', 'Notices, news & media', 'Find the Straddie Noticeboard Network, local media and disruption information.'],
    ['grant-roadmap.html', 'Grants & project readiness', 'Prepare a project, check a funding fit and plan its delivery.'],
    ['boundaries.html', 'Permissions & support', 'Find help with permissions, consent, insurance, responsibilities and records.'],
  ] },
  { id: 'co-op', title: 'Membership, formation and governance', pages: [
    ['members.html', 'Members & decisions', 'See how to help form the co-op and how members would choose its work.'],
    ['formation.html', 'Start a co-op', 'Follow the steps from a founding group to a registered cooperative.'],
    ['cooperative-law.html', 'Queensland law & rules', 'Find official guidance on model rules, disclosure, meetings and registration.'],
    ['governance.html', 'Running the co-op', 'Understand member decisions, board responsibilities, finance and records.'],
    ['formation-planner.html', 'Formation planner', 'Use the public planner, budget calculator and downloadable workbooks.'],
    ['cooperative-network.html', 'Co-ops in other communities', 'Explore how other communities could adapt the tools and governance locally.'],
  ] },
  { id: 'private-page', title: 'Accounts and private workspaces', pages: [
    ['portal.html', 'Member portal', 'Sign in or create an account. Open your group information, courses and tools available to your role.'],
    ['manage.html', 'Organiser workspace', 'Authorised organisers can manage formation records, enquiries and map reviews.'],
  ] },
  { id: 'about-site', title: 'About Ready SETCO', pages: [
    ['index.html', 'Home', 'See what Ready SETCO is building and find the main ways to get involved.'],
    ['about.html', 'About Ready SETCO', 'Learn who is organising the co-op, why it is forming and what it could do.'],
    ['ecosystem-links.html', 'Sources & connected work', 'Explore related projects and the research behind the proposal.'],
    ['site-map.html', 'Site directory', 'Find all Ready SETCO pages, grouped by what you want to do.'],
  ] },
  { id: 'earlier-pages', title: 'Earlier research', pages: [
    ['trust-ladder.html', 'Earlier research: Sharing safely', 'Earlier ideas for sharing equipment, information and responsibilities.'],
    ['ballow-road.html', 'Earlier research: A shared workspace', 'Concepts and reference photos for a possible Ballow Road community workspace.'],
    ['horizon.html', 'Earlier research: Longer-term ideas', 'Earlier materials and technology research connected to community learning.'],
  ] },
  ...pathwayGroups.map(([id, title]) => ({
    id, title,
    pages: pathways.filter(pathway => pathway.group === id).map(pathway => [
      pathwayFile(pathway.id), pathway.title, pathway.summary,
    ]),
  })),
];

const pages = new Map(directoryGroups.flatMap(group => group.pages).map(entry => [entry[0], entry]));
export const pageLabel = file => pages.get(file)[1];
export const menuGroups = [
  { id: 'resources', label: 'Resources', routes: ['media-assets.html', 'grant-roadmap.html', 'boundaries.html', 'site-map.html'] },
  { id: 'coop', label: 'Co-op', routes: [
    ...directoryGroups.find(group => group.id === 'co-op').pages.map(([file]) => file), 'about.html',
  ] },
];
export const mainMenuRoutes = [
  'map.html', 'jobs.html', 'events.html', ...menuGroups.flatMap(group => group.routes), 'join.html', 'portal.html',
];
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const current = (file, target) => file === target ? ' aria-current="page"' : '';
export const brand = '<a class="brand-mark" href="index.html" aria-label="ready SET Co-op home"><img class="brand-logo" src="assets/ready-setco-tide-192.png" width="192" height="192" alt=""><span class="brand-name">ready <span class="set">SET</span> Co-op<span class="brand-subtitle">PEOPLE · SKILLS · POSSIBILITY</span></span></a>';
const link = (file, target, label = pageLabel(target), className = '') =>
  `<a href="${target}"${className ? ` class="${className}"` : ''}${current(file, target)}>${escape(label)}</a>`;

function menuGroup(file, { id, label, routes }) {
  return `<details class="nav-group${routes.includes(file) ? ' nav-group-current' : ''}" name="main-navigation"><summary aria-controls="nav-${id}-links">${label}<span class="nav-chevron" aria-hidden="true"></span></summary><div class="nav-dropdown" id="nav-${id}-links">${routes.map(route => link(file, route)).join('')}</div></details>`;
}

export function siteHeader(file) {
  return `<nav class="nav" aria-label="Main navigation">${brand}${link(file, 'map.html', 'Map', 'nav-map')}<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links"><span class="menu-lines" aria-hidden="true"></span>Menu</button><div class="nav-links" id="nav-links">${link(file, 'jobs.html')}${link(file, 'events.html', 'Events')}${menuGroups.map(group => menuGroup(file, group)).join('')}${link(file, 'join.html', 'Take part', 'nav-join')}${link(file, 'portal.html', 'Member portal', 'nav-account')}</div></nav>`;
}

export function footerLinks(file) {
  return `<nav class="footer-links" aria-label="Site information">${['about.html', 'ecosystem-links.html', 'site-map.html'].map(target => link(file, target)).join('')}<a href="mailto:sbt4183@gmail.com">Contact Ready SETCO</a></nav>`;
}

export function directorySection(file = 'site-map.html') {
  return directoryGroups.map(({ id, title, pages }) => {
    const titleId = ({ 'private-page': 'private-title', 'earlier-pages': 'earlier-title' })[id] || `${id}-title`;
    return `  <section class="directory-group" id="${id}" aria-labelledby="${titleId}"><h2 id="${titleId}">${title}</h2>
    <ul class="directory-page-list">${pages.map(([target, label, description]) => `<li>${link(file, target, label)}<p>${escape(description)}</p></li>`).join('')}</ul>
  </section>`;
  }).join('\n');
}
