import { directoryGroups, pageLabel, menuGroups, footerRoutes, menuPrimary, menuActions } from './process-map.mjs';
export { directoryGroups, pageLabel, menuGroups, footerRoutes, menuPrimary, menuActions, mainMenuRoutes } from './process-map.mjs';

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const menuLabels = { 'events.html': 'Events' };
const menuClasses = { 'join.html': 'nav-join', 'portal.html': 'nav-account' };
const current = (file, target) => file === target ? ' aria-current="page"' : '';
export const brand = '<a class="brand-mark" href="index.html" aria-label="Ready SET Co-op home"><img class="brand-logo" src="assets/ready-setco-tide-192.png" width="192" height="192" alt=""><span class="brand-name">Ready <span class="set">SET</span> Co-op<span class="brand-subtitle">PEOPLE · SKILLS · POSSIBILITY</span></span></a>';
const link = (file, target, label = pageLabel(target), className = '') =>
  `<a href="${target}"${className ? ` class="${className}"` : ''}${current(file, target)}>${escape(label)}</a>`;

function menuGroup(file, { id, label, routes }) {
  return `<details class="nav-group${routes.includes(file) ? ' nav-group-current' : ''}" name="main-navigation"><summary aria-controls="nav-${id}-links">${label}<span class="nav-chevron" aria-hidden="true"></span></summary><div class="nav-dropdown" id="nav-${id}-links">${routes.map(route => link(file, route)).join('')}</div></details>`;
}

export function siteHeader(file) {
  return `<nav class="nav" aria-label="Main navigation">${brand}${link(file, menuPrimary[0], pageLabel(menuPrimary[0]), 'nav-map')}<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links"><span class="menu-lines" aria-hidden="true"></span>Menu</button><div class="nav-links" id="nav-links">${menuPrimary.slice(1).map(route => link(file, route, menuLabels[route] ?? pageLabel(route))).join('')}${menuGroups.map(group => menuGroup(file, group)).join('')}${menuActions.map(route => link(file, route, pageLabel(route), menuClasses[route])).join('')}</div></nav>`;
}

export function footerLinks(file) {
  return `<nav class="footer-links" aria-label="Site information">${footerRoutes.map(target => link(file, target)).join('')}<a href="https://snn.readysetco-op.com/">Straddie Noticeboard Network (SNN)</a><a href="LICENCE.md">Licence</a><a href="mailto:sbt4183@gmail.com">Contact Ready SET Co-op</a></nav>`;
}

export function directorySection(file = 'site-map.html') {
  return directoryGroups.map(({ id, title, pages }) => {
    const titleId = ({ 'private-page': 'private-title', 'earlier-pages': 'earlier-title' })[id] || `${id}-title`;
    return `  <section class="directory-group" id="${id}" aria-labelledby="${titleId}"><h2 id="${titleId}">${title}</h2>
    <ul class="directory-page-list">${pages.map(([target, label, description]) => `<li>${link(file, target, label)}<p>${escape(description)}</p></li>`).join('')}</ul>
  </section>`;
  }).join('\n');
}
