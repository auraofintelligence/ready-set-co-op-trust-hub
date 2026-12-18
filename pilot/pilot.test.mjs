import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

const read = path => readFile(new URL('../'+path, import.meta.url),'utf8');
async function enquiry(query) {
  const {window} = new JSDOM(await read('join.html'),{url:'https://readysetco-op.com/join.html?'+query,runScripts:'outside-only'});
  window.eval(await read('join.js'));
  return window;
}

test('homepage routes reach the full system even without scripts',async () => {
  const {window} = new JSDOM(await read('index.html'));
  const links = [...window.document.querySelectorAll('#take-part a')].map(a=>a.getAttribute('href'));
  for (const page of ['jobs','portal','map','site-map','formation','manage','ecosystem-links']) assert.ok(links.includes(page+'.html'));
  window.close();
});
for (const intent of ['need','offer']) test('unsubmitted '+intent+' stays private and can be withdrawn', async () => {
  const w = await enquiry('interest=resources&party=community&direction='+intent);
  const d = w.document, form = d.querySelector('#interest-form');
  assert.equal(form.elements.participantType.value,'community');
  assert.equal(d.querySelector('#resource-direction').value,intent);
  for (const choice of ['consentContact','authorityConfirmed','consentFutureHandover']) assert.equal(form.elements[choice].checked,false);
  const time = d.querySelector('#resource-time');
  time.value = '<b>private</b>';
  time.dispatchEvent(new w.Event('input'));
  const message = d.querySelector('#resource-message');
  assert.match(message.textContent,/private/);
  assert.equal(message.childElementCount,0);
  assert.ok(!w.location.href.includes('private'));
  d.querySelector('input[value=resources]').click();
  assert.equal(message.textContent,'');
  assert.ok(d.querySelector('#resource-plan').hidden);
  w.close();
});
test('ordinary enquiries have no asset conditions',async () => {
  const w=await enquiry('interest=mapping');
  assert.ok(w.document.querySelector('#resource-plan').hidden);
  assert.equal(w.document.querySelector('#resource-message').textContent,'');
  w.close();
});
