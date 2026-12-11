# Webmaster cheat sheet

For: Luke Hayes, the Webmaster of Ready SET Co-op.
Also for: any AI helping Luke.

Ready SET Co-op is still a proposed cooperative. Keep that wording in anything you write.

Last checked against the repo: 11 Dec 2026.

## Start here (30 seconds)

1. Read the top of [../BUILD-STATUS.md](../BUILD-STATUS.md). It says what happened last and what is next.
2. Run `git pull --ff-only`.
3. Check the live site: https://readysetco-op.com/api/health should show `{"status":"ok"}`.
4. When you finish, add a log entry to BUILD-STATUS.md.

## The one big rule

A push to `main` goes live.
It also changes the live database.
Never push to `main` without a clear OK from Luke.

Source: `docs/AUTOMATIC-DEPLOYMENT.md`.

## Where things are

- Live site: https://readysetco-op.com/
- Health check: https://readysetco-op.com/api/health
- Member portal (sign in as Webmaster): https://readysetco-op.com/portal.html
- Organiser workspace: `manage.html`. Open it from the Webmaster area of the portal (button "Formation & organiser records").
- Noticeboard Network (a separate repo and Worker): https://snn.readysetco-op.com/
- Code: https://github.com/auraofintelligence/ready-set-co-op-trust-hub
- Server code: `cloudflare/` folder. Entry point `cloudflare/worker.mjs`.
- Database updates: `migrations/` folder.
- Settings: `wrangler.jsonc`.
- Page text: `.html` files in the top folder.
- Helper scripts: `scripts/` folder.
- Tests: `tests/` folder.
- More docs: `docs/` folder.

## In plain words: what Cloudflare is doing

- A **Worker** is the server program. It runs `cloudflare/worker.mjs`.
- **D1** is the database. This site has its own, called `ready-setco-operations`.
- **Workers Builds** is the robot that watches GitHub `main`. When `main` changes it tests, builds and deploys.
- **`wrangler.jsonc`** names the Worker (`ready-setco`) and the database. Do not change those names. The IDs in it are not secrets and are meant to be committed (`docs/CLOUDFLARE-OPERATIONS.md`).
- Real secrets (like `READY_AUTH_SECRET`) live in the Cloudflare dashboard only. Never put one in Git, a file or a chat.

## Local setup (any device)

You need Node.js 24 or newer (`.nvmrc` says 24).

```sh
git clone https://github.com/auraofintelligence/ready-set-co-op-trust-hub
cd ready-set-co-op-trust-hub
npm ci
```

If a command says it cannot find a package (for example jsdom), run `npm ci` again. The `node_modules` folder is not in Git.

Local data stays on that device. Local SQLite is separate from the live database (`docs/CLOUDFLARE-OPERATIONS.md`).

Unpushed work only exists on the device where you did it.

## The commands

All are in `package.json`.

- `npm run check`: checks code syntax, every page link, the menu, the directory and private file rules. Takes about 2 seconds.
- `npm test`: runs all tests. About 40 seconds. Last run: 211 passed, 0 failed.
- `npm run build`: makes the public files in `dist/`. `dist/` is rebuilt every time and is not saved in Git.
- `npm run build:cloudflare`: runs check, test and build together. It does not deploy. It is what the robot runs.
- `npm start`: runs the site on your own device at http://127.0.0.1:8792. It makes a local database in `.local/`. It prints a one time admin token at start. Use that token only on the local `manage.html`.
- `npm run deploy`: **do not run by hand.** It changes the live database and deploys the live site. The robot runs it after a push to `main`. A manual release needs Luke's explicit OK first (`docs/CLOUDFLARE-OPERATIONS.md`).

Read-only is always safe: `git status`, `git log`, `git diff`, `npm run check`, `npm test`.

## How a deploy happens

1. Someone pushes to `main`.
2. Cloudflare installs packages.
3. It runs `npm run build:cloudflare` (check, test, build).
4. It runs `npm run deploy`: checks the target, applies new migrations to the live database, then deploys the Worker and pages.
5. A failed check or migration stops the deploy.
6. A migration that worked stays applied even if the later upload fails.
7. There is no lock. Do not push twice in a row without waiting.

Source: `docs/AUTOMATIC-DEPLOYMENT.md`, `README.md` (Automatic Cloudflare deployment).

To follow a deploy: open the **Workers Builds: ready-setco** check on the commit in GitHub. Then open the live health URL and the pages you changed.

Preview builds are switched off in Cloudflare, per `docs/AUTOMATIC-DEPLOYMENT.md`. This repo has no `.github/workflows` folder.

## Task: change words on a page

1. Find the file (for example `events.html`).
2. Check first whether it is **generated**. If so, edit the source, then run the generator. Edits to a generated file are overwritten.
3. Run `npm run check`.
4. Keep the wording "proposed" or "still forming". Do not imply members, property, funding or approvals that do not exist (`AGENTS.md`).

Generated pages and their sources:

- Five formation pages (`formation.html`, `cooperative-law.html`, `governance.html`, `formation-planner.html`, `cooperative-network.html`): `scripts/build-formation-pages.mjs` and `formation-data.js`. Run `node scripts/build-formation-pages.mjs` then `node scripts/refresh-shell.mjs`.
- The 41 `pathway-*.html` pages, plus the pathway cards and `sitemap.xml` entries: `scripts/pathways.mjs`. Run `node scripts/build-pathways.mjs`.
- `how-it-works.html`, `workflows.html`, `access-map.html`, `work-records.html`: `scripts/process-map.mjs` and `scripts/refresh-process-pages.mjs`.
- The shared header, menu and footer on every page: `scripts/refresh-shell.mjs`, using `scripts/site-navigation.mjs`.
- Strange but True colour markup and the Previous/Next sequence: `scripts/refresh-public-details.mjs`.

If unsure, change the file, run `git diff`, run `npm run check`, and check the change stuck after running the generator.

Source: `README.md` (Accessible design and maintenance), `docs/SITE-NAVIGATION.md`.

## Task: add a new page

1. Copy a similar page as a starting point.
2. Add the page to `directoryGroups` in `scripts/process-map.mjs`. The check fails if a page is missing from the directory.
3. Add it to `sitemap.xml`. The check only forces this for pathway pages, but the other public pages are listed there.
4. If it should be in the reading order, add it to the public page sequence (also in `scripts/process-map.mjs`).
5. Run `node scripts/refresh-shell.mjs` and `node scripts/refresh-public-details.mjs`.
6. Run `npm run check`. It tells you what is missing.
7. Phone first: body text 16px or more, tap targets 44px or more (`AGENTS.md`).

## Task: add a database change (migration) safely

A migration is a numbered SQL file in `migrations/`. The newest is `0030_remove_founding_court_day.sql`. The next is `0031_...`.

Rules:

1. Add a new file. **Never edit an old one.** Wrangler does not run a recorded file again. To fix an old change, add a new migration (example: 0030 removed a course that earlier migrations added).
2. Make it additive: new tables, new columns, new rows. Avoid dropping or renaming.
3. Use `IF NOT EXISTS` where you can. It lets a half done change finish (`docs/AUTOMATIC-DEPLOYMENT.md`).
4. The database change goes live before the new code. So the new SQL must still work with the old running code.
5. Write SQLite compatible SQL only (`docs/CLOUDFLARE-OPERATIONS.md`).
6. Do not insert real people, members, directors or legal status (`docs/GOVERNANCE-API.md`).
7. Many tests read every file in `migrations/` in order. Run `npm test`.
8. Run `npm start` once. It applies migrations to your local test database.
9. Get Luke's OK before it reaches `main`. After the deploy, check the live pages.

## Task: course drafts and publishing

Sources: `docs/LEARNING-AND-WORK.md`, `docs/LEARNING-PLATFORM-BEST-PRACTICES.md`.

The first drafts are added by migrations (`0012` to `0030`) with status `draft`. Five training groups: Point Lookout Fishing Club, Sandy Sports, Straddie Noticeboard Network, Minjerribah Screen & Media Network, Ready SETCO Skills & Work.

To publish:

1. Sign in to the portal as Webmaster. Open **Course builder**.
2. Choose the training group, then the course. Choose **Edit draft**.
3. Check the content. For the club courses, the club should clear the material first (`docs/LEARNING-AND-WORK.md`).
4. Choose **Preview as a learner**.
5. In **Course details**, choose the audience: **People with access to this group** or **All account holders**.
6. Choose **Publish**. Save your draft first.
7. For group only courses, give learners **Participant** access under Webmaster, then Manage account, then Group responsibilities.
8. In the participant view, you can test any released course.

Notes:

- Practical tasks go to an independent human assessor. A person cannot assess their own practical.
- A completion only records what the learner did inside the site. It is not a licence or a nationally recognised qualification.
- Edits made in Course builder are saved in the live database. The migrations in Git only hold the starting drafts. Do not expect the repo to show later edits.

## Task: review enquiries and map pins

Open the portal, sign in as Webmaster, then open **Formation & organiser records** (`manage.html`). Source: `README.md`, `manage.html`.

**Enquiries (Expressions of interest)**

- Pick a person, change status, add notes. Every change is kept in an audit trail.
- An enquiry is not membership, a job or a placement.
- Export is available. Exports hold personal details. Keep them private.

**Map suggestions (Review map suggestions)**

- Choose a decision: publish, reject, correct or archive.
- Nothing is public until someone publishes it.
- If someone else edited the same place, the page refuses a stale change. Reload and try again.
- The public map file only holds published places. The private export holds the full history.

**Other review desks in the portal Webmaster area**

- Evidence reviews (Learning and evidence desk). You cannot review your own.
- Work roles and referrals. The Webmaster opens roles and approves referrals (`scripts/process-map.mjs`).

## Task: accounts, invitations and recovery

In the portal Webmaster area. Sources: `docs/MEMBER-SERVICES.md`, `docs/MEMBER-AUTH.md`.

- **Committee invitations**: create an invitation (name, email, username, group). The private link lasts 24 hours and is shown once. **It is not emailed.** Pass it on yourself.
- **Existing accounts**: for someone who already has an account, use group responsibilities. Do not make a second account.
- Recovery: no email recovery exists. Use a recovery code, or prepare a private recovery link after you have checked who is asking.
- You can disable an account and re-enable it later.
- Keep at least one active Webmaster. The server enforces this.
- If every Webmaster is locked out there is no back door. It needs a database owner repair (`docs/MEMBER-AUTH.md`). Keep recovery codes safe.

## What is NOT built yet

Do not describe these as working. Sources: `AGENTS.md`, `README.md`, `docs/MEMBER-SERVICES.md`, `docs/LEARNING-AND-WORK.md`.

- Email sending and email password reset. No invitation or recovery emails.
- The notice publishing and syncing network. Noticeboard demos exist in the separate SNN repo, not here.
- The C-Hour ledger, automatic verification and personal AI agent.
- Payments, payroll, legal votes or ballots, file storage.
- Legal admission, active membership or voting checks. The site records evidence only.
- Checks of accredited training. Visa approval. Job placements.
- The employer roster (called proposed).
- A tested live backup or move to local island servers.
- Real places pre loaded on the map. The site does not seed real places. The map fills by suggestion and review (`README.md`).
- The media service for photo and 360 degree records (`docs/COMMUNITY-MEDIA-PATHWAY.md`).
- A registered cooperative. Nothing is registered yet.

## Things that look odd but are intended

Do not "fix" these without Luke.

- Everything says "proposed" or "still forming" (`AGENTS.md`).
- Dates in 2026 are real. It is Dec 2026 as of this sheet.
- `dist/`, `node_modules/`, `.local/` and `cloudflare/vendor/` are not in Git. They are built (`.gitignore`).
- Some pages are made by scripts. See the list above.
- The password rules have no minimum length on purpose (`README.md`).
- `workers.dev` addresses are kept as technical aliases (`README.md`).
- Contact address sbt4183@gmail.com is the public contact for the operator.
- "Webmaster" in club course titles means the club's website officer. It is not the co-op Webmaster.
- Old research pages (`trust-ladder.html`, `ballow-road.html`, `horizon.html`) are kept on purpose as marked research.
- Old migrations stay as they are, even ones that look wrong now.

## Before you push checklist

Tick every line.

- [ ] I am on the right branch (`git branch`).
- [ ] I pulled first (`git pull --ff-only`) and read `git log`.
- [ ] `npm run check` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] I read `git diff`. Only the files I meant to change are in it.
- [ ] No secrets, tokens, `.env`, `.dev.vars`, `.local/` or exports are in the change.
- [ ] Wording still says proposed. No new claim about members, venues, funding, partners or approvals.
- [ ] New migration (if any): new number, additive, tested locally.
- [ ] I added a log entry to `docs/BUILD-STATUS.md`.
- [ ] Luke said OK. A push to `main` goes live.
- [ ] After the push I will check the Workers Builds result and the health URL.

## Coming back after time away

1. Open `docs/BUILD-STATUS.md`. Read the log at the top and the open threads.
2. `git status`. If there are changes you do not remember, look with `git diff` before anything else.
3. `git fetch`, then `git pull --ff-only`. GitHub `main` can be ahead of your device (`README.md`).
4. `git log --oneline -15`. See what changed and who or what changed it.
5. `npm ci` if `package-lock.json` changed.
6. `npm run check` then `npm test`.
7. Check the live site: https://readysetco-op.com/api/health should show `{"status":"ok"}`.
8. Check the latest commit on GitHub has a green **Workers Builds: ready-setco** check.
9. Sign in to the portal as Webmaster. Look at new enquiries, map suggestions and course work.
10. Add a log entry to BUILD-STATUS.md saying you were back and what you found.

## Working with several AIs

- Code you did not write is not a mistake.
- Do not rewrite it without a failing test or Luke's say so.
- Read the log in BUILD-STATUS.md before changing anything.
- Add a log entry when you finish. Say which AI you are, what device, what changed and what is next.
- If two notes disagree, trust the code and tests, then the newest dated note, then ask Luke. `AGENTS.md` says current human instructions govern new work.
