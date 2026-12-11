// Co-op Room data: proposed seats, proposed formation steps and the permission rule.
// Nothing here is an appointment, an admission or legal advice. Every seat and
// step is a proposal until Ready SET Co-op is formed and its rules are adopted.

export const ROOM_WORKSPACE_ID = 'b5eab052-b9fd-4eff-9cbd-067e322c9c5f';
export const CNL_URL = 'https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-2020-cnl';
const section = number => CNL_URL + '#sec.' + number;

// The current phase. Only the Webmaster can act until prospective members are
// invited into the room. 'seats-filled' is written and tested but not switched on.
export const ROOM_PHASE = 'webmaster-only';
export const ROOM_PHASES = ['webmaster-only', 'seats-filled'];
export const ROOM_ACTIONS = ['setup', 'create', 'assign', 'claim', 'complete', 'reopen'];

export const SEATS = [
  {
    key: 'webmaster', id: '6a205239-b330-4ff8-9717-129ab35d6cdc', title: 'Webmaster',
    source: 'Set by the rules. This is not an office named in the Co-operatives National Law.', sourceUrl: '',
    requirement: 'Holds every Co-op Room permission until prospective members are invited into the room.',
    duties: ['Look after the website, accounts and sign in.', 'Set up the room and keep its task list up to date.', 'Keep records, history and private details safe.', 'Hand over access when the co-op decides how.'],
  },
  {
    key: 'secretary', id: '27670c7f-bc87-4d7c-a54a-3e0d2d16f1de', title: 'Secretary',
    source: 'Co-operatives National Law (Qld) section 190', sourceUrl: section(190),
    requirement: 'A co-operative must have a secretary. The board appoints the secretary. The secretary must be an adult who ordinarily resides in Australia.',
    duties: ['Proposed: keep meeting notices, agendas and minutes.', 'Proposed: look after the co-op registers and records.', 'Proposed: help the board lodge documents with the Registrar.', 'The adopted rules and the law set the final duties.'],
  },
  {
    key: 'treasurer', id: '040a209e-f904-40ab-b0c4-d3d6eaa8ef6e', title: 'Treasurer',
    source: 'Set by the rules. The Co-operatives National Law does not require a treasurer.', sourceUrl: '',
    requirement: 'Only exists if the co-op rules create it. The founding group decides.',
    duties: ['Proposed: keep the financial records.', 'Proposed: report money matters to the board and members.', 'Proposed: help prepare budgets and the service and capital plan.', 'The adopted rules set the final duties.'],
  },
  {
    key: 'directors', id: '9904a4cc-d44f-429a-a0bd-acf0d2ffe4be', title: 'Directors (the board)',
    source: 'Co-operatives National Law (Qld) sections 172, 173 and 174', sourceUrl: section(172),
    requirement: 'At least 3 directors. At least 2 must ordinarily reside in Australia. The first directors are elected at the formation meeting. A majority must be member directors.',
    duties: ['Proposed: manage the business of the co-op under its rules.', 'Proposed: appoint the secretary.', 'Proposed: report to members at general meetings.', 'The law and the adopted rules set the final duties.'],
  },
  {
    key: 'members', id: '98ce1bad-cf44-49ab-b787-5da3f74e0799', title: 'Members',
    source: 'Co-operatives National Law (Qld) section 26', sourceUrl: section(26),
    requirement: 'Registration needs an application signed by at least 5 suitably qualified members, including 2 directors elected at the formation meeting, unless the Registrar approves a smaller number.',
    duties: ['Proposed: take part in the co-op as the rules describe.', 'Proposed: vote at general meetings as the rules describe.', 'Proposed: help choose the local services the co-op offers.', 'Membership needs a separate admission decision. It is not built here.'],
  },
];
export const SEAT_KEYS = SEATS.map(seat => seat.key);
export const seatByKey = key => SEATS.find(seat => seat.key === key) || null;

const roomTask = (id, title, seat, sourceRef, body, completionCriteria) => ({ id, title, seat, sourceRef, body, completionCriteria });
export const STARTER_TASKS = [
  roomTask('eaa5f6c9-85f1-4ec5-b74d-8488117d3197', 'Agree the local purpose and first services', 'members', 'formation.html#roadmap', 'Proposed step. Write down what the co-op is for and the first local services people want.', 'A short purpose statement the founding group agrees with.'),
  roomTask('3385bfc5-49cb-4a2c-8db0-2b9fb891468e', 'Build the founding group of prospective members', 'members', section(26), 'Proposed step. Registration needs at least 5 suitably qualified members, unless the Registrar approves fewer.', 'A list of people who want to be founding members.'),
  roomTask('bc7cd7b5-57cb-4cd0-9941-5fb0b3d8bfec', 'Choose the cooperative structure', 'members', 'formation.html#choices', 'Proposed step. Decide distributing or non distributing, and whether there are shares.', 'A written choice with the reasons.'),
  roomTask('2782844d-9c60-4148-abf6-1029bf1508d3', 'Prepare the service and capital plan', 'treasurer', 'formation-planner.html#finance-planner', 'Proposed step. Work out costs, income and any member capital. The treasurer seat only exists if the rules create it.', 'A plan the founding group has read.'),
  roomTask('e29ff124-eed5-41b8-a937-3cf6bd2507a2', 'Prepare the rules', 'members', 'cooperative-law.html#rule-workbook', 'Proposed step. Draft the co-op rules with the rule workbook. Get legal review before adopting them.', 'A draft set of rules ready for review.'),
  roomTask('430bf203-229f-4ac6-8ddd-1ebd15b55190', 'Prepare a disclosure statement if one is required', 'members', 'formation.html#roadmap', 'Proposed step. Check with the Registrar whether a formation disclosure statement is needed.', 'A note of what the Registrar said, and the statement if needed.'),
  roomTask('163edd8e-efd7-4031-aa89-77fdca19db31', 'Get preliminary approval of the draft rules', 'members', 'formation.html#roadmap', 'Proposed step. Ask the Queensland Office of Fair Trading to look at the draft rules before the formation meeting.', 'The approval letter or reference.'),
  roomTask('d08bf0bc-8709-41f9-a176-cfd526ed4acf', 'Hold the formation meeting', 'members', section(26), 'Proposed step. The formation meeting approves the rules and elects the first directors.', 'Minutes of the formation meeting.'),
  roomTask('3614a688-c359-4b4d-93e0-98e1e0248f50', 'Elect at least 2 directors at the formation meeting', 'members', section(173), 'Proposed step. Section 26 needs 2 directors elected at the formation meeting to sign the application. Section 173 says the first directors are elected there.', 'Names of the elected directors in the minutes.'),
  roomTask('fe863eaf-34c6-4644-8e5a-946673b202b8', 'Check the board meets the legal minimum', 'directors', section(172), 'Proposed step. At least 3 directors, at least 2 ordinarily resident in Australia (section 172), and a majority of member directors (section 174).', 'A board list that meets these rules.'),
  roomTask('f15853c7-6321-40df-9206-24ac169425ae', 'Appoint a secretary', 'directors', section(190), 'Proposed step. The board appoints the secretary. The secretary must be an adult who ordinarily resides in Australia.', 'The board decision appointing the secretary.'),
  roomTask('29d18c30-d564-487c-8319-3eb19b1f3bd7', 'Sign and certify 2 copies of the proposed rules', 'secretary', section(26), 'Proposed step. The chairperson and secretary of the formation meeting sign and certify 2 copies of the proposed rules.', 'Two signed and certified copies.'),
  roomTask('bbc63ac0-6e36-4913-b2f3-85d816375c9d', 'Lodge the registration application', 'directors', section(26), 'Proposed step. The application is signed by at least 5 members, including 2 directors elected at the formation meeting, unless the Registrar approves fewer.', 'The lodgement reference from the Registrar.'),
  roomTask('cda11f57-0cb2-40cf-a5f2-fdfb1d846e5e', 'Decide whether the rules create a treasurer', 'members', 'Set by the rules', 'Proposed step. The law does not require a treasurer. The founding group decides in the rules.', 'A clause in the draft rules, or a note saying no treasurer.'),
  roomTask('717beb41-6704-4d51-b6ed-687e96bdbafe', 'Invite prospective members into the Co-op Room', 'webmaster', 'docs/cheatsheets/webmaster.md', 'Proposed step. Until this happens the Webmaster holds every permission in this room.', 'A decision by Luke about who to invite and when.'),
];

// The one permission rule for the room. Keep every check in here.
// viewer: { webmaster, status, seats: [seat keys the person holds] }
// In the 'webmaster-only' phase only an active Webmaster can act.
export function roomCan(viewer, action, { phase = ROOM_PHASE, task = null } = {}) {
  if (!viewer || viewer.status !== 'active' || !ROOM_ACTIONS.includes(action) || !ROOM_PHASES.includes(phase)) return false;
  if (viewer.webmaster === true) return true;
  if (phase === 'webmaster-only') return false;
  // Ready for later, not switched on: people in filled seats share the work.
  const seats = Array.isArray(viewer.seats) ? viewer.seats.filter(key => SEAT_KEYS.includes(key)) : [];
  if (!seats.length) return false;
  const taskSeat = task?.details?.seat || '';
  const mine = !taskSeat || seats.includes(taskSeat);
  if (action === 'create') return true;
  if (action === 'assign') return seats.includes('secretary');
  if (action === 'claim') return Boolean(task) && mine && !task.details?.claimedBy && task.status !== 'completed';
  if (action === 'complete' || action === 'reopen') return Boolean(task) && mine;
  return false;
}
