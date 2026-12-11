-- Fix the name in text that earlier migrations put into the database.
--
-- Luke decided the name is always written "Ready SET Co-op", with a capital R, and that the
-- short form "SETCO" is not used in text. The website pages and code already say this. This
-- migration makes the display text that was seeded into the database say the same thing.
-- It is a pure text change. Nothing is added, removed or renamed, so the code that is already
-- running keeps working before and after this runs.
--
-- What it changes (only the name inside the text, nothing else in the text):
--   a possessive such as "Ready SETCO" plus apostrophe-s keeps its ending: "Ready SET Co-op" plus apostrophe-s
--   "Ready SETCO"     becomes "Ready SET Co-op"
--   "ReadySETCO"      becomes "Ready SET Co-op"
--   "ready SET Co-op" becomes "Ready SET Co-op"
--   "ready setco"     becomes "Ready SET Co-op"
--
-- Where it changes it:
--   member_sites.name                       group display names, for example "Ready SETCO Skills & Work"
--                                           and "ready SET Co-op: Minjerribah pilot"
--   learning_courses.provider_name          the provider shown on each course
--   learning_course_versions.title,
--     description, lessons_json, practical  course text, DRAFT versions only
--
-- How it stays safe:
--   * SQLite REPLACE is case sensitive. Lowercase ids, slugs and web addresses such as
--     "ready-setco-training" and "ready-setco.auraofintelligence.workers.dev" never match,
--     and no id, key, URL or JSON key column is touched.
--   * Each column is changed by itself, replacing only the name. Whole rows are not rewritten,
--     so any edits made later in the Course builder or the member services tools are kept.
--   * "Ready SET Co-op" with a capital R is never matched, so correct text is left as it is.
--     The lowercase "ready SET Co-op" and "ready setco" rules are shielded so they cannot match
--     inside words such as "already" (a hidden marker, char(1), is put in and taken out again
--     inside the same statement).
--   * Running it again, or on text that was already fixed by hand, changes nothing more.
--   * Released (published or retired) course versions are not touched. The database protects
--     them with triggers ("Published course content is versioned"), so changing them would
--     fail this whole migration. Their text changes when the next draft version is made.
--   * member_service_history is an append-only audit record of what happened, so it is left
--     alone. Its 0006 entry still shows the original lowercase listing name.
--   * Old migrations are not edited. They keep their original text.
--
-- Stale-edit checks:
--   * learning_course_versions.edit_version is bumped by one on each draft that is changed.
--     The Course builder only saves a draft if the version it loaded still matches, so anyone
--     with an old copy open is told to reload instead of silently putting the old spelling back.
--   * member_sites.version and updated_at are NOT bumped. Each version is paired with an
--     append-only history entry, and this migration does not write history. A group name has
--     no separate copy to go stale, so there is no lost-edit risk worth breaking that pairing.

UPDATE member_sites
SET name = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(name, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco')
WHERE instr(name, 'SETCO') > 0 OR instr(name, 'ready SET Co-op') > 0 OR instr(name, 'ready setco') > 0;

UPDATE learning_courses
SET provider_name = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(provider_name, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco')
WHERE instr(provider_name, 'SETCO') > 0 OR instr(provider_name, 'ready SET Co-op') > 0 OR instr(provider_name, 'ready setco') > 0;

UPDATE learning_course_versions
SET title = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(title, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco'),
    description = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(description, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco'),
    lessons_json = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(lessons_json, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco'),
    practical = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(practical, 'lready SET Co-op', 'lready'||char(1)||'SET Co-op'), 'lready setco', 'lready'||char(1)||'setco'), 'Ready SETCO''s', 'Ready SET Co-op''s'), 'ReadySETCO', 'Ready SET Co-op'), 'Ready SETCO', 'Ready SET Co-op'), 'ready SET Co-op', 'Ready SET Co-op'), 'ready setco', 'Ready SET Co-op'), 'lready'||char(1)||'SET Co-op', 'lready SET Co-op'), 'lready'||char(1)||'setco', 'lready setco'),
    edit_version = edit_version + 1
WHERE state = 'draft'
  AND (instr(title, 'SETCO') > 0 OR instr(title, 'ready SET Co-op') > 0 OR instr(title, 'ready setco') > 0
    OR instr(description, 'SETCO') > 0 OR instr(description, 'ready SET Co-op') > 0 OR instr(description, 'ready setco') > 0
    OR instr(lessons_json, 'SETCO') > 0 OR instr(lessons_json, 'ready SET Co-op') > 0 OR instr(lessons_json, 'ready setco') > 0
    OR instr(practical, 'SETCO') > 0 OR instr(practical, 'ready SET Co-op') > 0 OR instr(practical, 'ready setco') > 0);
