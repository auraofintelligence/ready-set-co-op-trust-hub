# Build status: where we are up to

Ready SET Co-op is a proposed cooperative. Nothing here means it is registered.

This is the one file to read first when you come back. Luke and every AI helping him add to the log below at the end of each session.

## Session log (newest first)

Add your entry at the top of this list. Keep it short.

Template:

```
### YYYY-MM-DD (day), who / which AI, device
- Changed: what files or settings, and the commit or branch
- Checked: what you ran (npm run check, npm test, live health check)
- Not done / unsure: anything left open
- Next: what should happen next
```

### 2026-12-18 (Fri), Codex, Windows PC, how Straddie works
- Added an island guide beside the map with Translink, mail collection and working holiday links. Post office uses the public service picture. Added searchable routes 880 and 881 and a separate hail and ride choice with reviewer guidance. Updated the working holiday dates and Queensland deadline using Home Affairs.
- Checked 68 pages and 228 tests. Two local server startup timeouts passed on a separate run. Rebuilt successfully after the local servers finished. Verified the guide and pin controls in Edge at 1166, 390 and 320 pixels. No live records added.
- Check the Home Affairs transition again by 28 February 2027. Confirm postal arrangements locally before adding office-specific addressing advice.

### 2026-12-18 (Fri), Codex, Windows PC, place pictures and community icons
- Tapping a spot opens 48 searchable pictures. Drag the pin to adjust its location. Bus stops have sign, seating, shelter and direction prompts. A contributor can also request an icon privately or supply a picture with permission.
- Reviewers see the request or thumbnail. Approved pictures belong to the individual place. Adding one to the shared collection is a separate decision.
- Checked all 227 tests, site checks, production build and Edge at 1166, 390 and 320 pixels in regular and full-screen views. Test submissions used a separate local database. Verify the public map after deployment.

### 2026-12-18 (Fri), Codex, Windows PC, navigate while placing pins
- Enabled wheel zoom in pin mode and full screen. Dragging, pinching and double-clicking to zoom leave the current step and selected coordinates intact. A single tap picks a spot until review.
- Checked 48 map tests, Edge mouse and touch gestures, cancellation and review. Ordinary page scrolling returns after closing pin mode outside full screen. No live submissions or data changes.

### 2026-12-18 (Fri), Codex, Windows PC, unobstructed pin instructions
- Moved all three pin steps outside the map canvas. The guide sits on the left in wide map panels and below the map on narrow ones. The marker now needs to avoid only the zoom buttons and attribution.
- Verified the guide and map do not overlap in regular and full-screen Edge layouts at 1166, 390 and 320 pixels. No changes to submissions or publication. Recheck at the public URL after the push.

### 2026-12-18 (Fri), Codex, Windows PC, full screen and guided pins
- Fixed the desktop grid alignment that reduced the expanded map to a strip. Refit on panel and size changes. Framed the bay to avoid the offshore imagery edge on wide screens.
- Drop pin now explains placement, lets people move and confirm a visible marker, then offers a separate sending step. Name and detailed form stay optional. No data model changes.
- Checked 46 map tests and site links. Edge checked 1166 by 925, 390 and 320 pixels, including denied GPS, confirmation and cancellation. Luke asked to push immediately. Verify the live map after deployment.

### 2026-12-18 (Fri), Codex, Windows PC, release
- Luke approved publishing the Straddie changes below. Release via the connected GitHub main branch and the existing ready-setco Worker. No new migrations or changes to account configuration.
- Confirmed the GitHub base, production target and local test results. Check Cloudflare activation and live homepage, map, enquiry and public API responses after the push. Keep private test records out of production.

### 2026-12-18 (Fri), Codex, Windows PC, custom software
- Added a distinct custom software interest to the homepage, participation form, intake validation, private review and member profiles. Optional needs use the existing private message and receipt. No schema change.
- Tested the club path through local SQLite and organiser review, profile persistence, mixed interests and deselection. Verified 221 tests, 68 pages, the public build and Edge at 320, 390 and 1150 pixels.
- Local only. No system access, disaster integration, publication or deployment. See the [pilot guide](../pilot/README.md) for follow-up with willing clubs and businesses.

### 2026-12-18 (Fri), Codex, Windows PC, automatic map
- Luke requested automatic opening. Map view now fits Straddie before fetching aerial tiles, loads the register independently, delays the icon picker, groups filters and offers a road map when imagery stalls. GPS remains opt-in. Updated the earlier click-to-load instructions.
- Checked 68 pages, 3584 local links and assets, 220 tests, public build and Edge at 320, 390 and 1360 pixels including stalled imagery. The preview loaded 6 phone tiles and 12 desktop tiles in the final aerial check.
- Local branch only. Provider response times vary. Check again on an island mobile connection before release.

### 2026-12-18 (Fri), Codex, Windows PC, integrated pilot
- Superseded the practice site below. Removed invented activity, added [real homepage routes](../pilot/README.md) and a reviewable need or offer with optional times and terms in the existing private form on `feature/straddie-pilot`.
- Island digital twin starts with the public place register. Added an observation date filter before pagination, a dated revisit through existing moderation, and a separate place enquiry. No migration or publishing change.
- Verified 219 tests, 68 pages and 3585 local links and assets, public build and Edge at 320, 420 and 1150 pixels. Local preview uses its own empty database. No production push, mail, external submission or access change.
- Next, confirm a human reviewer, public data permissions and a first field check. Keep bookings, live data feeds, recovery alerts and AI matching out of current capability claims.

### 2026-12-18 (Fri), Codex, Windows PC
- Built a [local Straddie pilot](../pilot/README.md) on `feature/straddie-pilot` from `8f0a959`. Three practice views cover enquiries, offers, handover, commercial conflicts, a notice change and separate records for money, voluntary time and learning.
- Checked site links and routing, 214 existing tests, 8 new pilot tests, public build exclusion and offline Edge journeys at 320 to 1200 pixels. The generated map file needed LF line endings for the Windows check. Its Git content is unchanged.
- The pilot uses fictional data. No deployment, live intake, email, AI, calendar, SNN publication or account changes. Screen reader and real participant testing remain open.
- Next, observe a resident, host and organiser trying both directions, then review the small integration proposed in the pilot guide.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: built the private Co-op Room (plan steps 3 to 7 in the Committee area plan) on local branch `feature/co-op-room`. New page `co-op-room.html` with its own JS and CSS: a menu grouped Today, Governance, People and work, Webmaster (unbuilt areas say "Coming"), a cheat sheet panel from the Webmaster guide, a task list and a seats register. New `cloudflare/co-op-room.mjs` (API under /api/admin/room) and `cloudflare/co-op-room-data.mjs` (five proposed seats with their legal source, 15 proposed formation steps, and the one permission rule). Tasks and seats are governance records with saved history. Only the Webmaster can act for now. A seat record cannot hold a name, appointment date or approval, and never gives sign in access. Added extra task and role detail fields in `governance.mjs` (no migration). The organiser workspace editor now keeps detail fields it does not show. Added a Co-op Room link in the portal Webmaster tab and a site directory entry. `wrangler.jsonc` now lists /co-op-room routes in run_worker_first (config file only, nothing deployed).
- Checked: `npm run check`, `npm test` (214 passed), `npm run build`. Phone screenshots at 390px in `shots-co-op-room/`.
- Not done / unsure: not pushed. Admission, legal status, votes and elections are marked not built. Seat duties are labelled proposed; the adopted rules and the law set the final duties. Legal review is still needed.
- Next: Luke reviews the room locally. Later steps: constitution clause view and export, audit history view, Webmaster requests (would need migration 0032), meeting actions into tasks, shared pattern doc.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: at Luke's request, split the Webmaster handover guide. All coding and technical content moved to the new `docs/cheatsheets/technical-guide-for-ai-agents.md`, written for the AI agents Luke asks to do the coding. Rewrote `docs/cheatsheets/webmaster.md` in plain language for someone who does not code: running the website and onboarding the first members and cofounders, local job seekers, working holiday makers, and local businesses that do not want to be members (staff, or interest in the Straddie Noticeboard Network, which is not ready yet). Button and page names come from the portal and organiser workspace code. Updated `docs/cheatsheets/README.md` and the "For AI assistants" lines in `AGENTS.md` to point AIs to the technical guide. Branch `fix/ready-capital-r`, local only. Not pushed.
- Checked: `npm run check` (includes the name spelling check) and `npm test`.
- Not done / unsure: Luke has not reviewed the new guides or approved a push.
- Next: Luke reads the new Webmaster guide.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: added `migrations/0031_name_ready_set_co_op.sql`, at Luke's request, so the name text seeded into the database matches the site ("Ready SET Co-op", no "SETCO"). It is a pure text change that replaces only the name inside `member_sites.name`, `learning_courses.provider_name` and the title, description, lessons and practical text of DRAFT `learning_course_versions`. Released course versions and the append-only `member_service_history` are left alone on purpose. Ids, slugs and URLs are not touched. Old migrations are not edited. Branch `fix/ready-capital-r`, local only. Not pushed, and nothing was run against the live database.
- Checked: all 31 migrations apply on a fresh local database (`npm start`) and in a real local D1 rehearsal (`scripts/verify-portability.mjs`). `npm run check` and `npm test` (211 passed).
- Not done / unsure: if a course was already released on the live site, its text keeps the old name until a new draft is made, because released versions are protected. Luke has not approved a push. A push to `main` applies this migration to the live database.
- Next: Luke reviews the migration, then decides on a push.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: name spelling, at Luke's request. The name is now written "Ready SET Co-op" everywhere in human-readable text: capital R, and no "SETCO" short form. Fixed lowercase "ready" in page text, titles, the logo text, the passkey name shown to people, docs, README, AGENTS.md, the cheat sheets and generators. Replaced the short form with "Ready SET Co-op" and fixed the grammar around it (for example the index page and README no longer mention a short form). Added a "Name spelling (always)" rule to `AGENTS.md` and a check in `scripts/check-site.mjs` so `npm run check` fails if a page shows lowercase "ready SET" or the short form in its text or title. Web addresses, domains, file names, code names and database names are unchanged. Old migrations were not edited; they still seed earlier spellings into the database (for example the training group name "Ready SETCO Skills & Work"). Branch `fix/ready-capital-r`, local only. Not pushed.
- Checked: `npm run check`, `npm test` (211 passed) and `npm run build`. Reran the generators on a copy: no old spelling came back.
- Not done / unsure: Luke decides whether a new migration should update the seeded text. Luke has not approved a push.
- Next: Luke reviews the branch.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: at Luke's request, added a note near the top of `docs/cheatsheets/README.md` and `docs/cheatsheets/webmaster.md`, and in the index's "Writing a new handover guide" section. The note says the tasks and steps are working demonstrations, meant to change through continual learning and process management, not fixed rules. It asks whoever finds a better way to update the guide and log what changed and why. It says the safety rules (push to `main` goes live, no secrets in the repo, keep "proposed" wording) still apply until Luke changes them. Branch `docs/webmaster-cheatsheet`, local only. Not pushed.
- Checked: `npm run check` and `npm test`.
- Not done / unsure: Luke has not approved a push.
- Next: Luke reviews the guides.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: rewrote `docs/cheatsheets/webmaster.md` and `docs/cheatsheets/README.md` as onboarding and handover guides, at Luke's request. An earlier draft wording about who does which roles today was dropped before it was committed. The Webmaster guide now has "Your first day", "Your first week", "Tasks you'll do regularly" and "Handing over to the next person". The index lists each role with a one line "what this role takes on" and marks which guides exist. `AGENTS.md` is unchanged from the previous commit. Branch `docs/webmaster-cheatsheet`, local only. Not pushed.
- Checked: `npm run check` and `npm test` (see "Checks" below).
- Not done / unsure: Luke has not approved a push.
- Next: Luke reviews the handover guides.

### 2026-12-11 (Fri), Grok Bot (AI assistant working for Luke), Linux box
- Changed: added `docs/cheatsheets/README.md`, `docs/cheatsheets/webmaster.md`, this file, and a "For AI assistants" section in `AGENTS.md`. Branch `docs/webmaster-cheatsheet`, saved on the box only. Not pushed.
- Checked: `npm run check` and `npm test` (see "Checks" below). Live health URL returned ok at 2:27 pm Brisbane time.
- Not done / unsure: Luke has not reviewed these notes yet. Nothing pushed, so nothing is live.
- Next: Luke reads the notes. If happy, he says when to push. Pushing to `main` goes live.

### 2026-12-09 (Wed), Grok Bot, Linux box
- Changed: nothing. Read only review of the repo.
- Checked: check, tests and build all passed. Live site, health URL and the SNN site returned HTTP 200.
- Next: this status file and the Webmaster cheat sheet.

## State of the build (as of 11 Dec 2026)

Where to find it: https://readysetco-op.com/

Facts checked today:

- GitHub `main` has not changed since 2 Dec 2026 (latest commit `cecbd73`, 7:57 pm Brisbane time). There are 88 commits in all, the first on 21 May 2026.
- That commit's Cloudflare build checks (Workers Builds, build, deploy) all passed.
- https://readysetco-op.com/api/health returned `{"status":"ok"}` today.
- No open issues. No pull requests. The only issue, #1, is closed ("wrong repository, do not use"). The only branch on GitHub was `main`.

### Checks

- `npm run check`: passes. 67 pages and 3,498 local links and assets checked.
- `npm test`: 211 passed, 0 failed (run 11 Dec 2026 on Node 24.22.3, after the notes below were added).
- `npm run build`: passes. 216 public files.
- If `npm run check` says it cannot find a package such as `jsdom`, run `npm ci` first. The `node_modules` folder is not in Git.

### What exists (from the code and docs)

- 67 pages in the directory: 24 in the main reading sequence (21 current, 3 earlier research), 41 work and event pathways, and 2 private entry points (`README.md`).
- Enquiry form with saved receipts (`join.html`, `join.js`).
- Community map with quick pins, detailed entries, corrections and human review (`map.html`, `docs/MAP-DATA.md`).
- Member portal with password sign in, optional passkeys, recovery codes, profiles, group applications and group notices (`portal.html`, `docs/MEMBER-SERVICES.md`).
- Committee invitations managed by the Webmaster.
- Course builder, learner progress, evidence reviews and work role referrals (`docs/LEARNING-AND-WORK.md`).
- 113 course drafts across five training groups, all added as drafts by the migrations. Which ones are published on the live site is not visible from the repo.
- Formation and governance hub: five public pages plus a private workspace in `manage.html` (`docs/FORMATION-GOVERNANCE-HUB.md`).
- 30 database migrations, `0001` to `0030`.
- Public process maps: How it works, Workflows, Site map and access, Work and volunteer records.
- Phone first design, larger text and high contrast switch, optional read aloud, browser translate.

### What is not built

See "What is not built yet" in [cheatsheets/webmaster.md](cheatsheets/webmaster.md). The main ones: email sending and reset, the notice publishing network, the C-Hour ledger, payments and payroll, legal membership checks.

## Most recent work (from git log)

2 Dec 2026
- `bdc26cb` moved public links to readysetco-op.com and added SNN and licence footer links.
- `e91946e` documented the two community addresses (Ready SET Co-op and SNN).
- `cecbd73` tidied README whitespace.

1 Dec 2026
- `49a95c6` explained the Aura master system role and refreshed documentation.
- `0000cb0` aligned crawler rules (`robots.txt`) with public pages and existing rights.
- `9c4e11a` kept the public sitemap on the custom domain.

30 Nov 2026
- `c454190` added Sandy Sports session courses and training provider links.
- `4f30dc6` removed the founding court day course (migration `0030`).
- `4026c67` allowed published courses for all account holders.
- `337c1a3` gave the Webmaster learner access to all released courses.
- `c5c370f` kept branded operator links in the course access maps.

29 Nov 2026
- `4aad212` renamed the site to "Ready SET Co-op" and allowed a short form. Luke has since dropped the short form (11 Dec 2026).
- `c542d25` explained the Webmaster pilot role and the planned handover.
- `70aa0c3`, `5f1d79b`, `529b124`, `9e27d46` added account workflows, enquiry follow up, process maps and private work referrals.
- Earlier the same day: 41 pathway courses, illustrated work and event pathways, layout fixes for phones.

## Open threads

Each one comes from the repo. None is done yet.

1. **The rebuild brief is out of date.**
   - `docs/REBUILD-BRIEF.md` says the site has "exactly 16 authored pages". `README.md` says 67.
   - The brief and `AGENTS.md` say organiser access stays locked until it is set up and checked. `README.md` says the Webmaster account was confirmed on 27 Nov 2026.
   - The brief is Luke's agreed direction of 19 Nov 2026, so do not rewrite it. A dated note is safer.
2. **Visa guidance needs a recheck.**
   - `jobs.html` (the "Visa rules are changing" box) says "Checked 19 November 2026".
   - It gives 28 Feb 2027 for the last day of the 88 day pathway, and 1 March 2027 for the 120 day change.
   - `docs/REBUILD-BRIEF.md` says to keep this current. Check Home Affairs before changing it.
3. **Course publishing and clearance.**
   - All 113 drafts start as drafts. Check in the portal which are published.
   - `docs/LEARNING-AND-WORK.md` says to confirm the club's current adopted rules before practising statutory steps, and that the PLFC adoption date is unverified.
   - Sandy Sports is a project heading towards club formation, not yet a club.
4. **Live organiser workflow check.**
   - `README.md` ("Further development and decisions") lists: confirm the live governance database setup, and finish an approved live enquiry and receipt check.
   - Passing tests and a green deploy do not prove the live private workflows (`docs/AUTOMATIC-DEPLOYMENT.md`).
5. **Email recovery decision.**
   - There is no email sending. Invitations and recovery links are passed on by hand.
   - Decide: connect and test email, or keep saying it is not available.
6. **Name spelling.** Done on 11 Dec 2026 on branch `fix/ready-capital-r` (local only).
   - Luke asked for one name everywhere: "Ready SET Co-op", capital R. No lowercase "ready" and no "SETCO" short form in display text.
   - Old migrations still hold the earlier spellings, but the new migration `0031_name_ready_set_co_op.sql` (local only, not pushed) fixes the seeded database text. See the log entries for this change.
7. **"Member portal" wording** appears in the menu while there are no members yet. `members.html` explains that an account starts participation and formal membership comes later. Luke may want clearer labels.
8. **Check before resuming a device.** `README.md` says GitHub `main` can be ahead of a local checkout.

## Next steps (suggestions)

These are suggestions for Luke to choose from. They follow `docs/REBUILD-BRIEF.md`.

1. Luke reviews and approves these notes, then pushes (his decision).
2. Name spelling (thread 6) is done locally. Luke reviews it before any push.
3. Recheck the visa wording against Home Affairs (thread 2).
4. Sign in as Webmaster and write down which courses are published and which need club clearance (thread 3).
5. Run the live enquiry and organiser check with Luke present (thread 4).
6. Decide on email recovery (thread 5).
7. Add a dated note to the rebuild brief about the page count and the Webmaster account (thread 1).
8. Write the next cheat sheets from `docs/cheatsheets/README.md`. Start with Group committee.
