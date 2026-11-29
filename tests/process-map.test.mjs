import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { actors, actorTypes, accessTools, accessRoles, branches, directoryGroups, mainMenuRoutes, portalTabs, publicPageSequence, workflows } from '../scripts/process-map.mjs';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const hrefs = items => [...items].map(a => a.getAttribute('href'));
const labels = items => [...items].map(node => node.textContent.trim());
test('the public process guide, workflow board, access map and portal match the model', async t => {
  const pages = (await readdir(root)).filter(file => file.endsWith('.html')).sort();
  const nav = directoryGroups.flatMap(group => group.pages).map(([file]) => file).sort();
  assert.deepEqual(nav, pages);
  assert.equal(new Set(publicPageSequence.map(([file]) => file)).size, publicPageSequence.length);
  const open = async file => {
    const dom = new JSDOM(await read(file), { runScripts: 'outside-only', url: 'https://ready-setco.example/' + file });
    t.after(() => dom.window.close());
    return dom;
  };
  const guideDom = await open('how-it-works.html');
  const guide = guideDom.window.document;
  assert.deepEqual(hrefs(guide.querySelectorAll('.map-branch')), branches.map(([id]) => '#branch-' + id));
  assert.deepEqual(hrefs(guide.querySelectorAll('.process-branch-grid a')).sort(), workflows.map(item => 'workflows.html#' + item.id).sort());
  assert.deepEqual(hrefs(guide.querySelectorAll('.site-header nav a:not(.brand-mark)')), mainMenuRoutes);
  assert.deepEqual(hrefs(guide.querySelectorAll('.process-search-list a')).sort(), [...pages, ...workflows.map(item => 'workflows.html#' + item.id)].sort());
  guideDom.window.eval(await read('process-search.js'));
  const input = guide.getElementById('process-query');
  input.value = 'how do I check my proof';
  input.dispatchEvent(new guideDom.window.Event('input'));
  assert.ok(hrefs(guide.querySelectorAll('.process-search-list li:not([hidden]) a')).includes('workflows.html#check-proof'));

  const board = (await open('workflows.html')).window.document;
  assert.deepEqual([...board.querySelectorAll('.process-row')].map(row => row.id), workflows.map(item => item.id));
  for (const { id, title, steps, proposed } of workflows) {
    assert.ok(steps.length >= 4 && steps.length <= 8);
    const row = board.getElementById(id);
    assert.equal(row.querySelector('h2').textContent, title);
    assert.equal(!!row.querySelector('.stage-proposed'), !!proposed);
    assert.deepEqual(labels(row.querySelectorAll('.process-step strong')), steps.map(([action]) => action));
    assert.deepEqual(labels(row.querySelectorAll('.process-step .process-chip')), steps.map(([, actor]) => actors[actor][0]));
    for (const [, actor] of steps) assert.ok(actorTypes[actors[actor][1]]);
  }
  const access = (await open('access-map.html')).window.document;
  assert.deepEqual(labels(access.querySelectorAll('thead th:nth-child(n+2)')), accessRoles.map(([, name]) => name));
  assert.deepEqual([...access.querySelectorAll('tbody tr')].map(row => [...row.querySelectorAll('td')].map(td => td.dataset.access === 'yes')),
    accessTools.map(([, roles]) => accessRoles.map(([id]) => roles.includes(id))));
  const portal = (await open('portal.html')).window.document;
  for (const [id, label] of Object.values(portalTabs).flat()) assert.equal(portal.getElementById('tab-' + id).textContent.trim(), label);
  assert.ok(portal.querySelector('#portal-work-start a[href="workflows.html#role-onboarding"]'));
  assert.ok(portal.querySelector('#portal-work-desk a[href="work-records.html"]'));
});
