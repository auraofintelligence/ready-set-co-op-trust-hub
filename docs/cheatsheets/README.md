# Office holder cheat sheets

Short guides for the people who run Ready SET Co-op and the groups connected to it.

Ready SET Co-op is still a proposed cooperative. These guides describe how the site and its tools work today. They do not mean any role has been formally appointed.

Start with [BUILD-STATUS.md](../BUILD-STATUS.md). It says where the build is up to.

## Done

- **Webmaster**: [webmaster.md](webmaster.md)

## To come

Each of these is "to come". No sheet is written yet.

Only roles that exist in this repo are listed. Each one says where the repo defines it.

### Site access roles (what the portal can do for each person)

Defined in `scripts/process-map.mjs` (`accessRoles`, `accessTools`), `docs/MEMBER-SERVICES.md` and `migrations/0006_member_services.sql`.

- **Group committee**: to come. Reviews its own group's applications, writes private group notices, drafts roles, and writes and assesses its group's courses.
- **Group participant**: to come. Opens private group notices and group courses. Not an office. Access comes when a group accepts an application, or when the Webmaster assigns it (`docs/MEMBER-SERVICES.md`).
- **Account holder**: to come. Any signed in person. Not an office.
- **Visitor**: no sheet needed. Public pages only.

The Webmaster is the one site role that is a flag on an account (`migrations/0005_member_accounts.sql`, column `webmaster`). Group roles are only `participant`, `committee` or `none` (`migrations/0006_member_services.sql`).

### Authorised organiser (older route)

- **Configured legacy Access organiser**: to come. A trusted global operator route kept for compatibility. See `docs/MEMBER-SERVICES.md` (access table) and `docs/CLOUDFLARE-OPERATIONS.md`.

### Workflow helpers named on the process maps

Defined in `scripts/process-map.mjs` (`actors`).

- **Ready SETCO reviewer**: to come.
- **Committee member assessing a course (assessor)**: to come.
- **Named employer or volunteer host**: outside the site. To come.

### Club office holders (training course drafts)

These are offices of existing or planned clubs, not offices of the co-op. They are defined as course drafts in `migrations/0012_project_course_drafts.sql`, `migrations/0013_plfc_course_curricula.sql` and `migrations/0014_sandy_sports_course_curricula.sql`. `docs/LEARNING-AND-WORK.md` says Point Lookout Fishing Club is an existing club and Sandy Sports is a project heading towards club formation.

**Point Lookout Fishing Club (PLFC)**

- President: to come
- Vice President: to come
- Secretary: to come
- Assistant Secretary: to come
- Treasurer: to come
- Webmaster (the club's website officer, not the co-op Webmaster): to come

**Sandy Sports (proposed club)**

- President, Vice President, Secretary, Assistant Secretary, Treasurer and Webmaster: to come
- Sport lead: to come
- Film lead: to come
- Facilities lead: to come
- Committee member: to come

### Network roles (training course drafts)

Defined in `migrations/0012_project_course_drafts.sql` and later course files. These are course drafts for proposed projects.

- Straddie Noticeboard Network: editorial reviewer, feed steward, venue host, screen caretaker, community contributor, business publisher, welcome volunteer. To come.
- Minjerribah Screen & Media Network: producer, researcher and writer, camera and sound crew, editor and captions, permissions and cultural review coordinator, screening crew, venue host, story contributor, trainee. To come.

## Not listed on purpose

The co-op's own board, directors and officers are not named in the repo yet. The formation pages treat "Directors and officers" and "Directors and roles" as record areas only (`formation-data.js`, `docs/FORMATION-GOVERNANCE-HUB.md`). They say recording a role does not make a legal appointment.

When members choose their offices, add them here.

The operator is Luke Hayes, trading as Strange But True (`AGENTS.md`, `README.md`). Luke's operator and Webmaster duties are covered in [webmaster.md](webmaster.md).
