import { pathwayFile, pathwayGroups, pathways } from './pathways.mjs';

export const directoryGroups = [
  { id: 'participate', title: 'Work, learn and take part', pages: [
    ['jobs.html', 'Training & work', 'Find paid work, working holiday support, training and community volunteering.'],
    ['events.html', 'Events & experiences', 'Explore local events, screenings, workshops and ways to help deliver them.'],
    ['join.html', 'Take part', 'Try a sample lesson or send an enquiry about work, training or community participation.'],
  ] },
  { id: 'local-information', title: 'Local information and project support', pages: [
    ['map.html', 'Map', 'Find public places and facilities on Minjerribah, or suggest a correction.'],
    ['media-assets.html', 'Notices, news & media', 'Find the Straddie Noticeboard Network, local media and disruption information.'],
    ['grant-roadmap.html', 'Grants & project readiness', 'Prepare a project, check a funding fit and plan its delivery.'],
    ['boundaries.html', 'Permissions & support', 'Find help with permissions, consent, insurance, responsibilities and records.'],
    ['work-records.html', 'Work & volunteer records', 'See what employers and volunteer hosts need to check and how long to keep records.'],
  ] },
  { id: 'co-op', title: 'Membership, formation and governance', pages: [
    ['members.html', 'Members & decisions', 'See how to help form the co-op and how members would choose its work.'],
    ['formation.html', 'Start a co-op', 'Follow the steps from a founding group to a registered cooperative.'],
    ['cooperative-law.html', 'Queensland law & rules', 'Find official guidance on model rules, disclosure, meetings and registration.'],
    ['governance.html', 'Running the co-op', 'Understand member decisions, board responsibilities, finance and records.'],
    ['formation-planner.html', 'Formation planner', 'Use the public planner, budget calculator and downloadable workbooks.'],
    ['cooperative-network.html', 'Co-ops in other communities', 'Explore how other communities could adapt the tools and governance locally.'],
  ] },
  { id: 'private-page', title: 'Accounts and private workspaces', pages: [
    ['portal.html', 'Member portal', 'Sign in or create an account. Open your group information, courses and tools available to your role.'],
    ['manage.html', 'Organiser workspace', 'Authorised organisers can manage formation records, enquiries and map reviews.'],
    ['co-op-room.html', 'Co-op Room', 'Private working room for forming Ready SET Co-op. Webmaster only for now.'],
  ] },
  { id: 'about-site', title: 'About Ready SET Co-op', pages: [
    ['index.html', 'Home', 'See what Ready SET Co-op is building and find the main ways to get involved.'],
    ['about.html', 'About Ready SET Co-op', 'Learn who is organising the co-op, why it is forming and what it could do.'],
    ['ecosystem-links.html', 'Sources & connected work', 'Explore related projects and the research behind the proposal.'],
    ['how-it-works.html', 'How it works', 'Choose an activity and follow the people, steps and handovers on the process map.'],
    ['workflows.html', 'Workflows', 'See each process in order with a colour and name for who acts.'],
    ['access-map.html', 'Site map & access', 'See the ways into the site and which roles can access each set of tools.'],
    ['site-map.html', 'Site directory', 'Find all Ready SET Co-op pages, grouped by what you want to do.'],
  ] },
  { id: 'earlier-pages', title: 'Earlier research', pages: [
    ['trust-ladder.html', 'Earlier research: Sharing safely', 'Earlier ideas for sharing equipment, information and responsibilities.'],
    ['ballow-road.html', 'Earlier research: A shared workspace', 'Concepts and reference photos for a possible Ballow Road community workspace.'],
    ['horizon.html', 'Earlier research: Longer-term ideas', 'Earlier materials and technology research connected to community learning.'],
  ] },
  ...pathwayGroups.map(([id, title]) => ({
    id, title,
    pages: pathways.filter(pathway => pathway.group === id).map(pathway => [
      pathwayFile(pathway.id), pathway.title, pathway.summary,
    ]),
  })),
];

const pages = new Map(directoryGroups.flatMap(group => group.pages).map(entry => [entry[0], entry]));
export const pageLabel = file => pages.get(file)[1];
export const menuGroups = [
  { id: 'resources', label: 'Resources', routes: ['media-assets.html', 'grant-roadmap.html', 'boundaries.html', 'work-records.html', 'how-it-works.html', 'site-map.html'] },
  { id: 'coop', label: 'Co-op', routes: [
    ...directoryGroups.find(group => group.id === 'co-op').pages.map(([file]) => file), 'about.html',
  ] },
];
export const menuPrimary = ['map.html', 'jobs.html', 'events.html'];
export const menuActions = ['join.html', 'portal.html'];
export const mainMenuRoutes = [...menuPrimary, ...menuGroups.flatMap(group => group.routes), ...menuActions];
export const footerRoutes = ['about.html', 'ecosystem-links.html', 'how-it-works.html', 'site-map.html'];
export const publicPageSequence = [
  'index.html',
  'events.html',
  'jobs.html',
  'media-assets.html',
  'grant-roadmap.html',
  'boundaries.html',
  'work-records.html',
  'map.html',
  'members.html',
  'formation.html',
  'cooperative-law.html',
  'governance.html',
  'formation-planner.html',
  'cooperative-network.html',
  'join.html',
  'about.html',
  'ecosystem-links.html',
  'how-it-works.html',
  'workflows.html',
  'access-map.html',
  'site-map.html',
  'trust-ladder.html',
  'ballow-road.html',
  'horizon.html',
].map(file => [file, pageLabel(file)]);

export const publicPageFiles = new Set([
  ...publicPageSequence.map(([file]) => file), ...pathways.map(pathway => pathwayFile(pathway.id)),
]);

// Public descriptions of the site. Use the corresponding server checks for authorisation.
export const actorTypes = {
  self: 'You',
  person: 'Named person',
  team: 'Authorised team',
  site: 'Ready SET Co-op site',
  outside: 'Outside the site',
};

export const actors = {
  visitor: ['You, browsing', 'self'],
  participant: ['You, signed in', 'self'],
  account: ['You, with your account', 'self'],
  reviewer: ['Ready SET Co-op reviewer', 'person'],
  webmaster: ['Webmaster', 'person'],
  assessor: ['Committee member assessing the course', 'person'],
  committee: ['Group committee', 'team'],
  organiser: ['Authorised organiser', 'team'],
  host: ['Named employer or volunteer host', 'outside'],
  issuer: ['Issuer or official register', 'outside'],
  rto: ['Registered training provider', 'outside'],
  site: ['Ready SET Co-op site', 'site'],
};

export const portalTabs = {
  participant: [
    ['profile', 'My details'],
    ['learning', 'Learning & work'],
    ['applications', 'My applications'],
    ['groups', 'My groups'],
    ['security', 'Account security'],
  ],
  officers: [
    ['webmaster', 'Webmaster'],
    ['security', 'Account security'],
    ['committee', 'Committee'],
    ['course-staff', 'Course builder'],
  ],
};

export const accessRoles = [
  ['visitor', 'Visitor', 'Use the public site, try a lesson and send an enquiry.'],
  ['participant', 'Account holder', 'Take courses open to all account holders and manage your details, checks and applications.'],
  ['group-member', 'Group participant', 'Open private notices and take courses available to people with access to your group.'],
  ['committee', 'Group committee', 'Manage the group assigned to you. A Webmaster records the access grant.'],
  ['webmaster', 'Webmaster', 'Manage accounts, course audiences, published roles, evidence review and group access. Preview drafts from any group in Course builder and test any released course in the participant view.'],
];

export const accessTools = [
  ['Public guides, sample lesson and enquiries', ['visitor', 'participant', 'group-member', 'committee', 'webmaster']],
  ['Own profile, checks, applications and security', ['participant', 'group-member', 'committee', 'webmaster']],
  ['Released courses open to all account holders', ['participant', 'group-member', 'committee', 'webmaster']],
  ['Private group notices for the groups you can see', ['group-member', 'committee', 'webmaster']],
  ['Released group courses', ['group-member', 'committee', 'webmaster']],
  ['Group applications, notices and linked governance records', ['committee', 'webmaster']],
  ['Group course drafts and practical assessments where enabled', ['committee', 'webmaster']],
  ['Account access, local group listings and invitations', ['webmaster']],
  ['Draft work or volunteer roles in an assigned group', ['committee', 'webmaster']],
  ['Private evidence decisions, open roles and referral approval', ['webmaster']],
  ['Expressions of interest and public map review', ['webmaster']],
];

export const standingRules = [
  'During the pilot, Luke Hayes, trading as Strange But True, operates the site and the Webmaster handles access, reviews and referrals, so there is one simple place where decisions happen. Once the co-op forms, members would decide which of these move to their board, officers and group committees. Each handover is recorded with its original operator, the receiving co-op, what moves, consent and the date it takes effect.',
  'An account opens your own tools and courses released to all account holders. Group courses open to people with access to that group and to the Webmaster for troubleshooting. Acting or deputy duties need an explicit access grant.',
  'Employers keep payroll and employment records. Volunteer hosts keep their own volunteer, safety and screening registers. A training provider keeps formal student and assessment records.',
  'The portal records evidence decisions and when they were made. Keep passport scans, bank details and tax file numbers in the appropriate authorised system.',
  'A check can expire before its record is due for disposal. Retention depends on the reason for keeping the record, who holds it and when its clock starts.',
];

export const workflows = [
  { id: 'take-part', title: 'Start taking part', branch: 'start', href: 'join.html', keywords: 'join sign up account enquiry sample lesson', steps: [
    ['Try a lesson or look through the public guides', 'visitor'],
    ['Ask about taking part or create a free account', 'visitor'],
    ['Record your enquiry or open your private portal', 'site'],
    ['Choose the work, volunteering or learning you want to explore', 'participant'],
  ] },
  { id: 'create-account', title: 'Create your account', branch: 'start', href: 'portal.html', keywords: 'sign up register create account username password passkey recovery codes privacy', steps: [
    ['Choose a username and password, and read the privacy information', 'visitor'],
    ['Create the account and open your private portal', 'site'],
    ['Keep the eight recovery codes somewhere private if you want a backup', 'participant'],
    ['Add a passkey on this device if you’d like one (optional)', 'participant'],
    ['Fill in your details and contact choices', 'participant'],
  ] },
  { id: 'sign-in-recover', title: 'Sign in or get back in', branch: 'start', href: 'portal.html', keywords: 'log in sign in forgot password lost recovery code recovery link passkey locked out sessions', steps: [
    ['Sign in with your username and password, or a passkey you added', 'account'],
    ['Forgot your password? Use one recovery code with your username', 'account'],
    ['No codes left? Ask for help and confirm who you are privately', 'account'],
    ['Prepare a one-hour recovery link and share it privately', 'webmaster'],
    ['Choose a new password. Old sign-ins, links and codes stop working', 'account'],
    ['Open a new session and issue eight new recovery codes', 'site'],
  ] },
  { id: 'join-a-group', title: 'Join a local group', branch: 'groups', href: 'portal.html?view=applications', keywords: 'membership application club consent admission notices', steps: [
    ['Apply to an open group', 'participant'],
    ['Review your application or ask for more detail', 'committee'],
    ['Open the group information if participation is accepted', 'site'],
    ['Read the group notices or follow up on your application', 'participant'],
  ] },
  { id: 'learn', title: 'Take a short course', branch: 'learn', href: 'portal.html?view=learning', keywords: 'study training course lesson questions completion experience', steps: [
    ['Choose a course open to all account holders or to a group you can access', 'participant'],
    ['Work through the lessons and any required practice', 'participant'],
    ['Review practical work where a sign-off is required', 'assessor'],
    ['Show the completion in your profile when the requirements are met', 'site'],
  ] },
  { id: 'check-proof', title: 'Get your proof checked', branch: 'work', href: 'portal.html?view=learning#portal-learning-evidence', keywords: 'verify documents licence visa English evidence skill expired', steps: [
    ['Request a check for a relevant skill, licence or credential', 'participant'],
    ['Arrange a private way to check the supporting proof', 'reviewer'],
    ['Confirm the credential with the issuer when appropriate', 'issuer'],
    ['Record the result, what was checked and any expiry', 'reviewer'],
    ['Show your result and any follow-up in your profile', 'site'],
  ] },
  { id: 'my-records', title: 'See or download your own records', branch: 'start', href: 'portal.html?view=profile', keywords: 'my data privacy export download update contact details consent', steps: [
    ['Open My details in your portal', 'participant'],
    ['Update your contact choices. Earlier submitted applications keep what was sent', 'participant'],
    ['Download a copy of your own records', 'participant'],
    ['Leave out passwords, keys and other people’s records from the download', 'site'],
  ] },
  { id: 'role-onboarding', title: 'Find or offer a role', branch: 'work', href: 'portal.html?view=learning#portal-work-start', keywords: 'apply job volunteer shifts employer host roster referral working holiday pre-vetting', steps: [
    ['Tell the organiser about the role, the terms and what to check', 'host'],
    ['Draft the role and identify the host account', 'committee'],
    ['Open the role after checking who can act and what proof is needed', 'webmaster'],
    ['Choose the role and agree what may be shared with its host', 'participant'],
    ['Check the evidence and release the referral', 'reviewer'],
    ['Record the host checks and contact the person to agree the next step', 'host'],
  ] },
  { id: 'keep-records', title: 'Keep the right records', branch: 'work', href: 'work-records.html', keywords: 'payroll records compliance retention pay slips award payroll tax volunteering accounting', steps: [
    ['Identify the legal employer or volunteer host', 'host'],
    ['Keep the verification result and the referral decision', 'reviewer'],
    ['Keep the work, pay, induction or volunteer records that apply', 'host'],
    ['Review which records are due for disposal and any reason to retain them', 'host'],
  ] },
  { id: 'appoint-officer', title: 'Give someone group access', branch: 'groups', href: 'portal.html#committee-invitations-title', keywords: 'invitation appoint officer deputy administer webmaster permissions', steps: [
    ['Confirm who is authorised to act for the group', 'committee'],
    ['Assign group access or issue a private invitation', 'webmaster'],
    ['Accept the invitation and set up sign-in if needed', 'participant'],
    ['Open tools for the assigned group', 'site'],
  ] },
  { id: 'publish-course', title: 'Build and publish a course', branch: 'learn', href: 'portal.html#panel-course-staff', keywords: 'author editor publish quiz course builder video assessment audience account holder', steps: [
    ['Create a draft in the learning group', 'committee'],
    ['Add lessons, guides and checks that fit the topic', 'committee'],
    ['Preview the learning and confirm it is ready', 'committee'],
    ['For a group course, publish to people with group access', 'committee'],
    ['For a course open to all account holders, set the audience and publish', 'webmaster'],
  ] },
  { id: 'group-notice', title: 'Share a group notice', branch: 'groups', href: 'portal.html#panel-committee', keywords: 'post bulletin edit archive notice group committee', steps: [
    ['Choose the group you manage', 'committee'],
    ['Write the notice and check who can open any linked document', 'committee'],
    ['Publish to the group feed', 'committee'],
    ['Show the notice to people with group access', 'site'],
  ] },
  { id: 'map-correction', title: 'Add or correct a public place', branch: 'start', href: 'map.html', keywords: 'pin map submit public places facilities', steps: [
    ['Choose the location and suggest the change', 'visitor'],
    ['Send the suggestion for review', 'visitor'],
    ['Check the details and decide what can be shared', 'webmaster'],
    ['Update the public map after approval', 'site'],
  ] },
  { id: 'formation-records', title: 'Keep formation and governance records', branch: 'groups', href: 'manage.html#governance', keywords: 'organiser workspace governance decisions evidence minutes formation records export history', steps: [
    ['Open the workspace linked to your group. Webmasters can open every workspace', 'committee'],
    ['Add a decision, evidence or follow-up with who is responsible', 'committee'],
    ['Save against the version on screen, so two people can’t overwrite each other', 'site'],
    ['Archive old records instead of deleting them. History is kept', 'site'],
    ['Export the workspace for safekeeping or a handover', 'committee'],
  ] },
  { id: 'follow-up-interest', title: 'Follow up an expression of interest', branch: 'groups', href: 'manage.html#register-title', keywords: 'enquiry expression of interest follow up contact pilot partner founding register export', steps: [
    ['Send an enquiry about work, training or taking part', 'visitor'],
    ['Save it with a reference, the consent given and the original operator', 'site'],
    ['Review it: contacted, pilot partner, interested in founding or withdrawn', 'webmaster'],
    ['Keep private follow-up notes and contact the person about a next step', 'webmaster'],
    ['Download the private register for safekeeping or a handover', 'webmaster'],
  ] },
  { id: 'form-coop', title: 'Form the cooperative', branch: 'groups', href: 'formation.html', keywords: 'found cooperative board registrar rules shares register membership', proposed: true, steps: [
    ['Help work out the activities, membership and rules', 'visitor'],
    ['Prepare the formation documents and decisions', 'organiser'],
    ['Apply to register with the Queensland regulator', 'organiser'],
    ['Record the registration and agreed transfer of services', 'organiser'],
  ] },
  { id: 'supply-workers', title: 'Supply workers to a host', branch: 'work', href: 'work-records.html#operating-models', keywords: 'labour hire licensing host shifts workforce', proposed: true, steps: [
    ['Confirm the supply arrangement and licence requirements', 'organiser'],
    ['Agree duties, supervision and safety arrangements', 'host'],
    ['Manage payroll and records where the provider employs the workers', 'organiser'],
    ['Keep the reports and supporting records required by the licence', 'organiser'],
  ] },
  { id: 'formal-training', title: 'Offer nationally recognised training', branch: 'learn', href: 'work-records.html#operating-models', keywords: 'ASQA RTO qualification certificate assessment placement statement attainment', proposed: true, steps: [
    ['Choose a training product on the provider’s approved scope', 'rto'],
    ['Enrol and submit the required assessments', 'participant'],
    ['Assess competency and issue the formal result', 'rto'],
    ['Keep the assessment and certification records under their own rules', 'rto'],
  ] },
];

export const branches = [
  ['start', 'Get started', 'Find your way in, try a lesson or ask a question.'],
  ['work', 'Work & volunteer', 'See what a role requires, get checked and take the next step.'],
  ['learn', 'Learn & teach', 'Take a short course or build training for a group or all account holders.'],
  ['groups', 'Run a group', 'Find group tools, committee access and the co-op formation work.'],
];

export const recordModels = [
  ['Sole trader or small business', '', 'Keep prescribed employee records for 7 years. Give each employee a payslip within one working day of payment. Tax and payroll records generally have a separate 5-year minimum.', 'Fair Work Ombudsman record-keeping guide', 'https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips'],
  ['Queensland cooperative', 'Future Ready SET Co-op stage', 'Keep the applicable members and directors registers and meeting minutes. Keep financial records for 7 years after the transactions are completed. Keep employer records for anyone the cooperative itself employs.', 'Queensland Co-operatives National Law, section 265', 'https://www.legislation.qld.gov.au/view/whole/html/current/act-2020-cnl#sec.265'],
  ['Private employment agent', 'Where the legal test applies', 'Keep the worker, employer and placement registers for at least 6 years after the end of the year the last entry relates to. Keep relevant correspondence for at least 6 years after receipt or creation, as applicable.', 'Queensland Private Employment Agents Code of Conduct', 'https://www.legislation.qld.gov.au/view/whole/html/inforce/2026-09-01/sl-2026-0092'],
  ['Labour hire provider', 'Future service', 'Keep prescribed licensing and reporting records for at least 7 years after ceasing to hold the licence. A report is due within 28 days after each six-month reporting period.', 'Queensland labour hire records regulation', 'https://www.legislation.qld.gov.au/view/pdf/inforce/current/sl-2018-0035'],
  ['Registered training organisation', 'Future service', 'Keep records of issued qualifications and statements of attainment for 30 years. Keep submitted assessment records for 2 years after the student completes the training product. A funder or training product can set extra rules.', 'Australian Skills Quality Authority certification and records guide', 'https://www.asqa.gov.au/for-providers/standards-for-RTOs/practice-guides/compliance-standards-for-rtos/integrity-of-nationally-recognised-training-practice-guide'],
  ['Volunteer host or club', '', 'Keep role, induction, activity and required screening records. Choose retention for ordinary volunteer records according to purpose, law, funding and insurance. Covered organisations keep a notifiable safety incident record for at least 5 years after notification.', 'Volunteering Australia National Standards', 'https://www.volunteeringaustralia.org/wp-content/uploads/National-Standards-for-Volunteer-Involvement-2024.pdf'],
  ['Incorporated club or association', '', 'Keep prescribed financial records, including reimbursement records where relevant, for at least 7 years after the final entry.', 'Queensland incorporated associations guide', 'https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/5a17161f-2866-4c2c-8e03-37fc0f6512f8/incorporated-associations-smart-guide.pdf'],
  ['Registered charity', '', 'Keep the operational and financial records required by the Australian Charities and Not-for-profits Commission for 7 years.', 'Charity record-keeping guide', 'https://www.acnc.gov.au/for-charities/manage-your-charity/obligations-acnc/keeping-charity-records'],
  ['Regulated child-related work', '', 'Keep the required Blue Card register and link eligible workers or volunteers before they start where required. Check separately whether child-safety and reportable-conduct obligations apply.', 'Queensland Blue Card obligations', 'https://www.qld.gov.au/jobs/blue-card/system/rights-and-obligations/organisations'],
  ['Registered disability services provider', '', 'Where the registered provider’s worker screening rules apply, keep prescribed risk-assessed role and worker screening records for 7 years from the date each record is made.', 'National Disability Insurance Scheme Worker Screening Rules, section 21', 'https://www.legislation.gov.au/F2018L00887/2021-07-31/2021-07-31/text/original/epub/OEBPS/document_1/document_1.html'],
];
