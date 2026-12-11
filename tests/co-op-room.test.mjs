// Co-op Room: the Webmaster holds every permission for now.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {createWorker} from '../cloudflare/worker.mjs';
import {createSqliteD1} from '../scripts/sqlite-d1.mjs';
import {createTestPasskey} from './helpers/passkeys.mjs';
import * as opaque from '@serenity-kit/opaque';
import {roomCan,ROOM_ACTIONS,ROOM_PHASE,ROOM_WORKSPACE_ID,SEATS,STARTER_TASKS} from '../cloudflare/co-op-room-data.mjs';
import {governanceRecordData} from '../cloudflare/governance.mjs';

const BASE='https://ready-setco.example',NOW='2026-11-27T09:00:00.000Z';
async function okay(response,status=200){assert.equal(response.status,status,await response.clone().text());return response.json();}
function fixture(t){
  const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
  for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(`../migrations/${name}`,import.meta.url),'utf8'));
  t.after(()=>sqlite.close());const db=createSqliteD1(sqlite),sessions=[];
  const env={DB:{...db,withSession(mode){sessions.push(mode);return db;}},READY_AUTH_SECRET:randomBytes(32).toString('hex'),ASSETS:{fetch:async()=>new Response('<!doctype html><html><title>Private shell only</title></html>',{headers:{'Content-Type':'text/html'}})}};
  const worker=createWorker({now:()=>NOW});
  function client(){const jar=new Map();return {jar,async request(path,method='GET',data,origin=BASE){const request=new Request(BASE+path,{method,headers:{'CF-Connecting-IP':'192.0.2.50',Cookie:[...jar].map(([key,value])=>`${key}=${value}`).join('; '),...(origin?{Origin:origin}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});const response=await worker.fetch(request,env);const set=response.headers.get('Set-Cookie');if(set){const [key,value]=set.split(';')[0].split('=');if(set.includes('Max-Age=0'))jar.delete(key);else jar.set(key,value);}return response;}};}
  async function enrol(client,username,webmaster=false){const purpose=webmaster?'bootstrap':'register',key=createTestPasskey();const issued=await okay(await client.request(`/api/auth/${purpose}/options`,'POST',{username,displayName:`Fictional ${username}`,email:`${username}@example.test`,consentAccount:true,consentVersion:'2026-11-27',...(webmaster?{bootstrapKey:env.READY_AUTH_SECRET}:{})}));const result=await okay(await client.request(`/api/auth/${purpose}/verify`,'POST',{ceremonyId:issued.ceremonyId,response:key.registration(issued.options,{origin:BASE})}));return {...result,key};}
  return {sqlite,env,client,enrol,sessions};
}

test('the room permission rule lets only an active Webmaster act in the current phase', () => {
  assert.equal(ROOM_PHASE, 'webmaster-only');
  const webmaster = { webmaster: true, status: 'active', seats: [] };
  const committee = { webmaster: false, status: 'active', seats: ['secretary'] };
  for (const action of ROOM_ACTIONS) {
    assert.equal(roomCan(webmaster, action), true, action);
    assert.equal(roomCan(committee, action), false, action);
    assert.equal(roomCan({ ...webmaster, status: 'disabled' }, action), false, action);
    assert.equal(roomCan(null, action), false, action);
  }
  assert.equal(roomCan(webmaster, 'delete-everything'), false);
  // Ready for later, not switched on: seat holders share the work on their own seat.
  const task = { status: 'draft', details: { seat: 'secretary' } };
  assert.equal(roomCan(committee, 'claim', { phase: 'seats-filled', task }), true);
  assert.equal(roomCan(committee, 'claim', { phase: 'seats-filled', task: { status: 'draft', details: { seat: 'treasurer' } } }), false);
  assert.equal(roomCan({ webmaster: false, status: 'active', seats: [] }, 'create', { phase: 'seats-filled' }), false);
  assert.equal(roomCan(committee, 'claim', { phase: 'made-up', task }), false);
});

test('a seat record can never look like an appointment', () => {
  const workspace = { stage: 'exploring' };
  const seat = { title: 'Secretary', status: 'draft', details: { seatKey: 'secretary', seatState: 'proposed' } };
  assert.ok(governanceRecordData(seat, 'role', workspace));
  for (const extra of [{ holderName: 'Fictional person' }, { appointmentDate: '2026-12-01' }, { appointmentRef: 'Minute 1' }, { termEnd: '2027-12-01' }]) {
    assert.throws(() => governanceRecordData({ ...seat, details: { ...seat.details, ...extra } }, 'role', workspace), error => error.code === 'seat_not_appointment');
  }
  assert.throws(() => governanceRecordData({ ...seat, status: 'approved', evidenceRef: 'Minute 1' }, 'role', workspace), error => error.code === 'seat_not_appointment');
  assert.equal(SEATS.length, 5);
  assert.deepEqual(SEATS.map(item => item.key), ['webmaster', 'secretary', 'treasurer', 'directors', 'members']);
  assert.match(SEATS.find(item => item.key === 'secretary').source, /section 190/);
  assert.match(SEATS.find(item => item.key === 'treasurer').source, /Set by the rules/);
  for (const task of STARTER_TASKS) assert.match(task.body, /^Proposed step\./);
});

test('only the Webmaster can open, set up and work the Co-op Room', async t => {
  const f = fixture(t), owner = f.client(), committee = f.client(), visitor = f.client();
  assert.equal((await visitor.request('/api/admin/room')).status, 401);
  const signedOut = await visitor.request('/co-op-room.html'); assert.equal(signedOut.status, 303); assert.equal(signedOut.headers.get('Location'), '/portal.html');
  await f.enrol(owner, 'room.webmaster', true); const member = await f.enrol(committee, 'room.committee');
  const page = await owner.request('/co-op-room.html'); assert.equal(page.status, 200); assert.equal(page.headers.get('Cache-Control'), 'no-store');
  assert.equal((await committee.request('/api/admin/room')).status, 403);
  assert.equal((await committee.request('/api/admin/room/setup', 'POST', {})).status, 403);

  const empty = await okay(await owner.request('/api/admin/room'));
  assert.equal(empty.setUp, false); assert.equal(empty.phase, 'webmaster-only'); assert.equal(empty.can.setup, true);
  assert.equal((await owner.request('/api/admin/room/setup', 'POST', {}, 'https://foreign.example')).status, 403);
  await okay(await owner.request('/api/admin/room/setup', 'POST', {}));
  await okay(await owner.request('/api/admin/room/setup', 'POST', {}));
  const room = await okay(await owner.request('/api/admin/room'));
  assert.equal(room.setUp, true);
  assert.equal(room.seats.length, 5);
  assert.equal(room.tasks.length, STARTER_TASKS.length);
  assert.ok(room.seats.every(seat => seat.holder === null && seat.state === 'proposed' && seat.record && !seat.record.details.holderName && seat.record.status === 'draft'));
  assert.ok(room.tasks.every(task => task.details.proposedStep === true && task.status === 'draft' && task.can.claim));
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS total FROM governance_record_revisions WHERE workspace_id = ?').get(ROOM_WORKSPACE_ID).total, 5 + STARTER_TASKS.length);

  // Committee access to the linked workspace still cannot change the room.
  await okay(await owner.request('/api/webmaster/sites/minjerribah', 'PATCH', { name: 'Fictional local group', locality: 'Test', summary: 'Fictional only', governanceWorkspaceId: ROOM_WORKSPACE_ID, published: true, applicationsOpen: true, expectedVersion: 1 }));
  await okay(await owner.request('/api/webmaster/sites/minjerribah/roles', 'PUT', { accountId: member.identity.accountId, role: 'committee', expectedVersion: 0 }));
  assert.equal((await committee.request('/api/admin/room')).status, 403);
  assert.equal((await committee.request('/co-op-room.html')).headers.get('Location'), '/portal.html');
  const first = room.tasks[0];
  for (const action of ['claim', 'assign', 'complete', 'reopen']) assert.equal((await committee.request('/api/admin/room/tasks/' + first.id, 'POST', { action, expectedVersion: first.version, evidence: 'x', seat: 'secretary' })).status, 403, action);
  assert.equal((await committee.request('/api/admin/room/tasks', 'POST', { id: crypto.randomUUID(), title: 'Not allowed' })).status, 403);
  const listed = await okay(await committee.request('/api/admin/governance/workspaces/' + ROOM_WORKSPACE_ID + '/records?kind=task'));
  const record = listed.records[0];
  const { id, workspaceId, kind, version, createdAt, createdBy, updatedAt, updatedBy, ...fields } = record;
  const refused = await committee.request('/api/admin/governance/workspaces/' + ROOM_WORKSPACE_ID + '/records/' + id, 'PATCH', { ...fields, title: 'Changed by committee', expectedVersion: version });
  assert.equal(refused.status, 403); assert.equal((await refused.json()).code, 'room_webmaster_only');
  assert.equal((await committee.request('/api/admin/governance/workspaces/' + ROOM_WORKSPACE_ID + '/records', 'POST', { id: crypto.randomUUID(), kind: 'task', title: 'Not allowed' })).status, 403);

  // The Webmaster cannot turn a seat into an appointment through the formation workspace either.
  const seat = room.seats.find(item => item.key === 'secretary').record;
  const { id: seatId, kind: seatKind, version: seatVersion, updatedAt: a, updatedBy: b, ...seatFields } = seat;
  const appointed = await owner.request('/api/admin/governance/workspaces/' + ROOM_WORKSPACE_ID + '/records/' + seatId, 'PATCH', { ...seatFields, details: { ...seatFields.details, holderName: 'Fictional person' }, expectedVersion: seatVersion });
  assert.equal(appointed.status, 400); assert.equal((await appointed.json()).code, 'seat_not_appointment');

  // Webmaster creates, assigns, claims and completes.
  const created = await okay(await owner.request('/api/admin/room/tasks', 'POST', { id: crypto.randomUUID(), title: 'Fictional test task', seat: 'treasurer', dueDate: '2026-11-20' }), 201);
  assert.equal(created.task.details.seat, 'treasurer'); assert.equal(created.task.details.proposedStep, false);
  const assigned = await okay(await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'assign', seat: 'secretary', expectedVersion: 1 }));
  assert.equal(assigned.task.owner, 'Secretary');
  assert.equal((await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'assign', seat: 'chairperson', expectedVersion: 2 })).status, 400);
  const claimed = await okay(await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'claim', expectedVersion: 2 }));
  assert.equal(claimed.task.details.progress, 'claimed'); assert.ok(claimed.task.details.claimedBy);
  assert.equal((await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'claim', expectedVersion: 3 })).status, 409);
  assert.equal((await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'complete', evidence: '', expectedVersion: 3 })).status, 400);
  assert.equal((await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'complete', evidence: 'Fictional note', expectedVersion: 1 })).status, 409);
  const done = await okay(await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'complete', evidence: 'Fictional note', expectedVersion: 3 }));
  assert.equal(done.task.status, 'completed'); assert.equal(done.task.evidenceRef, 'Fictional note');
  const reopened = await okay(await owner.request('/api/admin/room/tasks/' + created.task.id, 'POST', { action: 'reopen', expectedVersion: 4 }));
  assert.equal(reopened.task.status, 'draft');
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS total FROM governance_record_revisions WHERE record_id = ?').get(created.task.id).total, 5);
});
