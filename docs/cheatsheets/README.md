# Role handover guides

Handover guides for the roles in the Ready SET Co-op system and the groups connected to it.

Ready SET Co-op is a proposed cooperative. These guides describe how the site and its tools work. They do not mean any role has been formally appointed.

Each guide is written as an onboarding handover for whoever picks up the role.

**These tasks are working demonstrations.**

The tasks and steps in these guides show how the role can run today. They are not fixed rules. They are meant to change and improve through continual learning and process management.

If you find a better way, update the guide. Then add a log entry in `docs/BUILD-STATUS.md` saying what changed and why.

The safety rules still apply until Luke changes them:
- A push to `main` goes live.
- No secrets in the repo.
- Keep the "proposed" wording.

Start with [BUILD-STATUS.md](../BUILD-STATUS.md). It says where the build is up to.

## How to use this index

1. Find the role you are taking on.
2. Open its handover guide if it exists.
3. If it is marked "to come", start with the Webmaster guide and the source files listed for the role.

## Guides that exist

The Webmaster guide is about website processes and onboarding. The technical guide is for the AI agents Luke asks to do the coding.

| Role | What this role takes on | Handover guide |
| --- | --- | --- |
| Webmaster | Runs the website and its tools, and welcomes and onboards the first members and other visitors. Written for someone who does not code. | [webmaster.md](webmaster.md) |
| AI agents doing coding work | Make code and content changes for Luke, test them, and show Luke before anything goes live. | [technical-guide-for-ai-agents.md](technical-guide-for-ai-agents.md) |

## Guides to come

Only roles that exist in this repo are listed. Each one says where the repo defines it.

### Site access roles

Defined in `scripts/process-map.mjs` (`accessRoles`, `accessTools`), `docs/MEMBER-SERVICES.md` and `migrations/0006_member_services.sql`.

| Role | What this role takes on | Handover guide |
| --- | --- | --- |
| Group committee | Reviews its own group's applications, writes private group notices, drafts roles, and writes and assesses its group's courses. | To come |
| Group participant | Opens private group notices and group courses. Not an office. Access comes when a group accepts an application, or when the Webmaster assigns it (`docs/MEMBER-SERVICES.md`). | To come |
| Account holder | Manages their own details, checks and applications, and takes courses open to all account holders. Not an office. | To come |
| Visitor | Uses the public pages, tries the sample lesson and sends an enquiry. | No guide needed |

The Webmaster is the one site role that is a flag on an account (`migrations/0005_member_accounts.sql`, column `webmaster`). Group roles are only `participant`, `committee` or `none` (`migrations/0006_member_services.sql`).

### Authorised organiser (older route)

| Role | What this role takes on | Handover guide |
| --- | --- | --- |
| Configured legacy Access organiser | A trusted global operator route, kept for compatibility. See `docs/MEMBER-SERVICES.md` (access table) and `docs/CLOUDFLARE-OPERATIONS.md`. | To come |

### Workflow helpers named on the process maps

Defined in `scripts/process-map.mjs` (`actors`).

| Role | What this role takes on | Handover guide |
| --- | --- | --- |
| Ready SET Co-op reviewer | Reviews and makes decisions in the workflows shown on the process maps. | To come |
| Committee member assessing a course (assessor) | Assesses learners' practical tasks. | To come |
| Named employer or volunteer host | Outside the site. Receives consented, approved referrals (`tests/work-role-referrals.test.mjs`). | To come |

### Club office holders (training course drafts)

These are offices of existing or planned clubs, not offices of the co-op. They are defined as course drafts in `migrations/0012_project_course_drafts.sql`, `migrations/0013_plfc_course_curricula.sql` and `migrations/0014_sandy_sports_course_curricula.sql`. `docs/LEARNING-AND-WORK.md` says Point Lookout Fishing Club is an existing club and Sandy Sports is a project heading towards club formation.

| Club | Role | What this role takes on | Handover guide |
| --- | --- | --- | --- |
| Point Lookout Fishing Club | President | The duties in the "PLFC President handover" course draft. | To come |
| Point Lookout Fishing Club | Vice President | The duties in the "PLFC Vice President handover" course draft. | To come |
| Point Lookout Fishing Club | Secretary | The duties in the "PLFC Secretary handover" course draft. | To come |
| Point Lookout Fishing Club | Assistant Secretary | The duties in the "PLFC Assistant Secretary handover" course draft. | To come |
| Point Lookout Fishing Club | Treasurer | The duties in the "PLFC Treasurer handover" course draft. | To come |
| Point Lookout Fishing Club | Webmaster (the club's website officer, not the co-op Webmaster) | The duties in the "PLFC Webmaster handover" course draft. | To come |
| Sandy Sports (proposed club) | President, Vice President, Secretary, Assistant Secretary, Treasurer, Webmaster | The duties in each role's "Sandy Sports ... preparation" course draft. | To come |
| Sandy Sports (proposed club) | Sport lead, Film lead, Facilities lead | The duties in each lead's course draft. | To come |
| Sandy Sports (proposed club) | Committee member | The duties in the committee member course draft. | To come |

The course drafts are the source for what each club role takes on. Read the draft in Course builder before writing that role's guide.

### Network roles (training course drafts)

Defined in `migrations/0012_project_course_drafts.sql` and later course files. These are course drafts for proposed projects.

| Network | Roles | Handover guide |
| --- | --- | --- |
| Straddie Noticeboard Network | Editorial reviewer, feed steward, venue host, screen caretaker, community contributor, business publisher, welcome volunteer | To come |
| Minjerribah Screen & Media Network | Producer, researcher and writer, camera and sound crew, editor and captions, permissions and cultural review coordinator, screening crew, venue host, story contributor, trainee | To come |

## Not listed on purpose

The co-op's own board, directors and officers are not named in the repo yet. The formation pages treat "Directors and officers" and "Directors and roles" as record areas only (`formation-data.js`, `docs/FORMATION-GOVERNANCE-HUB.md`). They say recording a role does not make a legal appointment.

When members choose their offices, add them here.

The operator is Luke Hayes, trading as Strange But True (`AGENTS.md`, `README.md`). Luke's operator and Webmaster duties are covered in [webmaster.md](webmaster.md). Coding and technical work is in [technical-guide-for-ai-agents.md](technical-guide-for-ai-agents.md).

## Writing a new handover guide

1. Read the source files listed for the role.
2. Write it to the person picking up the role.
3. Use these parts: Your first day, Tasks you'll do regularly, the task steps, and Handing over to the next person.
4. Use real button names, files and citations. Do not invent steps. Put coding and technical steps in the technical guide for AI agents, not in a guide for people who do not code.
5. Keep the "proposed" wording.
6. Add the guide to the table above, and log it in BUILD-STATUS.md.
7. Treat the new guide's tasks as working demonstrations too. They can change through continual learning and process management. The safety rules above still apply until Luke changes them.
