import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleWorkRequest } from '../cloudflare/work-roles.mjs';
import { createSqliteD1 } from '../scripts/sqlite-d1.mjs';

const id = n => '50000000-0000-4000-8000-' + String(n).padStart(12, '0');
const [webmaster, committee, applicant, host, stranger] = [1, 2, 3, 4, 5].map((n, index) => ({
  accountId: id(n), username: ['webmaster', 'committee', 'applicant', 'host', 'stranger'][index],
  status: 'active', webmaster: n === 1,
}));
const now = '2026-11-29T10:00:00.000Z';
const draft = {
  id: id(90), siteId: 'minjerribah', hostUsername: 'host', kind: 'paid',
  title: 'Guest service assistant', organisation: 'Island host', location: 'Minjerribah', supervisor: 'Shift lead',
  duties: 'Greet visitors on Saturday morning.', terms: 'Paid shift. Host confirms pay and site induction.',
  recordReviewOn: '2027-06-01', checks: [{ category: 'licence', label: 'Required current licence' }],
};

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const migrations = new URL('../migrations/', import.meta.url);
  for (const name of readdirSync(migrations).filter(file => file.endsWith('.sql')).sort()) {
    sqlite.exec(readFileSync(new URL(name, migrations), 'utf8'));
  }
  t.after(() => sqlite.close());
  for (const actor of [webmaster, committee, applicant, host, stranger]) {
    sqlite.prepare("INSERT INTO member_accounts (id,username,display_name,email,status,webmaster,created_at,updated_at,created_by,original_payload_json,last_operation_id) " +
      "VALUES (?,?,?,?,'active',?,?,?,'test','{}','test')").run(actor.accountId, actor.username, actor.username, actor.username + '@example.test', Number(actor.webmaster), now, now);
  }
  sqlite.prepare("INSERT INTO member_site_roles(site_id,account_id,role,created_at,updated_at,updated_by,write_id) VALUES('minjerribah',?,'committee',?,?,'test','test')")
    .run(committee.accountId, now, now);
  const db = createSqliteD1(sqlite);
  const api = (identity, path, method = 'GET', data, time = now) =>
    handleWorkRequest(new Request('https://ready-setco.example/api/work' + path, { method }), db, {
      identity, now: time, readJSON: async () => data,
    });
  const proof = (owner, n, status, expires) => {
    sqlite.prepare("INSERT INTO learning_evidence(id,account_id,category,label,issuer,consent_version,status,method,expires_on,reviewed_by,reviewed_at,version,created_at,updated_at,write_id) " +
      "VALUES (?,?,'licence','Site licence','Registry','test',?,'issuer',?,?,?,1,?,?,'test')").run(id(n), owner.accountId, status, expires, webmaster.accountId, now, now, now);
  };
  return { api, proof, sqlite };
}

test('only the named host sees a consented, approved referral with current evidence', async t => {
  const { api, proof, sqlite } = fixture(t);
  await assert.rejects(api(null, '/roles'), { status: 401 });
  await assert.rejects(api(stranger, '/roles', 'POST', draft), { status: 404 });
  assert.equal((await api(committee, '/roles', 'POST', draft)).status, 201);
  assert.equal((await (await api(committee, '/desk')).json()).roles[0].status, 'draft');
  assert.deepEqual((await (await api(stranger, '/roles')).json()).roles, []);
  await assert.rejects(api(committee, '/roles/' + draft.id + '/state', 'PATCH', { action: 'open', expectedVersion: 1 }), { status: 404 });
  await api(webmaster, '/roles/' + draft.id + '/state', 'PATCH', { action: 'open', expectedVersion: 1 });
  const open = (await (await api(stranger, '/roles')).json()).roles[0];
  assert.equal(open.organisation, draft.organisation);
  assert.equal(open.hostUsername, undefined);
  assert.equal(open.recordReviewOn, undefined);
  proof(stranger, 9, 'verified', '2026-12-31');
  proof(applicant, 10, 'submitted', '2026-12-31');
  const apply = '/roles/' + draft.id + '/apply';
  const submission = { contact: 'applicant@example.test', selected: [id(10)], consent: true };
  await assert.rejects(api(applicant, apply, 'POST', { ...submission, consent: false }), { status: 400 });
  await assert.rejects(api(applicant, apply, 'POST', { ...submission, selected: [id(9)] }), { status: 400 });
  const { id: referral } = await (await api(applicant, apply, 'POST', submission)).json();
  assert.equal((await api(applicant, apply, 'POST', submission)).status, 200);
  const item = '/referrals/' + referral;
  const hostView = '/referrals?view=host';
  assert.deepEqual((await (await api(host, hostView)).json()).referrals, []);
  await assert.rejects(api(committee, '/referrals?view=review'), { status: 404 });
  await assert.rejects(api(webmaster, item, 'PATCH', { action: 'referred', expectedVersion: 1 }), { code: 'work_proof_required' });
  await api(webmaster, item, 'PATCH', { action: 'more_info', expectedVersion: 1, note: 'Please wait for the licence check.' });
  assert.equal((await (await api(applicant, '/referrals')).json()).referrals[0].note, 'Please wait for the licence check.');
  sqlite.prepare("UPDATE learning_evidence SET status='verified' WHERE id=?").run(id(10));
  assert.equal((await api(applicant, apply, 'POST', submission)).status, 201);
  await api(webmaster, item, 'PATCH', { action: 'referred', expectedVersion: 3 });
  assert.deepEqual((await (await api(stranger, hostView)).json()).referrals, []);
  assert.deepEqual((await (await api(committee, hostView)).json()).referrals, []);
  const shared = (await (await api(host, hostView)).json()).referrals[0];
  assert.equal(shared.contact, submission.contact);
  assert.equal(shared.proof[0].label, 'Site licence');
  assert.equal(shared.proof[0].id, undefined);
  assert.equal(shared.selected, undefined);
  assert.equal(shared.note, undefined);
  await assert.rejects(api(stranger, item, 'PATCH', { action: 'confirmed', expectedVersion: 4, confirmed: true }), { status: 404 });
  await assert.rejects(api(host, item, 'PATCH', { action: 'confirmed', expectedVersion: 4, confirmed: true }, '2027-01-01T00:01:00.000Z'), { status: 409 });
  await api(host, item, 'PATCH', { action: 'confirmed', expectedVersion: 4, confirmed: true });
  assert.equal((await (await api(applicant, '/referrals')).json()).referrals[0].status, 'confirmed');
  sqlite.prepare("UPDATE learning_evidence SET status='revoked',version=version+1 WHERE id=?").run(id(10));
  assert.deepEqual((await (await api(host, hostView)).json()).referrals, []);
  await api(applicant, item, 'PATCH', { action: 'withdrawn', expectedVersion: 5 });
  assert.deepEqual((await (await api(host, hostView)).json()).referrals, []);
  const log = sqlite.prepare("SELECT action FROM work_history WHERE record_type='referral' ORDER BY record_version").all();
  assert.deepEqual(log.map(row => row.action), ['submitted', 'more_info', 'submitted', 'referred', 'confirmed', 'withdrawn']);
});
