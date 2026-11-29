import { LearningRequestError } from './learning.mjs';

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const GROUP = /^[a-z0-9][a-z0-9-]{0,63}$/;
const categories = ['work_rights', 'licence', 'qualification', 'english', 'skill'];
const kinds = ['paid', 'volunteer', 'placement'];
const consentVersion = 'work-referral-v1';
const pageSize = 20;
const brisbaneDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Australia/Brisbane' });

const fail = (status, code, message) => { throw new LearningRequestError(status, code, message); };
const missing = () => fail(404, 'work_not_found', 'This role or referral is unavailable to your account.');
const invalid = message => fail(400, 'work_fields', message);
const conflict = () => fail(409, 'work_conflict', 'The record or its checks have changed. Reload the desk before trying again.');
const version = value => Number.isSafeInteger(value) && value > 0;
const json = (value, status = 200) => Response.json(value, { status });
const readObject = (data, fields) => {
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some(key => !fields.includes(key))) {
    invalid('This form contains an unexpected field.');
  }
};
const text = (value, length, label) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > length) {
    invalid('Enter ' + label + ' in up to ' + length + ' characters.');
  }
  return value.trim();
};
const date = value => {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) invalid('Choose a valid record review date.');
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) invalid('Choose a valid record review date.');
  return value;
};
const roleFields = ['hostUsername', 'kind', 'title', 'organisation', 'location', 'supervisor', 'duties', 'terms', 'recordReviewOn', 'checks'];
const activeActor = "EXISTS(SELECT 1 FROM member_accounts a WHERE a.id=? AND a.status='active')";
const webmaster = "EXISTS(SELECT 1 FROM member_accounts a WHERE a.id=? AND a.status='active' AND a.webmaster=1)";
const canDraft = "EXISTS(SELECT 1 FROM member_accounts a WHERE a.id=? AND a.status='active' AND " +
  "(a.webmaster=1 OR EXISTS(SELECT 1 FROM member_site_roles g WHERE g.account_id=a.id AND g.site_id=? AND g.role='committee')))";
const roleColumns = 'r.*,s.name AS site_name';
const roleTables = 'work_roles r JOIN member_sites s ON s.id=r.site_id JOIN member_accounts h ON h.id=r.host_id';
const referralColumns = 'f.*,r.site_id,r.status AS role_status,r.kind,r.details,r.host_id,a.display_name AS applicant_name,a.status AS applicant_status';
const referralTables = 'work_referrals f JOIN work_roles r ON r.id=f.role_id JOIN member_accounts a ON a.id=f.applicant_id';

function extractRole(row, forDesk = false) {
  const { recordReviewOn, ...details } = JSON.parse(row.details);
  return {
    id: row.id, siteId: row.site_id, siteName: row.site_name, kind: row.kind, status: row.status,
    ...details, ...(forDesk ? { recordReviewOn, version: row.version } : {}),
  };
}

function proofSummary(row) {
  return {
    id: row.id, label: row.label, issuer: row.issuer, method: row.method, checkedAt: row.reviewed_at,
    expiresOn: row.expires_on, version: row.version,
  };
}

// Bind the reviewed evidence versions to the write so a revocation between read and write is respected.
const proofCurrent = "NOT EXISTS(SELECT 1 FROM json_each(?) chosen WHERE NOT EXISTS(" +
  "SELECT 1 FROM learning_evidence e WHERE e.id=json_extract(chosen.value,'$.id') AND e.account_id=? " +
  "AND e.version=json_extract(chosen.value,'$.version') AND e.status='verified' AND (e.expires_on IS NULL OR e.expires_on>=?)))";

function unpackReferral(row, view) {
  const details = JSON.parse(row.details);
  const shared = row.shared_checks ? JSON.parse(row.shared_checks) : [];
  const base = {
    id: row.id, roleId: row.role_id, status: row.status, version: row.version, kind: row.kind, title: details.title,
    organisation: details.organisation, updatedAt: row.updated_at, consentedAt: row.consented_at,
  };
  if (view === 'host') return {
    ...base, applicant: row.applicant_name, contact: row.contact,
    proof: shared.map(({ id, version, ...result }) => result),
  };
  return {
    ...base, note: row.review_note, selected: JSON.parse(row.selected_checks), roleOpen: row.role_status === 'open',
    ...(view === 'review' ? {
      applicant: row.applicant_name, recordReviewOn: details.recordReviewOn,
      checks: details.checks, contact: row.contact,
    } : {}),
  };
}

async function listRoles(db, account, url) {
  const page = getPage(url);
  const rows = (await db.prepare('SELECT ' + roleColumns + ' FROM ' + roleTables +
    " WHERE r.status='open' AND h.status='active' AND r.host_id<>? ORDER BY r.updated_at DESC,r.id LIMIT ? OFFSET ?")
    .bind(account.accountId, pageSize + 1, (page - 1) * pageSize).all()).results;
  return json({ roles: rows.slice(0, pageSize).map(row => extractRole(row)), more: rows.length > pageSize });
}

function getPage(url) {
  const value = url.searchParams.get('page') ?? '1';
  if (!/^\d{1,4}$/.test(value) || Number(value) < 1) invalid('Choose a valid page.');
  return Number(value);
}

async function desk(db, account, url) {
  const actor = account.accountId;
  const page = getPage(url);
  const requestedSite = url.searchParams.get('site');
  const sites = (await db.prepare('SELECT s.id,s.name FROM member_sites s WHERE ' + canDraft.replace('g.site_id=?', 'g.site_id=s.id')
    + ' ORDER BY name,id')
    .bind(actor).all()).results;
  const site = requestedSite ?? sites[0]?.id;
  if (site && !sites.some(item => item.id === site)) missing();
  const rows = site ? (await db.prepare('SELECT ' + roleColumns + ',h.username AS host_username FROM ' + roleTables +
    ' WHERE r.site_id=? ORDER BY r.updated_at DESC,r.id LIMIT ? OFFSET ?')
    .bind(site, pageSize + 1, (page - 1) * pageSize).all()).results : [];
  return json({ sites, site, roles: rows.slice(0, pageSize).map(row => ({ ...extractRole(row, true), hostUsername: row.host_username })),
    more: rows.length > pageSize, canPublish: !!account.webmaster });
}

function history(db, kind, recordId, writeId, actor, action, now, details = {}) {
  const table = kind === 'role' ? 'work_roles' : 'work_referrals';
  return db.prepare('INSERT INTO work_history (id,record_type,record_id,actor_id,action,record_version,recorded_at,details_json) ' +
    'SELECT ?,?,id,?,?,version,?,? FROM ' + table + ' WHERE id=? AND write_id=?')
    .bind(writeId, kind, actor, action, now, JSON.stringify(details), recordId, writeId);
}

async function saveRole(db, account, data, now, role = null) {
  readObject(data, [...roleFields, ...(role ? ['expectedVersion'] : ['id', 'siteId'])]);
  const id = role?.id ?? data.id;
  const site = role?.site_id ?? data.siteId;
  const actor = account.accountId;
  if (!UUID.test(id ?? '') || !GROUP.test(site ?? '') || !kinds.includes(data.kind)) invalid('Choose a valid group and role type.');
  if (!await db.prepare('SELECT id FROM member_sites WHERE id=? AND ' + canDraft).bind(site, actor, site).first()) missing();
  if (role && (role.status !== 'draft' || !version(data.expectedVersion))) conflict();

  const username = text(data.hostUsername, 40, 'the host username');
  const host = await db.prepare("SELECT id FROM member_accounts WHERE username=? AND status='active'").bind(username).first();
  if (!host) invalid('Choose the username of the active account authorised to receive this role’s referrals.');
  if (!Array.isArray(data.checks) || data.checks.length > 6) invalid('Set up to six specific checks.');
  const checks = data.checks.map(check => {
    readObject(check, ['category', 'label']);
    if (!categories.includes(check.category)) invalid('Choose a valid check type.');
    return { category: check.category, label: text(check.label, 120, 'what needs to be checked') };
  });
  if (new Set(checks.map(check => (check.category + ':' + check.label).toLowerCase())).size !== checks.length) invalid('List each check once.');
  const details = JSON.stringify({
    title: text(data.title, 120, 'a role title'),
    organisation: text(data.organisation, 160, 'the legal employer or host name'),
    location: text(data.location, 160, 'the location'),
    supervisor: text(data.supervisor, 120, 'the worksite contact or supervisor'),
    duties: text(data.duties, 800, 'the duties and hours or dates'),
    terms: text(data.terms, 800, 'the pay or participation arrangements'),
    recordReviewOn: date(data.recordReviewOn), checks,
  });
  const writeId = crypto.randomUUID();
  const current = role
    ? db.prepare("UPDATE work_roles SET host_id=?,kind=?,details=?,version=version+1,updated_at=?,write_id=? WHERE id=? AND version=? AND status='draft' AND " +
      canDraft + " AND EXISTS(SELECT 1 FROM member_accounts h WHERE h.id=? AND h.status='active') RETURNING id")
      .bind(host.id, data.kind, details, now, writeId, id, data.expectedVersion, actor, site, host.id)
    : db.prepare("INSERT INTO work_roles(id,site_id,host_id,kind,status,details,version,created_at,updated_at,write_id) " +
      "SELECT ?,?,?,?,'draft',?,1,?,?,? WHERE " + canDraft + " AND EXISTS(SELECT 1 FROM member_accounts h WHERE h.id=? AND h.status='active') " +
      'ON CONFLICT(id) DO NOTHING RETURNING id')
      .bind(id, site, host.id, data.kind, details, now, now, writeId, actor, site, host.id);
  const [result] = await db.batch([current, history(db, 'role', id, writeId, actor, role ? 'updated' : 'created', now)]);
  if (!result.results.length) {
    const saved = !role && await db.prepare("SELECT id FROM work_roles WHERE id=? AND site_id=? AND host_id=? AND kind=? AND details=? AND status='draft'")
      .bind(id, site, host.id, data.kind, details).first();
    if (!saved) conflict();
  }
  return json({ id }, role ? 200 : 201);
}

async function roleAction(db, account, role, data, now, today) {
  readObject(data, ['action', 'expectedVersion']);
  if (!account.webmaster) missing();
  if (!version(data.expectedVersion)) invalid('Reload the role and try again.');
  const transitions = { open: 'draft', closed: 'open' };
  const state = data.action;
  if (transitions[state] !== role.status) conflict();
  if (state === 'open' && JSON.parse(role.details).recordReviewOn < today) invalid('Choose a current record review date before opening the role.');
  const id = role.id;
  const writeId = crypto.randomUUID();
  const update = db.prepare('UPDATE work_roles SET status=?,version=version+1,updated_at=?,write_id=? WHERE id=? AND version=? AND status=? AND ' +
    webmaster + " AND (?='closed' OR EXISTS(SELECT 1 FROM member_accounts h WHERE h.id=work_roles.host_id AND h.status='active')) RETURNING id")
    .bind(state, now, writeId, id, data.expectedVersion, role.status, account.accountId, state);
  const [result] = await db.batch([update, history(db, 'role', id, writeId, account.accountId, state, now)]);
  if (!result.results.length) conflict();
  return json({ id });
}

async function evidence(db, applicant, selected) {
  const rows = (await db.prepare('SELECT id,category,label,issuer,status,method,reviewed_at,expires_on,version FROM learning_evidence ' +
    'WHERE account_id=? AND id IN (SELECT value FROM json_each(?))').bind(applicant, JSON.stringify(selected)).all()).results;
  const byId = new Map(rows.map(row => [row.id, row]));
  return selected.map(id => id ? byId.get(id) : null);
}

async function submitReferral(db, account, role, data, now) {
  readObject(data, ['contact', 'selected', 'consent']);
  const actor = account.accountId;
  const { checks } = JSON.parse(role.details);
  if (role.status !== 'open' || role.host_id === actor) missing();
  if (data.consent !== true) invalid('Confirm what Ready SET Co-op can share with the named host.');
  const contact = text(data.contact, 254, 'an email address the host can use');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) invalid('Enter an email address the host can use.');
  const selected = data.selected;
  if (!Array.isArray(selected) || selected.length !== checks.length || selected.some(id => typeof id !== 'string' || !UUID.test(id)) ||
    new Set(selected).size !== selected.length) invalid('Choose your own evidence record for every check.');
  const proof = await evidence(db, actor, selected);
  if (proof.some((row, index) => !row || row.category !== checks[index].category)) invalid('Choose a matching evidence record you own for each check.');
  const id = crypto.randomUUID();
  const writeId = crypto.randomUUID();
  const encoded = JSON.stringify(selected);
  const insert = db.prepare("INSERT INTO work_referrals(id,role_id,applicant_id,status,consent_version,consented_at,contact,selected_checks,version,created_at,updated_at,write_id) " +
    "SELECT ?,r.id,?,'submitted',?,?,?,?,1,?,?,? FROM work_roles r JOIN member_accounts h ON h.id=r.host_id " +
    "WHERE r.id=? AND r.status='open' AND h.status='active' AND r.host_id<>? AND " + activeActor +
    " ON CONFLICT(role_id,applicant_id) DO UPDATE SET status='submitted',consent_version=excluded.consent_version," +
    "consented_at=excluded.consented_at,contact=excluded.contact,selected_checks=excluded.selected_checks,shared_checks=NULL," +
    "review_note='',version=work_referrals.version+1,updated_at=excluded.updated_at,write_id=excluded.write_id " +
    "WHERE work_referrals.status IN ('more_info','withdrawn') RETURNING id")
    .bind(id, actor, consentVersion, now, contact, encoded, now, now, writeId, role.id, actor, actor);
  const log = db.prepare("INSERT INTO work_history(id,record_type,record_id,actor_id,action,record_version,recorded_at,details_json) " +
    "SELECT ?,'referral',id,?,'submitted',version,?,? FROM work_referrals WHERE role_id=? AND applicant_id=? AND write_id=?")
    .bind(writeId, actor, now, JSON.stringify({ consentVersion, selected }), role.id, actor, writeId);
  const [result] = await db.batch([insert, log]);
  if (!result.results.length) {
    const saved = await db.prepare("SELECT id FROM work_referrals WHERE role_id=? AND applicant_id=? AND status='submitted' AND contact=? AND selected_checks=?")
      .bind(role.id, actor, contact, encoded).first();
    if (!saved) conflict();
    return json({ id: saved.id });
  }
  return json({ id: result.results[0].id }, 201);
}

async function listReferrals(db, account, url, today) {
  const view = url.searchParams.get('view') ?? 'mine';
  if (!['mine', 'review', 'host'].includes(view)) missing();
  const actor = account.accountId;
  const page = getPage(url);
  const visible = {
    mine: ['f.applicant_id=?', [actor]],
    review: ["f.status IN ('submitted','more_info','referred','confirmed','declined')", []],
    host: ["r.host_id=? AND f.status IN ('referred','confirmed') AND a.status='active' AND " + proofCurrent
      .replace('json_each(?)', 'json_each(f.shared_checks)').replace('e.account_id=?', 'e.account_id=f.applicant_id') + ' AND f.shared_checks IS NOT NULL', [actor, today]],
  }[view];
  if (!visible || (view === 'review' && !account.webmaster)) missing();
  const rows = (await db.prepare('SELECT ' + referralColumns + ' FROM ' + referralTables + ' WHERE ' + visible[0] +
    ' ORDER BY f.updated_at DESC,f.id LIMIT ? OFFSET ?')
    .bind(...visible[1], pageSize + 1, (page - 1) * pageSize).all()).results;
  const referrals = rows.slice(0, pageSize).map(row => unpackReferral(row, view));
  if (view === 'review') {
    for (const [index, item] of referrals.entries()) {
      if (item.status !== 'submitted') continue;
      const proof = await evidence(db, rows[index].applicant_id, item.selected);
      item.proof = proof.map(row => row ? {
        ...proofSummary(row), status: row.expires_on && row.expires_on < today && row.status === 'verified' ? 'expired' : row.status,
      } : null);
    }
  }
  return json({ referrals, more: rows.length > pageSize });
}

async function changeReferral(db, account, row, data, now, today) {
  readObject(data, ['action', 'expectedVersion', 'note', 'confirmed']);
  const actor = account.accountId;
  const state = data.action;
  const own = state === 'withdrawn';
  const hosting = state === 'confirmed';
  if (own ? row.applicant_id !== actor : hosting ? row.host_id !== actor : !account.webmaster || row.applicant_id === actor) missing();
  const allowed = own ? ['submitted', 'more_info', 'referred', 'confirmed'] :
    hosting ? ['referred'] : ['referred', 'more_info', 'declined'].includes(state) ? ['submitted'] : [];
  if (!allowed.includes(row.status) || !version(data.expectedVersion)) conflict();
  if (hosting && data.confirmed !== true) invalid('Confirm that you completed the checks for this role.');
  const note = ['more_info', 'declined'].includes(state) ? text(data.note, 600, 'what the person needs to know') : row.review_note;
  const releasing = state === 'referred';
  let shared = row.shared_checks;
  if (releasing) {
    if (row.role_status !== 'open' || row.applicant_status !== 'active') conflict();
    const { checks } = JSON.parse(row.details);
    const proof = await evidence(db, row.applicant_id, JSON.parse(row.selected_checks));
    if (proof.length !== checks.length || proof.some((result, index) => !result || result.category !== checks[index].category ||
      result.status !== 'verified' || (result.expires_on && result.expires_on < today))) {
      fail(409, 'work_proof_required', 'Every selected check needs a current verified result before you can share the referral.');
    }
    shared = JSON.stringify(proof.map(proofSummary));
  }
  const writeId = crypto.randomUUID();
  const authority = own || hosting ? activeActor : webmaster;
  const proofGuard = releasing || hosting ? ' AND ' + proofCurrent + " AND EXISTS(SELECT 1 FROM member_accounts p WHERE p.id=work_referrals.applicant_id AND p.status='active')" : '';
  const openGuard = releasing ? " AND EXISTS(SELECT 1 FROM work_roles r JOIN member_accounts h ON h.id=r.host_id WHERE r.id=work_referrals.role_id AND r.status='open' AND h.status='active')" : '';
  const update = db.prepare('UPDATE work_referrals SET status=?,review_note=?,shared_checks=?,version=version+1,updated_at=?,write_id=? ' +
    'WHERE id=? AND version=? AND status=? AND ' + authority + proofGuard + openGuard + ' RETURNING id')
    .bind(state, note, shared, now, writeId, row.id, data.expectedVersion, row.status, actor,
      ...(proofGuard ? [shared, row.applicant_id, today] : []));
  const disclosure = releasing ? { recipient: row.host_id, consentVersion: row.consent_version, consentedAt: row.consented_at,
    fields: ['name', 'contact email', 'selected verification results'], checks: JSON.parse(shared) } : {};
  const [result] = await db.batch([update, history(db, 'referral', row.id, writeId, actor, state, now, disclosure)]);
  if (!result.results.length) conflict();
  return json({ id: row.id });
}

export async function exportWorkReferrals(db, applicant) {
  const size = await db.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(length(CAST(h.details_json AS BLOB))),0) AS bytes " +
    "FROM work_history h JOIN work_referrals f ON f.id=h.record_id WHERE h.record_type='referral' AND f.applicant_id=?")
    .bind(applicant).first();
  if (size.total > 1000 || size.bytes > 2 * 1024 * 1024) {
    fail(413, 'work_export_too_large', 'Contact the site organiser for a complete export of your work and volunteer referrals.');
  }
  const rows = (await db.prepare('SELECT ' + referralColumns + ' FROM ' + referralTables +
    ' WHERE f.applicant_id=? ORDER BY f.created_at,f.id').bind(applicant).all()).results;
  const events = (await db.prepare("SELECT h.record_id AS referralId,h.action,h.record_version AS version,h.recorded_at AS recordedAt,h.details_json " +
    "FROM work_history h JOIN work_referrals f ON f.id=h.record_id WHERE h.record_type='referral' AND f.applicant_id=? ORDER BY h.recorded_at,h.id")
    .bind(applicant).all()).results;
  return {
    referrals: rows.map(row => ({ ...unpackReferral(row, 'mine'), contact: row.contact, consentVersion: row.consent_version })),
    history: events.map(({ details_json, ...event }) => {
      const { recipient, ...details } = JSON.parse(details_json);
      return { ...event, details };
    }),
  };
}

export async function handleWorkRequest(request, db, { identity, now, readJSON }) {
  if (!UUID.test(identity?.accountId ?? '') || identity.status !== 'active') {
    fail(401, 'work_sign_in', 'Sign in to access work and volunteer roles.');
  }
  const today = brisbaneDate.format(new Date(now));
  const url = new URL(request.url);
  const method = request.method;
  const route = url.pathname.slice('/api/work'.length);
  if (method === 'GET' && route === '/roles') return listRoles(db, identity, url);
  if (method === 'GET' && route === '/desk') return desk(db, identity, url);
  if (method === 'GET' && route === '/referrals') return listReferrals(db, identity, url, today);
  if (method === 'POST' && route === '/roles') return saveRole(db, identity, await readJSON(), now);
  const roleMatch = /^\/roles\/([0-9a-f-]+)(?:\/(state|apply))?$/.exec(route);
  if (roleMatch && UUID.test(roleMatch[1])) {
    const role = await db.prepare('SELECT * FROM work_roles WHERE id=?').bind(roleMatch[1]).first();
    if (!role) missing();
    if (roleMatch[2] === 'apply' && method === 'POST') return submitReferral(db, identity, role, await readJSON(), now);
    if (roleMatch[2] === 'state' && method === 'PATCH') return roleAction(db, identity, role, await readJSON(), now, today);
    if (!roleMatch[2] && method === 'PATCH') return saveRole(db, identity, await readJSON(), now, role);
  }
  const referralMatch = /^\/referrals\/([0-9a-f-]+)$/.exec(route);
  if (referralMatch && UUID.test(referralMatch[1]) && method === 'PATCH') {
    const referral = await db.prepare('SELECT ' + referralColumns + ' FROM ' + referralTables + ' WHERE f.id=?').bind(referralMatch[1]).first();
    if (!referral) missing();
    return changeReferral(db, identity, referral, await readJSON(), now, today);
  }
  missing();
}
