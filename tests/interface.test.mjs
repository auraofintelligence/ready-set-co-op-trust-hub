import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { randomUUID, randomInt } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const root = fileURLToPath(new URL('..', import.meta.url));
const waitFor = async (check, description, diagnostic = () => '') => {
  for (let tries = 0; tries < 150; tries++) {
    if (check()) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.fail(`Timed out: ${description}${diagnostic() ? ` (${diagnostic()})` : ''}`);
};

test('the shared menu opens one group at a time and Escape restores focus', async t => {
  const dom = new JSDOM(await readFile(path.join(root, 'index.html'), 'utf8'), { runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const { document, KeyboardEvent } = dom.window;
  dom.window.matchMedia = () => ({ addEventListener() {} });
  dom.window.eval(await readFile(path.join(root, 'script.js'), 'utf8'));

  const menu = document.querySelector('.nav-toggle');
  const [resources, cooperative] = document.querySelectorAll('.nav-group');
  menu.click();
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  resources.querySelector('summary').click();
  assert.equal(resources.open, true);
  cooperative.querySelector('summary').click();
  await waitFor(() => !resources.open, 'another group closes');
  const escape = () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  cooperative.querySelector('a').focus();
  escape();
  assert.equal(cooperative.open, false);
  assert.equal(document.activeElement, cooperative.querySelector('summary'));
  escape();
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, menu);
  menu.click();
  document.querySelector('h1').click();
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
});

test('participant and organiser interfaces persist, retry, review and export through the real local API', { timeout: 30000 }, async () => {
  await mkdir(path.join(root, '.local'), { recursive: true });
  const dataDirectory = await mkdtemp(path.join(root, '.local', 'interface-test-'));
  const origin = `http://127.0.0.1:${randomInt(20000, 29000)}`;
  const child = spawn(process.execPath, ['scripts/local-server.mjs'], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, READY_SETCO_PORT: new URL(origin).port, READY_SETCO_DATA_DIR: dataDirectory },
  });
  let output = ''; let token = ''; const windows = [];
  child.stdout.on('data', chunk => {
    output += String(chunk);
    token = /sign-in field:\r?\n([^\r\n]+)/.exec(output)?.[1] ?? '';
  });
  let serverError = '';
  let networkError = '';
  child.stderr.on('data', chunk => { serverError += String(chunk); });
  const exit = new Promise(resolve => child.once('exit', resolve));
  try {
    await waitFor(() => token || child.exitCode !== null, 'local server startup');
    assert.ok(token, `Local test server failed: ${serverError}`);
    async function page(filename, query = '') {
      const dom = new JSDOM(await readFile(path.join(root, filename), 'utf8'), { url: `${origin}/${filename}${query}`, runScripts: 'outside-only' });
      windows.push(dom.window);
      dom.window.HTMLElement.prototype.scrollIntoView = () => {};
      dom.window.crypto.randomUUID = randomUUID;
      dom.window.fetch = (url, options = {}) => {
        const headers = new Headers(options.headers);
        if (options.method && options.method !== 'GET') headers.set('Origin', origin);
        return fetch(new URL(url, origin), { ...options, headers }).catch(error => {
          networkError = `${error.message}; ${error.cause?.code || error.cause?.message || 'no additional network detail'}`;
          throw error;
        });
      };
      await dom.window.eval(await readFile(path.join(root, 'operations-config.js'), 'utf8'));
      return dom.window;
    }
    const guest = await page('join.html');
    let loseFirstReply = true;
    const realFetch = guest.fetch;
    guest.fetch = async (...args) => {
      const response = await realFetch(...args);
      if (loseFirstReply && response.ok) { loseFirstReply = false; throw new Error('Test connection lost after saving.'); }
      return response;
    };
    guest.eval(await readFile(path.join(root, 'join.js'), 'utf8'));
    const form = guest.document.querySelector('#interest-form');
    const demo = guest.document.querySelector('#try-a-lesson');
    assert.equal(demo.querySelector('#join-demo-read').hidden, false);
    demo.querySelector('[data-demo-target="join-demo-try"]').click();
    assert.equal(demo.querySelector('#join-demo-read').hidden, true);
    assert.equal(demo.querySelector('#join-demo-try').hidden, false);
    demo.querySelector('[value=move]').click();
    assert.match(demo.querySelector('#join-demo-feedback').textContent, /another go/);
    demo.querySelector('[value=check]').click();
    assert.equal(demo.querySelector('#join-demo-feedback').dataset.correct, 'true');
    assert.equal(guest.localStorage.length, 0);
    const field = name => form.elements.namedItem(name);
    const submit = () => form.dispatchEvent(new guest.Event('submit', { bubbles: true, cancelable: true }));
    field('name').value = 'Fictional Conference Host';
    field('email').value = 'host@example.test';
    form.querySelector('[name=participantType][value=business]').click();
    assert.equal(guest.document.querySelector('#organisation-fields').hidden, false);
    assert.equal(field('organisation').required, true);
    field('organisation').value = 'Fictional Island Events';
    field('authorityConfirmed').checked = true;
    field('consentContact').checked = true;
    submit();
    assert.match(guest.document.querySelector('#intake-status').textContent, /at least one interest/);
    form.querySelector('[name=interests][value=events]').checked = true;
    form.querySelector('[name=interests][value=media]').checked = true;
    form.querySelector('[name=interests][value=support]').checked = true;
    submit();
    await waitFor(() => guest.document.querySelector('#intake-status').textContent.includes('connection lost'), 'lost response displayed truthfully', () => `Displayed status: ${guest.document.querySelector('#intake-status').textContent}; network: ${networkError || 'no failure'}`);
    assert.equal(guest.document.querySelector('#send-interest').disabled, false);
    submit();
    await waitFor(() => guest.document.querySelector('#intake-status').dataset.kind === 'success', 'confirmed receipt');
    assert.match(guest.document.querySelector('#intake-status').textContent, /Fictional Conference Host/);
    assert.equal(guest.document.querySelector('#send-interest').disabled, true);
    assert.equal(guest.document.querySelector('#download-receipt').hidden, false);
    assert.equal(guest.localStorage.length, 0, 'No contact details in localStorage');
    assert.equal(guest.sessionStorage.length, 0, 'No contact details in sessionStorage');

    const unauthenticated = await fetch(`${origin}/api/admin/participants`);
    assert.equal(unauthenticated.status, 401);
    const organiser = await page('manage.html');
    organiser.eval(await readFile(path.join(root, 'manage.js'), 'utf8'));
    const login = organiser.document.querySelector('#local-login-form');
    login.elements.namedItem('token').value = token;
    login.dispatchEvent(new organiser.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => organiser.document.querySelector('#review-count').textContent.includes('1 matching record'), 'private list');
    assert.equal(login.elements.namedItem('token').value, '', 'Token cleared from input');
    const recordButton = organiser.document.querySelector('#participants button');
    assert.equal(recordButton.textContent, 'Fictional Conference Host');
    recordButton.click();
    const review = organiser.document.querySelector('#participant-review');
    review.elements.namedItem('status').value = 'pilot_partner';
    review.elements.namedItem('notes').value = 'Fictional pilot discussion recorded for interface test.';
    review.dispatchEvent(new organiser.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => organiser.document.querySelector('#review-status').textContent.includes('Review saved'), 'saved organiser review');
    const privateExport = await (await fetch(`${origin}/api/admin/export`, { headers: { Authorization: `Bearer ${token}` } })).json();
    assert.equal(privateExport.participants.length, 1, 'Lost response retry creates no duplicate');
    assert.equal(privateExport.participants[0].status, 'pilot_partner');
    assert.equal(privateExport.participants[0].initialOperatingEntityId, 'sbt');
    assert.equal(privateExport.participants[0].consentFutureHandover, false, 'Optional consent remains off by default');
    assert.deepEqual(privateExport.participants[0].interests, ['events', 'media', 'support'], 'The rebuilt public service choices survive intake and private export');
    assert.equal(privateExport.auditEvents.length, 2, 'One intake and one review audit event');
    assert.equal(organiser.localStorage.length, 0, 'No admin token/records in localStorage');
    assert.equal(organiser.sessionStorage.length, 0, 'No admin token/records in sessionStorage');

    const backpacker = await page('join.html', '?interest=working_holiday');
    backpacker.eval(await readFile(path.join(root, 'join.js'), 'utf8'));
    const workForm = backpacker.document.querySelector('#interest-form');
    const workField = name => workForm.elements.namedItem(name);
    assert.equal(backpacker.document.querySelector('#backpacker-enquiry').hidden, false);
    assert.equal(workField('participantType').value, 'worker');
    assert.deepEqual([...workForm.querySelectorAll('[name=interests]:checked')].map(input => input.value), ['working_holiday']);
    assert.equal(workField('consentContact').checked, false, 'Arriving through the working holiday path does not give contact consent');
    assert.equal(workField('consentFutureHandover').checked, false);
    workField('name').value = 'Fictional Working Holiday Visitor';
    workField('email').value = 'visitor@example.test';
    workField('offer').value = 'Available next month for paid guest services. Previous hospitality experience.';
    workForm.dispatchEvent(new backpacker.Event('submit', { bubbles: true, cancelable: true }));
    assert.equal(backpacker.document.querySelector('#intake-status').hidden, true, 'The required consent prevents sending');
    workField('consentContact').checked = true;
    workForm.dispatchEvent(new backpacker.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => backpacker.document.querySelector('#intake-status').dataset.kind === 'success', 'working holiday enquiry saved');
    const workExport = await (await fetch(`${origin}/api/admin/export`, { headers: { Authorization: `Bearer ${token}` } })).json();
    const workRecord = workExport.participants.find(record => record.email === 'visitor@example.test');
    assert.equal(workExport.participants.length, 2);
    assert.deepEqual(workRecord.interests, ['working_holiday']);
    assert.equal(workRecord.participantType, 'worker');
    assert.equal(workRecord.offer, workField('offer').value);
    assert.equal(workRecord.status, 'interest', 'An enquiry is not a placement or visa approval');
    assert.equal(workRecord.consentFutureHandover, false);
    await organiser.document.querySelector('#review-filter').dispatchEvent(new organiser.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => organiser.document.querySelector('#review-count').textContent.includes('2 matching records'), 'organiser sees working holiday enquiry');
    [...organiser.document.querySelectorAll('#participants button')].find(button => button.textContent === 'Fictional Working Holiday Visitor').click();
    assert.match(organiser.document.querySelector('#participant-summary').textContent, /Working holiday \/ specified-work enquiry/);

    const volunteer = await page('join.html', '?interest=volunteering&topic=Community%20gardens#interest-title');
    volunteer.eval(await readFile(path.join(root, 'join.js'), 'utf8'));
    const volunteerForm = volunteer.document.querySelector('#interest-form');
    const volunteerField = name => volunteerForm.elements.namedItem(name);
    assert.deepEqual([...volunteerForm.querySelectorAll('[name=interests]:checked')].map(input => input.value), ['volunteering']);
    assert.match(volunteerField('offer').value, /Community gardens/);
    assert.equal(volunteerField('consentContact').checked, false);
    assert.equal(volunteerField('consentFutureHandover').checked, false);
    volunteerField('name').value = 'Fictional Garden Volunteer';
    volunteerField('email').value = 'garden@example.test';
    volunteerField('participantType').value = 'resident';
    volunteerField('consentContact').checked = true;
    volunteerForm.dispatchEvent(new volunteer.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => volunteer.document.querySelector('#intake-status').dataset.kind === 'success', 'topic enquiry saved');
    const pathwayExport = await (await fetch(`${origin}/api/admin/export`, { headers: { Authorization: `Bearer ${token}` } })).json();
    const pathwayRecord = pathwayExport.participants.find(record => record.email === 'garden@example.test');
    assert.deepEqual(pathwayRecord.interests, ['volunteering']);
    assert.equal(pathwayRecord.offer, volunteerField('offer').value.trim());

    const club = await page('join.html', '?party=community&interest=custom_software#interest-title');
    club.eval(await readFile(path.join(root, 'join.js'), 'utf8'));
    const softwareForm = club.document.querySelector('#interest-form');
    const clubField = name => softwareForm.elements.namedItem(name);
    assert.equal(clubField('participantType').value, 'community');
    assert.equal(club.document.querySelector('#software-plan').hidden, false);
    assert.equal(club.document.querySelector('#resource-plan').hidden, true);
    assert.equal(softwareForm.querySelectorAll('[name=softwareTopics]:checked').length, 0);
    for (const key of ['authorityConfirmed','consentContact','consentFutureHandover']) assert.equal(clubField(key).checked, false);
    club.document.querySelector('#software-task').value = 'Avoid entering rosters twice';
    const topics = softwareForm.querySelectorAll('[name=softwareTopics]');
    topics[1].click();
    topics[2].click();
    const software = softwareForm.querySelector('[value=custom_software]');
    software.click();
    assert.ok(club.document.querySelector('#software-plan').disabled);
    assert.equal(club.document.querySelector('#resource-message').textContent, '');
    software.click();
    const preview = club.document.querySelector('#resource-message').textContent;
    assert.match(preview, /rosters twice/);
    assert.match(preview, /outage/);
    assert.match(preview, /Straddie Noticeboard Network/);
    assert.doesNotMatch(preview, /Connect the tools/);
    clubField('name').value = 'Software intake test';
    clubField('email').value = 'software@example.test';
    clubField('organisation').value = 'Test';
    clubField('authorityConfirmed').checked = true;
    clubField('consentContact').checked = true;
    softwareForm.dispatchEvent(new club.Event('submit', {bubbles:true,cancelable:true}));
    await waitFor(() => club.document.querySelector('#intake-status').dataset.kind === 'success', 'software enquiry saved');
    const clubExport = await (await fetch(origin+'/api/admin/export', { headers: { Authorization: 'Bearer '+token } })).json();
    const record = clubExport.participants.find(p=>p.email==='software@example.test');
    assert.deepEqual(record.interests,['custom_software']);
    assert.equal(record.offer,preview);
    assert.equal(record.consentFutureHandover,false);
    organiser.document.querySelector('#review-filter').dispatchEvent(new organiser.Event('submit',{bubbles:true,cancelable:true}));
    const findClub = () => [...organiser.document.querySelectorAll('#participants button')].find(button => button.textContent === 'Software intake test');
    await waitFor(findClub, 'organiser sees software enquiry');
    findClub().click();
    assert.match(organiser.document.querySelector('#participant-summary').textContent, /Custom software/);
    assert.match(organiser.document.querySelector('#participant-summary').textContent, /rosters twice/);
  } finally {
    for (const window of windows) window.close();
    child.kill('SIGTERM');
    await exit;
    const relative = path.relative(path.join(root, '.local'), dataDirectory);
    if (!relative.startsWith('..') && path.basename(dataDirectory).startsWith('interface-test-')) await rm(dataDirectory, { recursive: true, force: true });
  }
});

