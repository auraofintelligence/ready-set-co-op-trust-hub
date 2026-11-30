import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteD1 } from '../scripts/sqlite-d1.mjs';
import { handleLearningRequest, LearningRequestError } from '../cloudflare/learning.mjs';
import { handleCourseRequest } from '../cloudflare/learning-courses.mjs';
import { draftLesson } from '../cloudflare/learning-course-content.mjs';
import { handleMemberServiceRequest } from '../cloudflare/member-services.mjs';
import { pathways } from '../scripts/pathways.mjs';

const ORIGIN = 'https://ready-setco.example';
const NOW = '2026-11-28T10:00:00.000Z';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  t.after(() => sqlite.close());
  const migrations = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    sqlite.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
  const db = createSqliteD1(sqlite);
  function account(name, webmaster = false) {
    const id = crypto.randomUUID();
    sqlite.prepare(`INSERT INTO member_accounts (id,username,display_name,email,status,webmaster,created_at,updated_at,created_by,original_payload_json,last_operation_id)
      VALUES (?,?,?,?,'active',?,?,?,'test','{}',?)`).run(id, name, name, `${name}@example.test`, Number(webmaster), NOW, NOW, crypto.randomUUID());
    return { accountId: id, username: name, displayName: name, webmaster, status: 'active', authentication: 'password' };
  }
  const member = account('learner');
  const other = account('other');
  const admin = account('webmaster', true);
  async function call(path, method = 'GET', data = undefined, identity = member, now = NOW, media) {
    const request = new Request(`${ORIGIN}/api/learning${path}`, {
      method, ...(media ? { body:media.body,headers:{'Content-Type':media.type} } : {})
    });
    const handler = /^\/(courses|course-staff|course-media)(\/|$)/.test(path) ? handleCourseRequest : handleLearningRequest;
    try { return await handler(request, db, { identity, now, readJSON: async () => data }); }
    catch (error) {
      if (!(error instanceof LearningRequestError)) throw error;
      return Response.json({ code: error.code }, { status: error.status });
    }
  }
  async function ownExport(identity = member) {
    const request = new Request(`${ORIGIN}/api/member/export`);
    const response = await handleMemberServiceRequest(request, { DB: db }, { identity, now: NOW });
    assert.equal(response.status, 200, await response.clone().text());
    return (await response.json()).learning;
  }
  return { sqlite, member, other, admin, call, ownExport };
}

async function saved(response, status = 200) {
  assert.equal(response.status, status, await response.clone().text());
  return response.json();
}

test('private work and learning profiles save separate pathways and are versioned and exportable', async t => {
  const f = fixture(t);
  assert.equal((await f.call('/profile', 'GET', undefined, null)).status, 401);
  assert.equal((await saved(await f.call('/profile'))).profile.version, 0);
  const data = {
    expectedVersion: 0, pathways: ['working_holiday', 'volunteering', 'employer_joining'], availableFrom: '2026-12-01',
    availableUntil: '2027-01-01', english: 'instructions', skills: 'Fictional waterfront event setup', licences: 'Car'
  };
  await saved(await f.call('/profile', 'PATCH', data));
  assert.equal((await f.call('/profile', 'PATCH', data)).status, 409);
  assert.equal((await f.call('/profile', 'PATCH', { ...data, expectedVersion: 1, availableUntil: '2026-02-31' })).status, 400);
  assert.equal((await f.call('/profile', 'PATCH', { ...data, role: 'admin' })).status, 400);
  assert.deepEqual((await f.ownExport()).profile.pathways, data.pathways);
  assert.equal((await f.ownExport(f.other)).profile.skills, '');
});

test('pathway experience stays with its owner and preserves concurrent edits', async t => {
  const f = fixture(t);
  const path = '/experience/outdoor-cinema';
  const data = { expectedVersion: null, experience: 'Set up accessible seating and briefed the next shift.', nextStep: 'Practise check-in.' };
  assert.equal((await f.call(path, 'PUT', data, null)).status, 401);
  assert.equal((await f.call('/experience/invented-topic', 'PUT', data)).status, 404);
  assert.equal((await f.call(path, 'PUT', { ...data, verified: true })).status, 400);
  const { entry } = await saved(await f.call(path, 'PUT', data), 201);
  assert.equal(entry.experience, data.experience);
  assert.equal((await f.call(path, 'PUT', data)).status, 409);
  assert.equal((await f.call(path, 'DELETE', { expectedVersion: entry.version }, f.other)).status, 409);
  assert.deepEqual((await saved(await f.call('/profile', 'GET', undefined, f.other))).experience, []);
  assert.deepEqual((await f.ownExport(f.admin)).experience, []);
  const changed = await saved(await f.call(path, 'PUT', { ...data, nextStep: '', expectedVersion: entry.version }));
  assert.deepEqual((await f.ownExport()).experience, [changed.entry]);
  assert.equal((await f.call(path, 'DELETE', { expectedVersion: entry.version })).status, 409);
  await saved(await f.call(path, 'DELETE', { expectedVersion: changed.entry.version }));
  assert.deepEqual((await saved(await f.call('/experience'))).experience, []);
});

test('private evidence uses consent, idempotent submission, reviewer checks, expiry and atomic history', async t => {
  const f = fixture(t);
  const data = { id: crypto.randomUUID(), category: 'work_rights', label: 'Fictional subclass 417', issuer: '', consent: true };
  assert.equal((await f.call('/evidence', 'POST', { ...data, consent: false })).status, 400);
  await saved(await f.call('/evidence', 'POST', data), 201);
  await saved(await f.call('/evidence', 'POST', data));
  assert.equal((await f.call('/evidence', 'POST', data, f.other)).status, 409);
  assert.equal((await f.call('/reviews')).status, 403);
  assert.equal((await f.call(`/evidence/${data.id}`, 'PATCH', { expectedVersion: 1, action: 'withdraw' }, f.other)).status, 404);
  const queued = await saved(await f.call('/reviews', 'GET', undefined, f.admin));
  assert.equal(queued.evidence[0].applicant, 'learner');
  assert.equal(Object.hasOwn(queued.evidence[0], 'email'), false);
  const review = `/reviews/${data.id}`;
  const decision = { expectedVersion: 1, status: 'verified', method: 'sighted', expiresOn: '2026-11-28', note: '' };
  assert.equal((await f.call(review, 'PATCH', decision, f.admin)).status, 400);
  assert.equal((await f.call(review, 'PATCH', { ...decision, method: 'vevo', expiresOn: '' }, f.admin)).status, 400);
  f.sqlite.exec("CREATE TRIGGER stop_audit BEFORE INSERT ON learning_evidence_history WHEN NEW.status='verified' BEGIN SELECT RAISE(ABORT,'test'); END");
  await assert.rejects(f.call(review, 'PATCH', { ...decision, method: 'vevo' }, f.admin));
  assert.equal((await saved(await f.call('/evidence'))).evidence[0].status, 'submitted');
  f.sqlite.exec('DROP TRIGGER stop_audit');
  assert.equal((await saved(await f.call(review, 'PATCH', { ...decision, method: 'vevo' }, f.admin))).evidence.status, 'verified');
  const nextBrisbaneDay = '2026-11-28T14:00:00.000Z';
  assert.equal((await saved(await f.call('/evidence', 'GET', undefined, f.member, nextBrisbaneDay))).evidence[0].status, 'expired');
  await saved(await f.call(`/evidence/${data.id}`, 'PATCH', { expectedVersion: 2, action: 'withdraw' }));
  assert.deepEqual((await f.ownExport()).history.map(row => row.status).sort(), ['submitted', 'verified', 'withdrawn']);
  assert.deepEqual((await f.ownExport(f.other)).evidence, []);
});

test('the five training groups start with private, editable drafts and completion requires a release', async t => {
  const f = fixture(t);
  assert.equal((await f.call('/drafts')).status, 403);
  const { drafts, categories } = await saved(await f.call('/drafts', 'GET', undefined, f.admin));
  assert.equal(drafts.filter(draft => !draft.id.startsWith('intro-')).length,73);
  assert.ok(drafts.some(item => item.id === 'plfc-officer-handover' && item.lessons.length >= 3));
  assert.ok(['site-tours','member-start','committee','grants'].every(id => categories.some(item => item.id === id)));
  const counts = { 'plfc-training':15, 'sandy-sports-training':23, 'noticeboard-training':8, 'msmn-training':10, 'ready-setco-training':13 };
  const { groups } = await saved(await f.call('/course-staff/groups','GET',undefined,f.admin));
  let assessed = 0;
  let lessons = 0;
  for (const [site,count] of Object.entries(counts)) {
    assert.ok(groups.some(group => group.id === site));
    const result = await saved(await f.call(`/course-staff/groups/${site}`,'GET',undefined,f.admin));
    const pages = [...result.versions];
    if (site === 'sandy-sports-training') {
      assert.equal(result.moreVersions,true);
      const next = await saved(await f.call(`/course-staff/groups/${site}?page=2`,'GET',undefined,f.admin));
      pages.push(...next.versions);
    }
    const versions = pages.filter(version => !version.id.startsWith('intro-') && version.category !== 'sandy-sessions');
    assert.equal(versions.length,count);
    assert.equal(versions[0].category,'site-tours');
    assert.ok(versions.every(version => version.providerUrl?.startsWith('https://')));
    if (site === 'sandy-sports-training') {
      const walkthrough = versions.find(version => version.id === 'sandy-how-it-works');
      assert.equal(walkthrough.category,'site-tours');
      assert.equal(walkthrough.practical,'');
      assert.equal(walkthrough.lessons.length,5);
      assert.match(walkthrough.lessons[4].body,/Rule 4B/i);
      const crew = versions.find(version => version.id === 'sandy-live-broadcast-crew');
      assert.match(crew.practical,/uplink failure while the capture continues/);
      assert.match(crew.lessons[4].body,/complete public meeting replay/);
      const sessionDrafts = pages.filter(version => version.category === 'sandy-sessions');
      assert.deepEqual(sessionDrafts.map(version => version.id).sort(),[
        'sandy-beginner-sand-sessions','sandy-founding-court-days','sandy-sand-trap-chip-a-thon','sandy-survey-to-sessions'
      ]);
      assert.equal(sessionDrafts.filter(version => version.practical).length,3);
      for (const version of sessionDrafts) {
        assert.equal(version.state,'draft');
        assert.equal(version.audience,'group');
        assert.equal(version.providerUrl,'https://sandy-sports-club.auraofintelligence.workers.dev/');
        assert.equal(version.lessons.length,3);
        for (const lesson of version.lessons) {
          assert.deepEqual(draftLesson(lesson),lesson);
          assert.match(lesson.body,/ \| https:\/\/sandy-sports-club\.auraofintelligence\.workers\.dev\//);
        }
        assert.equal((await f.call(`/courses/${version.id}/1`,'GET',undefined,f.admin)).status,404);
      }
    }
    if (site === 'ready-setco-training') {
      const media = versions.find(version => version.id === 'meeting-media-operator');
      assert.match(media.lessons[0].body,/from opening to close without pausing/);
      assert.match(media.lessons[3].body,/committee’s approved minutes correction/);
      assert.match(media.lessons[5].body,/recordings and transcripts permanently/);
      const holiday = versions.find(version => version.id === 'training-working-holiday');
      assert.equal(holiday.lessons[0].title,'Start with the work you want');
      assert.match(holiday.lessons[0].body,/join\.html\?interest=working_holiday/);
      assert.match(holiday.lessons[1].body,/help clarify missing facts with the employer/);
      assert.match(holiday.lessons[3].body,/different role, another location/);
    }
    assert.equal((await f.call(`/course-staff/groups/${site}`)).status,404);
    assert.equal(f.sqlite.prepare('SELECT published + applications_open AS open FROM member_sites WHERE id=?').get(site).open,0);
    for (const version of versions) {
      assert.equal(version.state,'draft');
      assert.match(version.lessons[0].body,/ \| https:\/\//);
      if (version.practical) assessed++;
      lessons += version.lessons.length;
      assert.ok(version.lessons.length >= (version.practical ? 6 : 5));
      assert.ok(version.lessons.length <= 8);
      assert.ok(version.lessons.every(lesson => version.practical ? lesson.questions?.length === 2 : !lesson.questions?.length));
      for (const lesson of version.lessons) assert.deepEqual(draftLesson(lesson),lesson);
      if (!['plfc-officer-handover','plfc-volunteer-onboarding'].includes(version.id)) {
        assert.ok(version.lessons.some(lesson => lesson.captureNotes));
      }
    }
  }
  assert.equal(assessed,39);
  assert.equal(lessons,407);
  const filmLead = drafts.find(draft => draft.id === 'sandy-film-lead');
  assert.equal(filmLead.lessons.length,8);
  assert.ok(filmLead.lessons.some(lesson => lesson.title.includes('Island News')));
  const migration = readFileSync(new URL('../migrations/0012_project_course_drafts.sql',import.meta.url),'utf8');
  f.sqlite.exec("UPDATE learning_course_versions SET title='Editor update' WHERE course_id='sandy-site-tour'");
  f.sqlite.exec(migration);
  assert.equal(f.sqlite.prepare("SELECT title FROM learning_course_versions WHERE course_id='sandy-site-tour'").get().title,'Editor update');
  f.sqlite.prepare(`UPDATE learning_course_versions SET edit_version=1, edited_by=?,
    lessons_json=json_set(lessons_json,'$[0].body',?) WHERE course_id='plfc-president'`)
    .run(f.admin.accountId,"Officer's draft kept here.");
  f.sqlite.exec("UPDATE learning_course_versions SET state='published',edit_version=2 WHERE course_id='sandy-president'");
  f.sqlite.prepare(`UPDATE learning_course_versions SET edit_version=2, edited_by=?,
    lessons_json=json_set(lessons_json,'$[1].body',?) WHERE course_id='sandy-assistant-secretary'`)
    .run(f.admin.accountId,"Assistant Secretary's recording plan.");
  const readVersion = f.sqlite.prepare('SELECT state,lessons_json,edit_version FROM learning_course_versions WHERE course_id=? AND revision=1');
  const edited = readVersion.get('plfc-president'), released = readVersion.get('sandy-president');
  const assistantDraft = readVersion.get('sandy-assistant-secretary');
  const filmDraft = readVersion.get('sandy-film-lead');
  f.sqlite.prepare(`UPDATE learning_course_versions SET edit_version=3, edited_by=?,
    lessons_json=json_set(lessons_json,'$[2].body',?) WHERE course_id='sandy-secretary'`)
    .run(f.admin.accountId,"Secretary's existing draft.");
  f.sqlite.exec("UPDATE learning_course_versions SET state='published',edit_version=1 WHERE course_id='sandy-live-broadcast-crew'");
  const authoredSecretary = readVersion.get('sandy-secretary'), releasedBroadcast = readVersion.get('sandy-live-broadcast-crew');
  const plfcSecretary = readVersion.get('plfc-secretary');
  f.sqlite.prepare(`UPDATE learning_course_versions SET edit_version=2, edited_by=?,
    lessons_json=json_set(lessons_json,'$[0].body',?) WHERE course_id='training-working-holiday'`)
    .run(f.admin.accountId,"Keep the author's working holiday enquiry copy.");
  const authoredHoliday = readVersion.get('training-working-holiday');
  const curriculumFiles = readdirSync(new URL('../migrations/',import.meta.url)).filter(file => /^001[3-9]_/.test(file)).sort();
  for (const file of curriculumFiles) f.sqlite.exec(readFileSync(new URL(`../migrations/${file}`,import.meta.url),'utf8'));
  assert.deepEqual(readVersion.get('plfc-president'),edited);
  assert.deepEqual(readVersion.get('sandy-president'),released);
  assert.deepEqual(readVersion.get('sandy-assistant-secretary'),assistantDraft);
  assert.deepEqual(readVersion.get('sandy-film-lead'),filmDraft);
  assert.deepEqual(readVersion.get('sandy-secretary'),authoredSecretary);
  assert.deepEqual(readVersion.get('sandy-live-broadcast-crew'),releasedBroadcast);
  assert.deepEqual(readVersion.get('plfc-secretary'),plfcSecretary);
  assert.deepEqual(readVersion.get('training-working-holiday'),authoredHoliday);
  assert.deepEqual((await saved(await f.call('/courses'))).courses,[]);
  const complete = () => f.sqlite.prepare('INSERT INTO learning_completions(account_id,course_id,revision,completed_at) VALUES(?,?,1,?)').run(f.member.accountId, 'plfc-officer-handover', NOW);
  assert.throws(complete, /released version/);
  f.sqlite.exec("UPDATE learning_courses SET site_id='minjerribah' WHERE id='plfc-officer-handover'; UPDATE learning_course_versions SET state='published' WHERE course_id='plfc-officer-handover'");
  complete();
  assert.throws(() => f.sqlite.exec("UPDATE learning_course_versions SET title='new' WHERE course_id='plfc-officer-handover'"), /versioned/);
  assert.equal((await saved(await f.call('/completions'))).completions[0].revision, 1);
  assert.deepEqual((await saved(await f.call('/completions', 'GET', undefined, f.other))).completions, []);
});

test('every public pathway has a private short course with validated lessons and a fitting assessment route', async t => {
  const f = fixture(t);
  const group = '/course-staff/groups/ready-setco-training';
  const drafts = [];
  for (let page = 1; ; page++) {
    const result = await saved(await f.call(`${group}?page=${page}`, 'GET', undefined, f.admin));
    drafts.push(...result.versions.filter(item => item.id.startsWith('intro-')));
    if (!result.moreVersions) break;
  }
  assert.deepEqual(drafts.map(item => item.id).sort(), pathways.map(item => 'intro-' + item.id).sort());
  const assessed = drafts.filter(item => item.practical);
  assert.equal(assessed.length,24);
  assert.equal(new Set(drafts.map(item => item.category)).size,6);
  for (const course of drafts) {
    const pathway = course.id.slice('intro-'.length);
    assert.equal(course.state,'draft');
    assert.equal(course.lessons.length,3);
    assert.ok(course.lessons[0].body.includes(`/pathway-${pathway}.html`));
    assert.ok(course.lessons[2].body.includes(`portal.html?pathway=${pathway}`));
    assert.equal(course.lessons.flatMap(lesson => lesson.questions ?? []).length,course.practical ? 2 : 0);
    for (const lesson of course.lessons) {
      assert.ok(lesson.captureNotes && lesson.body.includes('Try this'));
      assert.deepEqual(draftLesson(lesson),lesson);
    }
  }
  f.sqlite.prepare(`INSERT INTO member_site_roles (site_id,account_id,role,created_at,updated_at,updated_by,write_id)
    VALUES ('ready-setco-training',?,'participant',?,?,?,?)`).run(f.member.accountId,NOW,NOW,f.admin.accountId,crypto.randomUUID());
  assert.deepEqual((await saved(await f.call('/courses'))).courses,[]);
  assert.equal((await f.call('/courses/intro-guest-services/1')).status,404);
  const seed = readFileSync(new URL('../migrations/0021_intro_courses_visitor.sql',import.meta.url),'utf8');
  f.sqlite.exec("UPDATE learning_course_versions SET title='Editor revision' WHERE course_id='intro-guest-services'");
  f.sqlite.exec(seed);
  assert.equal(f.sqlite.prepare("SELECT title FROM learning_course_versions WHERE course_id='intro-guest-services'").get().title,'Editor revision');
});

test('PLFC staff publish privately and learners progress through a revised practical to completion', async t => {
  const f = fixture(t);
  const site = 'plfc-training', course = 'plfc-officer-handover', target = `/courses/${course}/1`;
  function grant(account, role) {
    f.sqlite.prepare(`INSERT INTO member_site_roles (site_id,account_id,role,created_at,updated_at,updated_by,write_id)
      VALUES (?,?,?,?,?,?,?)`).run(site,account.accountId,role,NOW,NOW,'test',crypto.randomUUID());
  }
  grant(f.member,'participant');
  assert.equal((await f.call('/courses', 'GET', undefined, null)).status,401);
  assert.deepEqual((await saved(await f.call('/courses'))).courses, []);
  assert.equal((await f.call(target)).status,404);
  assert.equal((await f.call(`/course-staff/groups/${site}`)).status,404);
  const staff = await saved(await f.call(`/course-staff/groups/${site}`,'GET',undefined,f.admin));
  assert.equal(staff.versions.length,15);
  assert.ok(staff.versions.every(v => v.state === 'draft'));
  const draft = staff.versions.find(version => version.id === course);
  assert.ok(draft.practical);
  const versionPath = `/course-staff/drafts/${course}/1`;
  await saved(await f.call(versionPath, 'PATCH', { action:'publish',editVersion:draft.editVersion }, f.admin));
  const { courses: catalogue } = await saved(await f.call('/courses'));
  assert.equal(catalogue.length,1);
  const plfcSite = 'https://plfc-clubhouse.auraofintelligence.workers.dev/';
  assert.equal(catalogue[0].providerUrl, plfcSite);
  assert.deepEqual((await saved(await f.call('/courses','GET',undefined,f.admin))).courses.map(item => item.id),[course]);
  assert.deepEqual((await saved(await f.call('/courses','GET',undefined,f.other))).courses,[]);
  assert.equal((await f.call(target,'GET',undefined,f.other)).status,404);
  const enrolled = (await saved(await f.call(target + '/enrol','POST',{}))).course;
  assert.equal(enrolled.providerUrl, plfcSite);
  assert.equal((await saved(await f.call(target + '/enrol','POST',{}))).course.enrolmentId,enrolled.enrolmentId);
  const practical = { response:'Fictional meeting, three actions and a follow-up date.',previousAttempt:0 };
  assert.equal((await f.call(target + '/practical','POST',practical)).status,409);
  const firstQuestions = draft.lessons[0].questions;
  assert.equal((await f.call(target + '/progress','POST',{number:1,answers:{[firstQuestions[0].id]:firstQuestions[0].correct_choice_id}})).status,400);
  const wrong = Object.fromEntries(firstQuestions.map(question => [question.id,question.choices.find(choice=>choice.id!==question.correct_choice_id).id]));
  assert.equal((await f.call(target + '/progress','POST',{number:1,answers:wrong})).status,422);
  for (const [index,lesson] of draft.lessons.entries()) {
    const answers = Object.fromEntries(lesson.questions.map(question => [question.id,question.correct_choice_id]));
    await saved(await f.call(target + '/progress','POST',{number:index+1,answers}));
  }
  assert.equal((await saved(await f.call(target))).course.completedAt,null);
  assert.equal((await saved(await f.call(target + '/progress','POST',{number:1}))).course.progress.length,enrolled.lessons.length);
  await saved(await f.call(target + '/practical','POST',practical));
  assert.equal((await saved(await f.call(target + '/practical','POST',practical))).course.assessment.attempt,1);
  assert.equal((await saved(await f.call(`/course-staff/groups/${site}`,'GET',undefined,f.admin))).queue[0].response,practical.response);
  const review = `/course-staff/practical/${enrolled.enrolmentId}`;
  assert.equal((await f.call(review + '/1','PATCH',{decision:'passed',feedback:''},f.other)).status,404);
  f.sqlite.prepare('UPDATE member_site_roles SET role=? WHERE account_id=?').run('committee',f.member.accountId);
  assert.equal((await f.call(review + '/1','PATCH',{decision:'passed',feedback:''})).status,403);
  await saved(await f.call(review + '/1','PATCH',{decision:'revise',feedback:'Give each open action a named owner.'},f.admin));
  assert.match((await saved(await f.call(target))).course.assessment.feedback,/named owner/);
  await saved(await f.call(target + '/practical','POST',{response:'Fictional actions A, B and C have named owners.',previousAttempt:1}));
  await saved(await f.call(review + '/2','PATCH',{decision:'passed',feedback:'Ready for the first week.'},f.admin));
  assert.equal((await f.call(review + '/2','PATCH',{decision:'passed',feedback:''},f.admin)).status,409);
  assert.equal((await saved(await f.call('/completions'))).completions[0].courseId,course);
  const exported = await f.ownExport();
  assert.deepEqual(exported.practicals.map(p => p.status),['revise','passed']);
  assert.equal(exported.enrolments[0].progress.length,enrolled.lessons.length);

  const { course: webmasterCourse } = await saved(await f.call(target + '/enrol','POST',{},f.admin));
  assert.notEqual(webmasterCourse.enrolmentId,enrolled.enrolmentId);
  assert.ok(webmasterCourse.lessons[0].body);
  assert.deepEqual(webmasterCourse.progress,[]);
  for (const [index,lesson] of draft.lessons.entries()) {
    const answers = Object.fromEntries(lesson.questions.map(question => [question.id,question.correct_choice_id]));
    await saved(await f.call(target + '/progress','POST',{number:index+1,answers},f.admin));
  }
  await saved(await f.call(target + '/practical','POST',practical,f.admin));
  const ownPractical = await f.call(`/course-staff/practical/${webmasterCourse.enrolmentId}/1`,'PATCH',{decision:'passed',feedback:''},f.admin);
  assert.equal(ownPractical.status,403);

  await saved(await f.call(versionPath,'PATCH',{action:'revise'},f.admin));
  const secondPath = `/course-staff/drafts/${course}/2`;
  await saved(await f.call(secondPath,'PATCH',{action:'publish',editVersion:1},f.admin));
  assert.deepEqual(new Set((await saved(await f.call('/courses'))).courses.map(c=>c.revision)),new Set([1,2]));
  assert.equal((await saved(await f.call(target))).course.assessment.status,'passed');
  f.sqlite.prepare('UPDATE member_site_roles SET role=? WHERE account_id=?').run('none',f.member.accountId);
  assert.equal((await f.call(target)).status,404);
  assert.equal((await saved(await f.call('/completions'))).completions[0].revision,1);
});

test('an account-wide release is available without group access while group releases stay private', async t => {
  const f = fixture(t);
  const course = 'intro-guest-services';
  const site = 'ready-setco-training';
  const draft = `/course-staff/drafts/${course}/1`;
  const target = `/courses/${course}/1`;
  f.sqlite.prepare(`INSERT INTO member_site_roles (site_id,account_id,role,created_at,updated_at,updated_by,write_id)
    VALUES (?,?,'committee',?,?,?,?)`).run(site,f.other.accountId,NOW,NOW,f.admin.accountId,crypto.randomUUID());
  const { total } = f.sqlite.prepare(`SELECT count(*) AS total FROM learning_course_versions v JOIN learning_courses c ON c.id=v.course_id
    WHERE v.audience='account' AND v.state='draft' AND c.site_id=?`).get(site);
  assert.equal(total,41);
  const entry = f.sqlite.prepare('SELECT audience,edit_version AS editVersion FROM learning_course_versions WHERE course_id=? AND revision=1').get(course);
  assert.equal(entry.audience,'account');
  const release = { action:'publish',editVersion:entry.editVersion };
  assert.equal((await f.call(target)).status,404);
  assert.equal((await f.call(draft,'PATCH',release,f.other)).status,403);
  await saved(await f.call(draft,'PATCH',release,f.admin));
  assert.equal((await f.call(target,'GET',undefined,null)).status,401);
  for (const account of [f.member,f.admin]) {
    const { courses } = await saved(await f.call('/courses','GET',undefined,account));
    assert.deepEqual(courses.map(item => [item.id,item.audience]),[[course,'account']]);
    const { course: enrolled } = await saved(await f.call(target+'/enrol','POST',{},account));
    assert.ok(enrolled.enrolmentId);
  }
  assert.equal((await f.call('/courses/plfc-officer-handover/1')).status,404);
  await saved(await f.call(draft,'PATCH',{ action:'revise' },f.admin));
  const second = `/course-staff/drafts/${course}/2`;
  const { title,description,lessons_json,practical } = f.sqlite.prepare(
    'SELECT title,description,lessons_json,practical FROM learning_course_versions WHERE course_id=? AND revision=2'
  ).get(course);
  assert.equal((await f.call(second,'PATCH',{ action:'save',editVersion:1,title,description,
    lessons:JSON.parse(lessons_json),practical,audience:'group' },f.other)).status,403);
  assert.throws(() => f.sqlite.prepare("UPDATE learning_course_versions SET audience='group' WHERE course_id=? AND revision=1").run(course),/versioned/);
});

test('course builder saves draft content and rejects stale changes and unrelated staff', async t => {
  const f = fixture(t);
  const siteId = 'plfc-training';
  const data = { id:crypto.randomUUID(),siteId,category:'volunteers',title:'Fictional role course',
    description:'Practice for a fictional event.', lessons:[{title:'Brief the team',body:'Confirm the meeting point.'}],
    practical:'Write a fictional event briefing.' };
  const route = '/course-staff/drafts';
  assert.equal((await f.call(route,'POST',data,f.other)).status,404);
  await saved(await f.call(route,'POST',data,f.admin));
  await saved(await f.call(route,'POST',data,f.admin));
  const changes = { action:'save',editVersion:1,title:data.title,description:'Updated overview',lessons:data.lessons,practical:data.practical };
  await saved(await f.call(`${route}/${data.id}/1`,'PATCH',changes,f.admin));
  assert.equal((await f.call(`${route}/${data.id}/1`,'PATCH',changes,f.admin)).status,409);
  const group = await saved(await f.call(`/course-staff/groups/${siteId}`,'GET',undefined,f.admin));
  assert.equal(group.versions.find(course => course.id === data.id).description,'Updated overview');
});

test('lesson media stays private and practice is checked before progress is written', async t => {
  const f = fixture(t);
  const siteId = 'plfc-training', courseId = crypto.randomUUID(), screenshotId = crypto.randomUUID();
  const picture = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aUz8AAAAASUVORK5CYII=','base64'));
  const upload = `/course-staff/media/${siteId}/${screenshotId}`;
  const screenshot = `/course-media/${screenshotId}`;
  assert.equal((await f.call(upload,'PUT',undefined,f.other,NOW,{ body:picture,type:'image/png' })).status,404);
  assert.equal((await f.call(upload,'PUT',undefined,f.admin,NOW,{ body:new TextEncoder().encode('<svg/>'),type:'image/png' })).status,415);
  assert.equal((await saved(await f.call(upload,'PUT',undefined,f.admin,NOW,{ body:picture,type:'image/png' }))).id,screenshotId);
  assert.equal((await saved(await f.call(`/course-staff/media/${siteId}/${crypto.randomUUID()}`,'PUT',undefined,f.admin,NOW,{ body:picture,type:'image/png' }))).id,screenshotId);
  assert.equal((await f.call(screenshot,'GET',undefined,null)).status,401);
  assert.equal((await f.call(screenshot)).status,404);
  const staffShot = await f.call(screenshot,'GET',undefined,f.admin);
  assert.equal(staffShot.headers.get('Content-Type'),'image/png');
  assert.deepEqual(new Uint8Array(await staffShot.arrayBuffer()),picture);

  const question = {id:'q-01',type:'single_choice',mode:'practice',prompt:'What makes an action usable?',
    choices:[{id:'a',text:'An owner and a date'},{id:'b',text:'A colour'}],correct_choice_id:'a',
    explanation:'A named owner can follow up.',source_refs:['CAPTURE:S02']};
  const captions = 'WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nShow an owner and a date.';
  const draft = {id:courseId,siteId,category:'committee',title:'Fictional visual lesson',description:'Learner steps',
    practical:'Write a handover.',lessons:[{title:'Mark an action',body:'Use a fictional item.',
      captureNotes:'Private capture planning',screenshot:{id:screenshotId,alt:'Fictional action list',caption:'Check the owner field.'},
      video:{url:'https://media.example.test/example.mp4',transcript:'Show an owner and a date.',captions},questions:[question]}]};
  const staffDraft = '/course-staff/drafts';
  const invalid = structuredClone(draft);
  invalid.lessons[0].video.url = 'https://example.test/watch';
  assert.equal((await f.call(staffDraft,'POST',invalid,f.admin)).status,400);
  invalid.lessons[0].video.url = draft.lessons[0].video.url;
  invalid.lessons[0].screenshot.id = crypto.randomUUID();
  assert.equal((await f.call(staffDraft,'POST',invalid,f.admin)).status,400);
  await saved(await f.call(staffDraft,'POST',draft,f.admin));
  await saved(await f.call(`${staffDraft}/${courseId}/1`,'PATCH',{action:'publish',editVersion:1},f.admin));
  f.sqlite.prepare(`INSERT INTO member_site_roles (site_id,account_id,role,created_at,updated_at,updated_by,write_id)
    VALUES (?,?,?,?,?,?,?)`).run(siteId,f.member.accountId,'participant',NOW,NOW,'test',crypto.randomUUID());
  const path = `/courses/${courseId}/1`;
  const captionPath = path + '/captions/1';
  const outline = (await saved(await f.call(path))).course;
  assert.deepEqual(outline.lessons,[{title:'Mark an action'}]);
  assert.equal((await f.call(captionPath)).status,404);
  assert.equal((await f.call(screenshot)).status,404);
  const enrolled = (await saved(await f.call(path+'/enrol','POST',{}))).course;
  assert.deepEqual(enrolled.lessons[0].questions[0].choices,question.choices);
  assert.equal(enrolled.lessons[0].questions[0].correct_choice_id,undefined);
  assert.equal(enrolled.lessons[0].captureNotes,undefined);
  assert.equal(enrolled.lessons[0].video.captions,undefined);
  assert.equal(enrolled.lessons[0].video.captionsUrl,'/api/learning'+captionPath);
  assert.equal(await (await f.call(captionPath)).text(),captions);
  assert.equal((await f.call(screenshot)).status,200);
  assert.equal((await f.call(screenshot,'GET',undefined,f.other)).status,404);
  assert.equal((await f.call(path+'/progress','POST',{number:1})).status,400);
  assert.equal((await f.call(path+'/progress','POST',{number:1,answers:{'q-01':'b'}})).status,422);
  assert.deepEqual((await saved(await f.call(path))).course.progress,[]);
  const completed = await saved(await f.call(path+'/progress','POST',{number:1,answers:{'q-01':'a'}}));
  assert.equal(completed.course.lessons[0].questions[0].explanation,question.explanation);
  assert.deepEqual(completed.course.progress,[1]);
  f.sqlite.prepare('UPDATE member_site_roles SET role=? WHERE account_id=?').run('none',f.member.accountId);
  assert.equal((await f.call(screenshot)).status,404);
  assert.equal((await f.call(captionPath)).status,404);

  await saved(await f.call(`${staffDraft}/${courseId}/1`,'PATCH',{action:'revise'},f.admin));
  const second = `${staffDraft}/${courseId}/2`;
  await saved(await f.call(second,'PATCH',{action:'save',editVersion:1,title:draft.title,description:draft.description,
    lessons:draft.lessons,practical:draft.practical,audience:'account'},f.admin));
  await saved(await f.call(second,'PATCH',{action:'publish',editVersion:2},f.admin));
  const open = `/courses/${courseId}/2`;
  assert.equal((await f.call(open+'/captions/1')).status,404);
  await saved(await f.call(open+'/enrol','POST',{}));
  assert.equal(await (await f.call(open+'/captions/1')).text(),captions);
  assert.equal((await f.call(screenshot,'HEAD')).status,200);
  assert.equal((await f.call(captionPath)).status,404);
  await saved(await f.call(open+'/progress','POST',{number:1,answers:{'q-01':'a'}}));
  const practical = await saved(await f.call(open+'/practical','POST',{response:'Record the owner and deadline.',previousAttempt:0}));
  assert.equal(practical.course.assessment.status,'submitted');
});
