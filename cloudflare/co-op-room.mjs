// Co-op Room API. Routes live under /api/admin/room so the existing organiser
// sign in gate applies first. Every write goes into governance_records with a
// revision, so the history is kept the same way as the formation workspace.
import { governanceRecordData, GovernanceError } from './governance.mjs';
import { ROOM_WORKSPACE_ID, ROOM_PHASE, ROOM_ACTIONS, SEATS, SEAT_KEYS, STARTER_TASKS, seatByKey, roomCan } from './co-op-room-data.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rows = result => result?.results ?? [];
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
const fail = (status, code, message) => { throw new GovernanceError(status, code, message); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export const NOT_BUILT = [
  { key: 'admission', title: 'Admitting members', note: 'Not built. Membership needs a registered co-op and its own admission decision.' },
  { key: 'registration', title: 'Legal registration status', note: 'Not built. Ready SET Co-op is not registered.' },
  { key: 'votes', title: 'Votes and ballots', note: 'Not built. No vote on this site has legal effect.' },
  { key: 'elections', title: 'Elections to seats', note: 'Not built. Seats here are proposals and are all empty.' },
];

const WORKSPACE = {
  name: 'Ready SET Co-op Co-op Room (proposed)', locality: 'Minjerribah (North Stradbroke Island)', jurisdiction: 'QLD', cooperativeType: 'undecided',
  purpose: 'Private working room for forming Ready SET Co-op. Proposed only. The co-op is not registered and has no admitted members.',
  stage: 'exploring', registrationRef: '', registrationDate: '',
};

function viewerOf(identity) {
  // Seats are not linked to accounts yet, so nobody holds one.
  return identity ? { webmaster: identity.webmaster === true, status: identity.status || 'active', seats: [] } : null;
}
function require(identity, action, task = null) {
  if (!identity) fail(401, 'sign_in_required', 'Sign in through the member portal to use the Co-op Room.');
  if (!roomCan(viewerOf(identity), action, { phase: ROOM_PHASE, task })) fail(403, 'room_webmaster_only', 'Only the Webmaster can do this in the Co-op Room for now.');
}
function brisbaneDate(now) { return new Date(Date.parse(now) + 10 * 3600000).toISOString().slice(0, 10); }
function fromRow(row) { return { id: row.id, kind: row.kind, ...JSON.parse(row.data_json), version: row.version, updatedAt: row.updated_at, updatedBy: row.updated_by }; }

function seatRecord(seat) {
  return { title: seat.title, status: 'draft', owner: '', dueDate: '', sourceRef: seat.sourceUrl || seat.source, evidenceRef: '',
    body: 'Proposed seat. Empty. This is not an appointment and gives no sign in access.',
    details: { roleName: seat.title, seatKey: seat.key, seatState: 'proposed', legalSource: seat.source, ...(seat.sourceUrl ? { sourceUrl: seat.sourceUrl } : {}), requirement: seat.requirement, duties: seat.duties.join('\n') } };
}
function starterRecord(task) {
  const seat = seatByKey(task.seat);
  return { title: task.title, status: 'draft', owner: seat.title, dueDate: '', sourceRef: task.sourceRef, evidenceRef: '', body: task.body,
    details: { seat: task.seat, roleRef: seat.id, proposedStep: true, progress: 'open', completionCriteria: task.completionCriteria, ...(task.sourceRef.endsWith('#rule-workbook') ? { ruleRef: task.sourceRef } : {}) } };
}

async function loadWorkspace(db) {
  const row = await db.prepare('SELECT * FROM governance_workspaces WHERE id = ?').bind(ROOM_WORKSPACE_ID).first();
  return row ? { id: row.id, ...JSON.parse(row.data_json), version: row.version } : null;
}
async function loadRecords(db) {
  const result = await db.prepare('SELECT * FROM governance_records WHERE workspace_id = ? ORDER BY created_at, id LIMIT 500').bind(ROOM_WORKSPACE_ID).all();
  return rows(result).map(fromRow);
}

function insertRecord(db, id, kind, data, actor, now) {
  const operation = crypto.randomUUID(), payload = JSON.stringify({ kind, ...data });
  const snapshot = { id, workspaceId: ROOM_WORKSPACE_ID, kind, ...data, version: 1, createdAt: now, createdBy: actor, updatedAt: now, updatedBy: actor };
  return [
    db.prepare('INSERT INTO governance_records (id, workspace_id, kind, title, status, data_json, original_payload_json, version, created_at, created_by, updated_at, updated_by, last_operation_id) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(id, ROOM_WORKSPACE_ID, kind, data.title, data.status, JSON.stringify(data), payload, now, actor, now, actor, operation),
    db.prepare('INSERT INTO governance_record_revisions (id, workspace_id, record_id, version, actor, created_at, snapshot_json) SELECT ?, workspace_id, id, version, ?, ?, ? FROM governance_records WHERE workspace_id = ? AND id = ? AND last_operation_id = ?')
      .bind(operation, actor, now, JSON.stringify(snapshot), ROOM_WORKSPACE_ID, id, operation),
  ];
}

async function setup(db, actor, now) {
  const operation = crypto.randomUUID(), payload = JSON.stringify(WORKSPACE);
  const snapshot = { id: ROOM_WORKSPACE_ID, ...WORKSPACE, version: 1, createdAt: now, createdBy: actor, updatedAt: now, updatedBy: actor };
  const workspace = { ...WORKSPACE };
  const statements = [
    db.prepare('INSERT INTO governance_workspaces (id, name, jurisdiction, stage, data_json, original_payload_json, version, created_at, created_by, updated_at, updated_by, last_operation_id) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(ROOM_WORKSPACE_ID, WORKSPACE.name, WORKSPACE.jurisdiction, WORKSPACE.stage, payload, payload, now, actor, now, actor, operation),
    db.prepare('INSERT INTO governance_workspace_revisions (id, workspace_id, version, actor, created_at, snapshot_json) SELECT ?, id, version, ?, ?, ? FROM governance_workspaces WHERE id = ? AND last_operation_id = ?')
      .bind(operation, actor, now, JSON.stringify(snapshot), ROOM_WORKSPACE_ID, operation),
  ];
  for (const seat of SEATS) statements.push(...insertRecord(db, seat.id, 'role', governanceRecordData(seatRecord(seat), 'role', workspace), actor, now));
  for (const task of STARTER_TASKS) statements.push(...insertRecord(db, task.id, 'task', governanceRecordData(starterRecord(task), 'task', workspace), actor, now));
  await db.batch(statements);
}

async function updateTask(db, previous, data, version, actor, now) {
  const operation = crypto.randomUUID();
  const snapshot = { ...previous, workspaceId: ROOM_WORKSPACE_ID, ...data, version: version + 1, updatedAt: now, updatedBy: actor };
  const result = await db.batch([
    db.prepare('UPDATE governance_records SET title = ?, status = ?, data_json = ?, version = version + 1, updated_at = ?, updated_by = ?, last_operation_id = ? WHERE workspace_id = ? AND id = ? AND version = ?')
      .bind(data.title, data.status, JSON.stringify(data), now, actor, operation, ROOM_WORKSPACE_ID, previous.id, version),
    db.prepare('INSERT INTO governance_record_revisions (id, workspace_id, record_id, version, actor, created_at, snapshot_json) SELECT ?, workspace_id, id, version, ?, ?, ? FROM governance_records WHERE workspace_id = ? AND id = ? AND last_operation_id = ?')
      .bind(operation, actor, now, JSON.stringify(snapshot), ROOM_WORKSPACE_ID, previous.id, operation),
    db.prepare('SELECT * FROM governance_records WHERE workspace_id = ? AND id = ?').bind(ROOM_WORKSPACE_ID, previous.id),
  ]);
  const row = rows(result[2])[0];
  if (row.last_operation_id !== operation) fail(409, 'version_conflict', 'This task has changed. Refresh the room before trying again.');
  return fromRow(row);
}

function plainText(source, key, max) {
  const value = source[key] ?? '';
  if (typeof value !== 'string' || value.length > max) fail(400, 'invalid_fields', 'Check ' + key + '.');
  return value.trim();
}
function taskChange(previous, source, identity) {
  const action = source.action;
  const { id, kind, version, updatedAt, updatedBy, ...current } = previous;
  const details = { ...current.details };
  const next = { ...current, details };
  if (action === 'assign') {
    const seat = source.seat ?? '';
    if (seat !== '' && !SEAT_KEYS.includes(seat)) fail(400, 'invalid_fields', 'Choose one of the five seats.');
    if (seat) { details.seat = seat; details.roleRef = seatByKey(seat).id; next.owner = seatByKey(seat).title; } else { delete details.seat; delete details.roleRef; next.owner = ''; }
    delete details.claimedBy; if (next.status !== 'completed') details.progress = 'open';
  } else if (action === 'claim') {
    if (details.claimedBy) fail(409, 'already_claimed', 'Someone has already claimed this task.');
    if (next.status === 'completed') fail(409, 'already_done', 'This task is already done.');
    details.claimedBy = String(identity.displayName || identity.username || 'Webmaster').slice(0, 160); details.progress = 'claimed';
  } else if (action === 'complete') {
    const evidence = plainText(source, 'evidence', 600);
    if (!evidence) fail(400, 'evidence_required', 'Write what shows this task is done, for example a minute or a file name.');
    next.status = 'completed'; next.evidenceRef = evidence; details.progress = 'done';
  } else if (action === 'reopen') {
    next.status = 'draft'; next.evidenceRef = ''; details.progress = details.claimedBy ? 'claimed' : 'open';
  }
  return next;
}

export async function handleRoomRequest(request, env, { identity, actor, now, readJSON }) {
  const url = new URL(request.url);
  if (!/^\/api\/admin\/room(?:\/|$)/.test(url.pathname)) return null;
  try {
    if (!identity) fail(401, 'sign_in_required', 'Sign in through the member portal to use the Co-op Room.');
    const db = env.DB;
    const path = url.pathname.replace(/\/$/, '');
    if (path === '/api/admin/room' && request.method === 'GET') {
      const viewer = viewerOf(identity);
      if (!viewer.webmaster) fail(403, 'room_webmaster_only', 'Only the Webmaster can open the Co-op Room for now.');
      const workspace = await loadWorkspace(db), records = workspace ? await loadRecords(db) : [];
      const can = Object.fromEntries(ROOM_ACTIONS.map(action => [action, roomCan(viewer, action, { phase: ROOM_PHASE })]));
      const seats = SEATS.map(seat => ({ ...seat, record: records.find(record => record.kind === 'role' && record.details?.seatKey === seat.key) || null, holder: null, state: 'proposed' }));
      const order = new Map(STARTER_TASKS.map((task, index) => [task.id, index]));
      const tasks = records.filter(record => record.kind === 'task').sort((a, b) => (order.get(a.id) ?? 1000) - (order.get(b.id) ?? 1000)).map(task => ({ ...task, can: Object.fromEntries(['assign', 'claim', 'complete', 'reopen'].map(action => [action, roomCan(viewer, action, { phase: ROOM_PHASE, task })])) }));
      return json({ phase: ROOM_PHASE, today: brisbaneDate(now), setUp: Boolean(workspace), workspace, seats, tasks, can, notBuilt: NOT_BUILT });
    }
    if (path === '/api/admin/room/setup' && request.method === 'POST') {
      require(identity, 'setup');
      await setup(db, actor, now);
      return json({ setUp: true }, 200);
    }
    if (path === '/api/admin/room/tasks' && request.method === 'POST') {
      require(identity, 'create');
      if (!await loadWorkspace(db)) fail(409, 'room_not_set_up', 'Set up the Co-op Room first.');
      const source = await readJSON();
      if (!object(source) || typeof source.id !== 'string' || !UUID.test(source.id)) fail(400, 'invalid_reference', 'Check the task reference.');
      const seat = source.seat || '';
      if (seat && !SEAT_KEYS.includes(seat)) fail(400, 'invalid_fields', 'Choose one of the five seats.');
      const data = governanceRecordData({ title: source.title, status: 'draft', owner: seat ? seatByKey(seat).title : '', dueDate: source.dueDate || '', sourceRef: source.sourceRef || '', evidenceRef: '', body: source.body || '',
        details: { ...(seat ? { seat, roleRef: seatByKey(seat).id } : {}), proposedStep: false, progress: 'open', ...(source.ruleRef ? { ruleRef: source.ruleRef } : {}) } }, 'task', WORKSPACE);
      const taskId = source.id.toLowerCase();
      await db.batch(insertRecord(db, taskId, 'task', data, actor, now));
      const row = await db.prepare('SELECT * FROM governance_records WHERE workspace_id = ? AND id = ?').bind(ROOM_WORKSPACE_ID, taskId).first();
      if (!row || row.kind !== 'task' || JSON.parse(row.data_json).title !== data.title) fail(409, 'submission_conflict', 'This task reference is already used. Refresh the room.');
      return json({ task: fromRow(row) }, 201);
    }
    const match = /^\/api\/admin\/room\/tasks\/([^/]+)$/.exec(path);
    if (match && request.method === 'POST') {
      if (!UUID.test(match[1])) fail(400, 'invalid_reference', 'Check the task reference.');
      const source = await readJSON();
      if (!object(source) || !['assign', 'claim', 'complete', 'reopen'].includes(source.action)) fail(400, 'invalid_action', 'Choose assign, claim, complete or reopen.');
      if (!Number.isSafeInteger(source.expectedVersion) || source.expectedVersion < 1) fail(400, 'version_required', 'Refresh the room before saving changes.');
      const row = await db.prepare("SELECT * FROM governance_records WHERE workspace_id = ? AND id = ? AND kind = 'task'").bind(ROOM_WORKSPACE_ID, match[1].toLowerCase()).first();
      if (!row) { require(identity, source.action); fail(404, 'task_not_found', 'The task was not found.'); }
      const previous = fromRow(row);
      require(identity, source.action, previous);
      const data = governanceRecordData(taskChange(previous, source, identity), 'task', WORKSPACE);
      return json({ task: await updateTask(db, previous, data, source.expectedVersion, actor, now) });
    }
    fail(404, 'not_found', 'The Co-op Room action was not found.');
  } catch (error) {
    if (error instanceof GovernanceError) return json({ error: error.message, code: error.code }, error.status);
    if (/no such table:\s*(?:main\.)?governance_/i.test(String(error?.message ?? ''))) return json({ error: 'The Co-op Room is waiting for its database update.', code: 'governance_setup_required' }, 503);
    throw error;
  }
}
